import { Router } from 'express';
import * as userController from '../controllers/user.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { handleValidationErrors } from '../middleware/validation.middleware';
import { updateProfileValidator } from '../validators/user.validator';

const router = Router();

// User routes
router.get('/me', authenticateToken, userController.getProfile);
router.get('/:id', userController.getProfile);
router.put('/:id', authenticateToken, updateProfileValidator, handleValidationErrors, userController.updateProfile);
router.delete('/:id', authenticateToken, userController.deleteAccount);
router.get('/', authenticateToken, userController.getAllUsers);

export default router;


