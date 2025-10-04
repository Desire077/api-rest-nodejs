import { Router } from 'express';
import * as reviewController from '../controllers/review.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { handleValidationErrors } from '../middleware/validation.middleware';
import { createReviewValidator, updateReviewValidator } from '../validators/review.validator';

const router = Router();

// Review routes
router.post('/', authenticateToken, createReviewValidator, handleValidationErrors, reviewController.createReview);
router.put('/:id', authenticateToken, updateReviewValidator, handleValidationErrors, reviewController.updateReview);
router.delete('/:id', authenticateToken, reviewController.deleteReview);
router.get('/events/:eventId', reviewController.getEventReviews);
router.get('/my-reviews', authenticateToken, reviewController.getMyReviews);

export default router;
