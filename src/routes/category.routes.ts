import { Router } from 'express';
import * as categoryController from '../controllers/category.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { handleValidationErrors } from '../middleware/validation.middleware';
import { createCategoryValidator, updateCategoryValidator } from '../validators/category.validator';

const router = Router();

// Category routes
router.get('/', categoryController.getAllCategory);
router.post('/', authenticateToken, createCategoryValidator, handleValidationErrors, categoryController.createCategory);
router.put('/:id', authenticateToken, updateCategoryValidator, handleValidationErrors, categoryController.updateCategory);
router.delete('/:id', authenticateToken, categoryController.deleteCategory);

export default router;
