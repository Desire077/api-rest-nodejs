import { Request, Response } from 'express';
import { db } from '../db';
import { events, category, users } from '../db/schemas';
import { eq, and, gte, lte, like, or, desc } from 'drizzle-orm';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';
import { fileService } from '../services/file.service';

export const getAllEvents = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  const allEvents = await db
    .select({
      id: events.id,
      title: events.title,
      shortDescription: events.shortDescription,
      startDate: events.startDate,
      endDate: events.endDate,
      location: events.location,
      price: events.price,
      currency: events.currency,
      capacity: events.capacity,
      availableTickets: events.availableTickets,
      imageUrl: events.imageUrl,
      tags: events.tags,
      status: events.status,
      organizer: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        avatar: users.avatar,
      },
      category: {
        id: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
      },
      createdAt: events.createdAt,
    })
    .from(events)
    .innerJoin(users, eq(events.organizerId, users.id))
    .innerJoin(category, eq(events.categoryId, category.id))
    .where(eq(events.status, 'published'))
    .orderBy(desc(events.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(new ApiResponse(200, { events: allEvents, page, limit }));
});

export const getEvent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const [event] = await db
    .select({
      id: events.id,
      title: events.title,
      description: events.description,
      shortDescription: events.shortDescription,
      startDate: events.startDate,
      endDate: events.endDate,
      location: events.location,
      address: events.address,
      latitude: events.latitude,
      longitude: events.longitude,
      price: events.price,
      currency: events.currency,
      capacity: events.capacity,
      availableTickets: events.availableTickets,
      imageUrl: events.imageUrl,
      tags: events.tags,
      status: events.status,
      isFeatured: events.isFeatured,
      organizer: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        avatar: users.avatar,
      },
      category: {
        id: category.id,
        name: category.name,
        color: category.color,
        icon: category.icon,
      },
      createdAt: events.createdAt,
      updatedAt: events.updatedAt,
    })
    .from(events)
    .innerJoin(users, eq(events.organizerId, users.id))
    .innerJoin(category, eq(events.categoryId, category.id))
    .where(eq(events.id, Number(id)));

  if (!event) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  // Vérifier si l'événement est publié (sauf pour le créateur)
  if (event.status !== 'published' && event.organizer.id !== req.user?.id) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  res.json(new ApiResponse(200, { event }));
});

export const createEvent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const {
    title,
    description,
    shortDescription,
    startDate,
    endDate,
    location,
    address,
    latitude,
    longitude,
    price,
    capacity,
    categoryId,
    tags,
    currency,
  } = req.body;

  // Vérifier que la catégorie existe
  const [foundCategory] = await db
    .select()
    .from(category)
    .where(eq(category.id, categoryId as string));

  if (!foundCategory) {
    throw new ApiError(400, 'Catégorie non trouvée');
  }

  const newEventData = {
    title,
    slug: (title as string)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-'),
    description,
    shortDescription,
    startDate: new Date(startDate),
    endDate: new Date(endDate),
    location,
    address,
    latitude: latitude ? String(latitude) : null,
    longitude: longitude ? String(longitude) : null,
    price: price ? String(price) : '0.00',
    currency: currency || 'EUR',
    capacity: capacity ? parseInt(capacity) : 0,
    availableTickets: capacity ? parseInt(capacity) : 0,
    categoryId: Number(categoryId),
    organizerId: Number(req.user!.id),
    tags: tags || [],
    status: 'draft',
  };

  const [result] = await db.insert(events).values(newEventData);
  
  // Récupérer l'événement créé avec ses relations
  const [createdEvent] = await db
    .select({
      id: events.id,
      title: events.title,
      description: events.description,
      startDate: events.startDate,
      endDate: events.endDate,
      location: events.location,
      price: events.price,
      currency: events.currency,
      capacity: events.capacity,
      availableTickets: events.availableTickets,
      organizer: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
      },
      category: {
        id: category.id,
        name: category.name,
      },
    })
    .from(events)
    .innerJoin(users, eq(events.organizerId, users.id))
    .innerJoin(category, eq(events.categoryId, category.id))
    .where(eq(events.id, result.insertId));

  res.status(201).json(new ApiResponse(201, { event: createdEvent }, 'Événement créé'));
});
export const updateEvent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const updateData = req.body;

  // Vérifier que l'événement existe et appartient à l'utilisateur
  const [existingEvent] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(id)));

  if (!existingEvent) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  if (existingEvent.organizerId !== Number(req.user!.id) && req.user!.role !== 'admin') {
    throw new ApiError(403, 'Non autorisé à modifier cet événement');
  }

  // Nettoyer les données de mise à jour
  const cleanUpdateData: any = {};
  const allowedFields = [
    'title', 'description', 'shortDescription', 'startDate', 'endDate',
    'location', 'address', 'latitude', 'longitude', 'price', 'capacity',
    'availableTickets', 'categoryId', 'tags', 'status', 'isFeatured', 'imageUrl', 'currency', 'metadata'
  ];

  allowedFields.forEach(field => {
    if (updateData[field] !== undefined) {
      cleanUpdateData[field] = updateData[field];
    }
  });

  if (Object.keys(cleanUpdateData).length === 0) {
    throw new ApiError(400, 'Aucune donnée à mettre à jour');
  }

  // Mettre à jour l'événement
  await db
    .update(events)
    .set(cleanUpdateData)
    .where(eq(events.id, Number(id)));

  // Récupérer l'événement mis à jour
  const [updatedEvent] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(id)));

  res.json(new ApiResponse(200, { event: updatedEvent }, 'Événement mis à jour'));
});

