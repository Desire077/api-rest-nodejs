// src/validators/event.validator.ts
import { body, query } from 'express-validator';

export const eventValidation = {
  create: [
    body('title')
      .trim()
      .notEmpty()
      .withMessage('Le titre est requis')
      .isLength({ min: 3, max: 255 })
      .withMessage('Le titre doit contenir entre 3 et 255 caractères'),
    
    body('description')
      .trim()
      .notEmpty()
      .withMessage('La description est requise')
      .isLength({ min: 10 })
      .withMessage('La description doit contenir au moins 10 caractères'),
    
    body('shortDescription')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('La description courte ne peut pas dépasser 500 caractères'),
    
    body('categoryId')
      .notEmpty()
      .withMessage('La catégorie est requise')
      .isInt({ min: 1 })
      .withMessage('ID de catégorie invalide'),
    
    body('location')
      .trim()
      .notEmpty()
      .withMessage('La localisation est requise'),
    
    body('address')
      .trim()
      .notEmpty()
      .withMessage("L'adresse est requise"),
    
    body('latitude')
      .optional()
      .isFloat({ min: -90, max: 90 })
      .withMessage('Latitude invalide'),
    
    body('longitude')
      .optional()
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude invalide'),
    
    body('startDate')
      .notEmpty()
      .withMessage('La date de début est requise')
      .isISO8601()
      .withMessage('Format de date invalide')
      .custom((value) => {
        if (new Date(value) < new Date()) {
          throw new Error('La date de début doit être dans le futur');
        }
        return true;
      }),
    
    body('endDate')
      .notEmpty()
      .withMessage('La date de fin est requise')
      .isISO8601()
      .withMessage('Format de date invalide')
      .custom((value, { req }) => {
        if (new Date(value) <= new Date(req.body.startDate)) {
          throw new Error('La date de fin doit être après la date de début');
        }
        return true;
      }),
    
    body('capacity')
      .notEmpty()
      .withMessage('La capacité est requise')
      .isInt({ min: 1 })
      .withMessage('La capacité doit être au moins 1'),
    
    body('price')
      .notEmpty()
      .withMessage('Le prix est requis')
      .isFloat({ min: 0 })
      .withMessage('Le prix doit être positif ou nul'),
    
    body('currency')
      .optional()
      .isLength({ min: 3, max: 3 })
      .withMessage('Code devise invalide (ex: EUR, USD)')
      .isUppercase()
      .withMessage('Le code devise doit être en majuscules'),
    
    body('status')
      .optional()
      .isIn(['draft', 'published', 'cancelled'])
      .withMessage('Statut invalide (draft, published ou cancelled)'),
    
    body('isFeatured')
      .optional()
      .isBoolean()
      .withMessage('isFeatured doit être un booléen'),
    
    body('tags')
      .optional()
      .isArray()
      .withMessage('Les tags doivent être un tableau'),
  ],

  update: [
    body('title')
      .optional()
      .trim()
      .isLength({ min: 3, max: 255 })
      .withMessage('Le titre doit contenir entre 3 et 255 caractères'),
    
    body('description')
      .optional()
      .trim()
      .isLength({ min: 10 })
      .withMessage('La description doit contenir au moins 10 caractères'),
    
    body('shortDescription')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('La description courte ne peut pas dépasser 500 caractères'),
    
    body('categoryId')
      .optional()
      .isInt({ min: 1 })
      .withMessage('ID de catégorie invalide'),
    
    body('location')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('La localisation ne peut pas être vide'),
    
    body('address')
      .optional()
      .trim()
      .notEmpty()
      .withMessage("L'adresse ne peut pas être vide"),
    
    body('latitude')
      .optional()
      .isFloat({ min: -90, max: 90 })
      .withMessage('Latitude invalide'),
    
    body('longitude')
      .optional()
      .isFloat({ min: -180, max: 180 })
      .withMessage('Longitude invalide'),
    
    body('startDate')
      .optional()
      .isISO8601()
      .withMessage('Format de date invalide'),
    
    body('endDate')
      .optional()
      .isISO8601()
      .withMessage('Format de date invalide'),
    
    body('capacity')
      .optional()
      .isInt({ min: 1 })
      .withMessage('La capacité doit être au moins 1'),
    
    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Le prix doit être positif ou nul'),
    
    body('currency')
      .optional()
      .isLength({ min: 3, max: 3 })
      .withMessage('Code devise invalide'),
    
    body('status')
      .optional()
      .isIn(['draft', 'published', 'cancelled'])
      .withMessage('Statut invalide (draft, published ou cancelled)'),
    
    body('isFeatured')
      .optional()
      .isBoolean()
      .withMessage('isFeatured doit être un booléen'),
    
    body('tags')
      .optional()
      .isArray()
      .withMessage('Les tags doivent être un tableau'),
  ],

  query: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Le numéro de page doit être au moins 1'),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('La limite doit être entre 1 et 100'),
    
    query('categoryId')
      .optional()
      .isInt({ min: 1 })
      .withMessage('ID de catégorie invalide'),
    
    query('status')
      .optional()
      .isIn(['draft', 'published', 'cancelled'])
      .withMessage('Statut invalide'),
    
    query('isFeatured')
      .optional()
      .isBoolean()
      .withMessage('isFeatured doit être un booléen'),
    
    query('location')
      .optional()
      .trim(),
    
    query('search')
      .optional()
      .trim(),
  ],
};