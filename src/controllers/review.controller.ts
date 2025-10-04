import { Request, Response } from 'express';
import { db } from '../db';
import { reviews, events, users } from '../db/schemas';
import { eq, and, desc } from 'drizzle-orm';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';

export const createReview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { eventId, rating, comment } = req.body;
  const userId = req.user!.id;

  // Vérifier que l'événement existe
  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, Number(eventId)));

  if (!event) {
    throw new ApiError(404, 'Événement non trouvé');
  }

  // Vérifier que l'utilisateur n'a pas déjà laissé un avis
  const [existingReview] = await db
    .select()
    .from(reviews)
    .where(and(
      eq(reviews.userId, userId),
      eq(reviews.eventId, eventId)
    ));

  if (existingReview) {
    throw new ApiError(409, 'Vous avez déjà laissé un avis pour cet événement');
  }

  // Créer l'avis
  const [newReview] = await db.insert(reviews).values({
    userId,
    eventId: eventId,
    rating,
    comment,
  });

  res.status(201).json(
    new ApiResponse(201, { review: newReview }, 'Avis créé avec succès')
  );
});

export const updateReview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { rating, comment } = req.body;
  const userId = req.user!.id;

  // Vérifier que l'avis existe et appartient à l'utilisateur
  const [review] = await db
    .select()
    .from(reviews)
    .where(and(
      eq(reviews.id, id),
      eq(reviews.userId, userId)
    ));

  if (!review) {
    throw new ApiError(404, 'Avis non trouvé');
  }

  // Mettre à jour l'avis
  await db
    .update(reviews)
    .set({ rating, comment, updatedAt: new Date() })
    .where(eq(reviews.id, id));

  res.json(new ApiResponse(200, null, 'Avis mis à jour'));
});

export const deleteReview = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const userId = req.user!.id;

  // Vérifier que l'avis existe et appartient à l'utilisateur
  const [review] = await db
    .select()
    .from(reviews)
    .where(and(
      eq(reviews.id, id),
      eq(reviews.userId, userId)
    ));

  if (!review) {
    throw new ApiError(404, 'Avis non trouvé');
  }

  // Supprimer l'avis
  await db
    .delete(reviews)
    .where(eq(reviews.id, id));

  res.json(new ApiResponse(200, null, 'Avis supprimé'));
});

export const getEventReviews = asyncHandler(async (req: Request, res: Response) => {
  const { eventId } = req.params;

  const eventReviews = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      user: {
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        avatar: users.avatar,
      },
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(eq(reviews.eventId, eventId))
    .orderBy(desc(reviews.createdAt));

  res.json(new ApiResponse(200, { reviews: eventReviews }));
});

export const getMyReviews = asyncHandler(async (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;

  const myReviews = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      event: {
        id: events.id,
        title: events.title,
        startDate: events.startDate,
        imageUrl: events.imageUrl,
      },
    })
    .from(reviews)
    .innerJoin(events, eq(reviews.eventId, events.id))
    .where(eq(reviews.userId, userId))
    .orderBy(desc(reviews.createdAt));

  res.json(new ApiResponse(200, { reviews: myReviews }));
});
