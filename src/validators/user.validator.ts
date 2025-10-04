import { body, param } from 'express-validator';

export const updateProfileValidator = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le prénom doit contenir entre 2 et 50 caractères')
    .matches(/^[a-zA-ZÀ-ÿ\s'-]+$/)
    .withMessage('Le prénom ne peut contenir que des lettres'),
  
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Le nom doit contenir entre 2 et 50 caractères')
    .matches(/^[a-zA-ZÀ-ÿ\s'-]+$/)
    .withMessage('Le nom ne peut contenir que des lettres'),
  
  body('phone')
    .optional()
    .matches(/^(?:\+33|0)[1-9](?:[0-9]{8})$/)
    .withMessage('Numéro de téléphone français invalide'),
  
  body('bio')
    .optional()
    .isLength({ max: 500 })
    .withMessage('La bio ne peut dépasser 500 caractères'),
];

export const userIdValidator = [
  param('id')
    .isInt()
    .withMessage('ID utilisateur invalide'),
];