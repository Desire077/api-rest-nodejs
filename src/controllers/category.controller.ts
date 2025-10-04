import { Request, Response } from 'express';
import { db } from '../db';
import { category } from '../db/schemas';
import { eq } from 'drizzle-orm';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';

export const getAllCategory = asyncHandler(async (req: Request, res: Response) => {
  const allCategory = await db.select().from(category);
  
  res.json(new ApiResponse(200, { category: allCategory }));
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const { name, description } = req.body;

  const [newCategory] = await db.insert(category).values({
    name,
    description,
  });

  res.status(201).json(
    new ApiResponse(201, { category: newCategory }, 'Catégorie créée avec succès')
  );
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { name, description } = req.body;

  const [updatedCategory] = await db
    .update(category)
    .set({ name, description })
    .where(eq(category.id, id));

  if (!updatedCategory) {
    throw new ApiError(404, 'Catégorie non trouvée');
  }

  res.json(new ApiResponse(200, { category: updatedCategory }, 'Catégorie mise à jour'));
});

export const deleteCategory = asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;

  const [deletedCategory] = await db
    .delete(category)
    .where(eq(category.id, id));

  if (!deletedCategory) {
    throw new ApiError(404, 'Catégorie non trouvée');
  }

  res.json(new ApiResponse(200, null, 'Catégorie supprimée'));
});
