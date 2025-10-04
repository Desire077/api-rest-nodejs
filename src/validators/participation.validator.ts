import { param } from 'express-validator';

export const participationIdValidator = [
  param('id')
    .isInt()
    .withMessage('ID participation invalide'),
];

export const eventParticipationValidator = [
  param('eventId')
    .isInt()
    .withMessage('ID événement invalide'),
];