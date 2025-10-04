import { Request, Response } from 'express';
import { db } from '../db';
import { users } from '../db/schemas';
import { eq } from 'drizzle-orm';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';
import { fileService } from '../services/file.service';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const [user] = await db
    .select({
      id: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
      avatar: users.avatar,
      bio: users.bio,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, id));

  if (!user) {
    throw new ApiError(404, 'Utilisateur non trouvé');
  }

  res.json(new ApiResponse(200, { user }));
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { firstName, lastName, phone, bio } = req.body;

  // Vérifier que l'utilisateur met à jour son propre profil
  if (req.user!.id !== id && req.user!.role !== 'admin') {
    throw new ApiError(403, 'Non autorisé à modifier ce profil');
  }

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.id, id));

  if (!existingUser) {
    throw new ApiError(404, 'Utilisateur non trouvé');
  }

  // Construire l'objet de mise à jour
  const updateData: any = {};
  if (firstName !== undefined) updateData.firstName = firstName;
  if (lastName !== undefined) updateData.lastName = lastName;
  if (phone !== undefined) updateData.phone = phone;
  if (bio !== undefined) updateData.bio = bio;

  // Gérer l'upload d'avatar
  if (req.file) {
    // Supprimer l'ancien avatar s'il existe
    if (existingUser.avatar) {
      await fileService.deleteFile(existingUser.avatar);
    }
    updateData.avatar = `/uploads/${req.file.filename}`;
  }

  if (Object.keys(updateData).length === 0) {
    throw new ApiError(400, 'Aucune donnée à mettre à jour');
  }

  // Mettre à jour l'utilisateur
  await db
    .update(users)
    .set(updateData)
    .where(eq(users.id, id));

  // Récupérer l'utilisateur mis à jour
  const [updatedUser] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      phone: users.phone,
      avatar: users.avatar,
      bio: users.bio,
      role: users.role,
    })
    .from(users)
    .where(eq(users.id, id));

  res.json(new ApiResponse(200, { user: updatedUser }, 'Profil mis à jour'));
});

export const deleteAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Vérifier que l'utilisateur supprime son propre compte
  if (req.user!.id !== id && req.user!.role !== 'admin') {
    throw new ApiError(403, 'Non autorisé à supprimer ce compte');
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, id));

  if (!user) {
    throw new ApiError(404, 'Utilisateur non trouvé');
  }

  // Supprimer l'avatar s'il existe
  if (user.avatar) {
    await fileService.deleteFile(user.avatar);
  }

  // Désactiver le compte plutôt que de le supprimer
  await db
    .update(users)
    .set({ isActive: false })
    .where(eq(users.id, id));

  res.json(new ApiResponse(200, null, 'Compte supprimé'));
});

export const getAllUsers = asyncHandler(async (req: AuthRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;
  const offset = (page - 1) * limit;

  const allUsers = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      role: users.role,
      isVerified: users.isVerified,
      isActive: users.isActive,
      createdAt: users.createdAt,
      lastLogin: users.lastLogin,
    })
    .from(users)
    .limit(limit)
    .offset(offset);

  res.json(new ApiResponse(200, { users: allUsers, page, limit }));
});