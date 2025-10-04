import { Router } from 'express';
import * as eventController from '../controllers/event.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { handleValidationErrors } from '../middleware/validation.middleware';
import { eventValidation } from '../validators/event.validator';
import { uploadMultiple } from '../middleware/upload.middleware';

const router = Router();

// Event routes
router.get('/', eventController.getAllEvents);
router.get('/search', eventController.searchEvents);
router.get('/my-events', authenticateToken, eventController.getMyEvents);
router.get('/:id', eventController.getEvent);
router.post('/', authenticateToken, eventValidation.create, handleValidationErrors, eventController.createEvent);
router.put('/:id', authenticateToken, eventValidation.update, handleValidationErrors, eventController.updateEvent);
router.delete('/:id', authenticateToken, eventController.deleteEvent);
router.post('/:id/images', authenticateToken, uploadMultiple, eventController.uploadEventImages);

export default router;
