import { Router } from 'express';
import * as participationController from '../controllers/participation.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { handleValidationErrors } from '../middleware/validation.middleware';
import { eventParticipationValidator } from '../validators/participation.validator';

const router = Router();

// Participation routes
router.post('/events/:eventId/register', authenticateToken, eventParticipationValidator, handleValidationErrors, participationController.registerForEvent);
router.delete('/:id', authenticateToken, participationController.cancelParticipation);
router.get('/my-participations', authenticateToken, participationController.getMyParticipations);
router.get('/events/:eventId/participants', authenticateToken, participationController.getEventParticipants);
router.put('/:id/confirm', authenticateToken, participationController.confirmParticipation);

export default router;