export const deleteEvent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(id)));

  if (!event) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  if (event.organizerId !== Number(req.user!.id) && req.user!.role !== 'admin') {
    throw new ApiError(403, 'Non autorisé à supprimer cet événement');
  }

  // Supprimer l'image associée si présente
  if (event.imageUrl) {
    await fileService.deleteFile(event.imageUrl as string);
  }

  // Désactiver l'événement plutôt que de le supprimer
  await db
    .update(events)
    .set({ status: 'cancelled' })
    .where(eq(events.id, Number(id)));

  res.json(new ApiResponse(200, null, 'Événement supprimé'));
});

export const uploadEventImages = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(id)));

  if (!event) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  if (event.organizerId !== Number(req.user!.id) && req.user!.role !== 'admin') {
    throw new ApiError(403, 'Non autorisé à modifier cet événement');
  }

  if (!req.file) {
    throw new ApiError(400, 'Aucune image fournie');
  }

  const imageUrl = `/uploads/${req.file.filename}`;

  // Mettre à jour l'événement avec les nouvelles images
  await db
    .update(events)
    .set({ imageUrl })
    .where(eq(events.id, Number(id)));

  res.json(new ApiResponse(200, { imageUrl }, 'Image uploadée'));
});

export const getMyEvents = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  const myEvents = await db
    .select({
      id: events.id,
      title: events.title,
      startDate: events.startDate,
      endDate: events.endDate,
      location: events.location,
      price: events.price,
      currency: events.currency,
      capacity: events.capacity,
      availableTickets: events.availableTickets,
      status: events.status,
      category: {
        name: category.name,
        color: category.color,
      },
      createdAt: events.createdAt,
    })
    .from(events)
    .innerJoin(category, eq(events.categoryId, category.id))
    .where(eq(events.organizerId, Number(req.user!.id)))
    .orderBy(desc(events.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(new ApiResponse(200, { events: myEvents, page, limit }));
});

export const searchEvents = asyncHandler(async (req: Request, res: Response) => {
  const { q, category: categoryFilter, startDate, endDate, minPrice, maxPrice, location, page = 1, limit = 10 } = req.query;

  const offset = ((page as number) - 1) * (limit as number);


  // Construction des conditions de recherche
  const conditions: any[] = [];

  if (q) {
    conditions.push(
      or(
        like(events.title, `%${q}%`),
        like(events.description, `%${q}%`),
        like(events.location, `%${q}%`)
      )
    );
  }

  if (categoryFilter) {
    conditions.push(eq(events.categoryId, Number(categoryFilter as string)));
}

  if (startDate) {
    conditions.push(gte(events.startDate, new Date(startDate as string)));
  }

  if (endDate) {
    conditions.push(lte(events.endDate, new Date(endDate as string)));
  }

  if (minPrice) { conditions.push(gte(events.price, String(Number(minPrice)))); }

  if (maxPrice) { conditions.push(lte(events.price, String(Number(maxPrice)))); }

  if (location) {
    conditions.push(like(events.location, `%${location}%`));
  }

  const allConditions = [eq(events.status, 'published'), ...conditions];
  const whereClause = and(...allConditions);

  const searchResults = await db
    .select({
      id: events.id,
      title: events.title,
      shortDescription: events.shortDescription,
      startDate: events.startDate,
      endDate: events.endDate,
      location: events.location,
      price: events.price,
      currency: events.currency,
      capacity: events.capacity,
      availableTickets: events.availableTickets,
      imageUrl: events.imageUrl,
      tags: events.tags,
      organizer: {
        firstName: users.firstName,
        lastName: users.lastName,
        avatar: users.avatar,
      },
      category: {
        name: category.name,
        color: category.color,
        icon: category.icon,
      },
    })
    .from(events)
    .innerJoin(users, eq(events.organizerId, users.id))
    .innerJoin(category, eq(events.categoryId, category.id))
    .where(whereClause)
    .orderBy(desc(events.startDate))
    .limit(limit as number)
    .offset(offset);

  res.json(new ApiResponse(200, { events: searchResults, page, limit, query: req.query }));
});

