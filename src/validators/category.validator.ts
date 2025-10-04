import { body, param } from 'express-validator';

export const createCategoryValidator = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Le nom doit contenir entre 2 et 100 caractères')
    .matches(/^[a-zA-ZÀ-ÿ\s'-]+$/)
    .withMessage('Le nom ne peut contenir que des lettres'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La description ne peut dépasser 500 caractères'),
  
  body('icon')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('L\'icône ne peut dépasser 100 caractères'),
  
  body('color')
    .optional()
    .matches(/^#[0-9A-Fa-f]{6}$/)
    .withMessage('Couleur hexadécimale invalide'),
];

export const updateCategoryValidator = [
  param('id')
    .isInt()
    .withMessage('ID catégorie invalide'),
  
  ...createCategoryValidator.map(validator => validator.optional()),
];

export const categoryIdValidator = [
  param('id')
    .isInt()
    .withMessage('ID catégorie invalide'),
];