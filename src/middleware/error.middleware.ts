import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';

export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let err = error;

  // Si ce n'est pas une ApiError, on la transforme
  if (!(error instanceof ApiError)) {
    const statusCode = 500;
    const message = process.env.NODE_ENV === 'production' 
      ? 'Erreur interne du serveur' 
      : error.message;
    err = new ApiError(statusCode, message, error.stack);
  }

  const apiError = err as ApiError;

  // Log de l'erreur
  console.error('Error:', {
    message: apiError.message,
    status: apiError.statusCode,
    stack: apiError.stack,
    url: req.url,
    method: req.method,
    timestamp: new Date().toISOString(),
  });

  // Réponse d'erreur
  res.status(apiError.statusCode).json({
    success: false,
    message: apiError.message,
    ...(process.env.NODE_ENV === 'development' && { stack: apiError.stack }),
  });
};