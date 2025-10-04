import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { handleValidationErrors } from '../middleware/validation.middleware';
import { registerValidator, loginValidator, forgotPasswordValidator, resetPasswordValidator } from '../validators/auth.validator';

const router = Router();

// Auth routes
router.post('/register', registerValidator, handleValidationErrors, authController.register);
router.post('/login', loginValidator, handleValidationErrors, authController.login);
router.post('/refresh', authController.refreshToken);
router.post('/logout', authController.logout);
router.get('/verify/:token', authController.verifyEmail);
router.post('/forgot-password', forgotPasswordValidator, handleValidationErrors, authController.forgotPassword);
router.post('/reset-password/:token', resetPasswordValidator, handleValidationErrors, authController.resetPassword);

export default router;
