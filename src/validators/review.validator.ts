import { body, param } from 'express-validator';

export const createReviewValidator = [
  body('eventId')
    .isInt()
    .withMessage('ID événement invalide'),
  
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('La note doit être entre 1 et 5'),
  
  body('comment')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Le commentaire doit contenir entre 10 et 1000 caractères'),
];

export const updateReviewValidator = [
  param('id')
    .isInt()
    .withMessage('ID avis invalide'),
  
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('La note doit être entre 1 et 5'),
  
  body('comment')
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Le commentaire doit contenir entre 10 et 1000 caractères'),
];

export const reviewIdValidator = [
  param('id')
    .isInt()
    .withMessage('ID avis invalide'),
];
