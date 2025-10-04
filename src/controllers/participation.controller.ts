import { Request, Response } from 'express';
import { db } from '../db';
import { participations, events, users } from '../db/schemas';
import { eq, and, sql, desc } from 'drizzle-orm';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';
import { emailService } from '../services/email.service';

export const registerForEvent = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { eventId } = req.params;
  const userId = req.user!.id;

  // Vérifier que l'événement existe
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(eventId)));

  if (!event) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  // Vérifier que l'événement n'a pas commencé
  if (new Date(event.startDate) <= new Date()) {
    throw new ApiError(400, 'Impossible de s\'inscrire à un événement déjà commencé');
  }

  // Vérifier que l'utilisateur n'est pas déjà inscrit
  const [existingParticipation] = await db
    .select()
    .from(participations)
    .where(and(
      eq(participations.userId, userId),
      eq(participations.eventId, eventId),
      eq(participations.isActive, true)
    ));

  if (existingParticipation) {
    throw new ApiError(409, 'Vous êtes déjà inscrit à cet événement');
  }

  // Vérifier qu'il y a encore de la place
  if (typeof event.capacity === 'number' && typeof event.availableTickets === 'number') {
    if (event.capacity > 0 && event.availableTickets <= 0) {
      throw new ApiError(409, 'Événement complet');
    }
  }

  // Créer la participation
  await db.insert(participations).values({
    userId,
    eventId,
    status: 'confirmed',
    confirmationDate: new Date(),
  });

  // Incrémenter le nombre de participants
  await db
    .update(events)
    .set({ availableTickets: sql`${events.availableTickets} - 1` })
    .where(eq(events.id, Number(eventId))); // keep numeric here (events.id is INT)

  // Envoyer l'email de confirmation
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  await emailService.sendEventConfirmationEmail(
    user.email,
    event.title,
    event.startDate.toLocaleDateString('fr-FR'),
    `${user.firstName} ${user.lastName}`
  );

  res.status(201).json(new ApiResponse(201, null, 'Inscription confirmée'));
});

export const cancelParticipation = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const [participation] = await db
    .select()
    .from(participations)
    .innerJoin(events, eq(participations.eventId, events.id))
    .where(eq(participations.id, id));

  if (!participation) {
    throw new ApiError(404, 'Participation non trouvée');
  }

  if (participation.participations.userId !== req.user!.id) {
    throw new ApiError(403, 'Non autorisé');
  }

  // Vérifier qu'on peut encore annuler
  const eventStart = new Date(participation.events.startDate);
  const now = new Date();
  const hoursDiff = (eventStart.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (hoursDiff < 24) {
    throw new ApiError(400, 'Impossible d\'annuler moins de 24h avant l\'événement');
  }

  // Annuler la participation
  await db
    .update(participations)
    .set({
      status: 'cancelled',
      cancellationDate: new Date(),
      isActive: false,
    })
    .where(eq(participations.id, id));

  // Décrémenter le nombre de participants
  await db
    .update(events)
    .set({ availableTickets: sql`${events.availableTickets} + 1` })
    .where(eq(events.id, Number(participation.participations.eventId)));

  res.json(new ApiResponse(200, null, 'Participation annulée'));
});

export const getMyParticipations = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  const myParticipations = await db
    .select({
      id: participations.id,
      status: participations.status,
      registrationDate: participations.registrationDate,
      event: {
        id: events.id,
        title: events.title,
        startDate: events.startDate,
        endDate: events.endDate,
        location: events.location,
        imageUrl: events.imageUrl,
      },
    })
    .from(participations)
    .innerJoin(events, eq(participations.eventId, events.id))
    .where(and(
      eq(participations.userId, req.user!.id),
      eq(participations.isActive, true)
    ))
    .orderBy(desc(participations.registrationDate))
    .limit(limit)
    .offset(offset);

  res.json(new ApiResponse(200, { participations: myParticipations, page, limit }));
});

export const getEventParticipants = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { eventId } = req.params;

  // Vérifier que l'événement existe et que l'utilisateur en est l'organisateur
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(eventId)));

  if (!event) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  if (event.organizerId !== Number(req.user!.id) && req.user!.role !== 'admin') {
    throw new ApiError(403, 'Non autorisé');
  }

  const participants = await db
    .select({
      id: participations.id,
      status: participations.status,
      registrationDate: participations.registrationDate,
      user: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        avatar: users.avatar,
      },
    })
    .from(participations)
    .innerJoin(users, eq(participations.userId, users.id))
    .where(and(
      eq(participations.eventId, eventId),
      eq(participations.isActive, true)
    ))
    .orderBy(desc(participations.registrationDate));

  res.json(new ApiResponse(200, { participants }));
});

export const confirmParticipation = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  // Vérifier que la participation existe
  const [participation] = await db
    .select({
      id: participations.id,
      userId: participations.userId,
      eventId: participations.eventId,
      status: participations.status,
    })
    .from(participations)
    .where(eq(participations.id, id));

  if (!participation) {
    throw new ApiError(404, 'Participation non trouvée');
  }

  // Vérifier que l'utilisateur est l'organisateur de l'événement
  const [event] = await db
    .select({ organizerId: events.organizerId })
    .from(events)
    .where(eq(events.id, Number(participation.eventId)));

  if (!event || event.organizerId !== Number(userId)) {
    throw new ApiError(403, 'Vous n\'êtes pas autorisé à confirmer cette participation');
  }

  // Mettre à jour le statut de la participation
  await db
    .update(participations)
    .set({ 
      status: 'confirmed',
      updatedAt: new Date()
    })
    .where(eq(participations.id, id));

  res.json(new ApiResponse(200, null, 'Participation confirmée avec succès'));
});