import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db';
import { users } from '../db/schemas';
import { eq } from 'drizzle-orm';
import { ApiError } from '../utils/ApiError';
import 'multer';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'user' | 'organizer' | 'admin';
    firstName: string;
    lastName: string;
  };
  file?: Express.Multer.File;
  files?: Express.Multer.File[];
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      throw new ApiError(401, 'Token d\'accès requis');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Vérifier que l'utilisateur existe toujours
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        firstName: users.firstName,
        lastName: users.lastName,
        isActive: users.isActive,
        isVerified: users.isVerified,
      })
      .from(users)
      .where(eq(users.id, decoded.userId));

    if (!user) {
      throw new ApiError(401, 'Utilisateur non trouvé');
    }

    if (!user.isActive) {
      throw new ApiError(401, 'Compte désactivé');
    }

    if (!user.isVerified) {
      throw new ApiError(401, 'Email non vérifié');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(new ApiError(401, 'Token invalide'));
    } else {
      next(error);
    }
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      const [user] = await db
        .select({
          id: users.id,
          email: users.email,
          role: users.role,
          firstName: users.firstName,
          lastName: users.lastName,
          isActive: users.isActive,
        })
        .from(users)
        .where(eq(users.id, decoded.userId));

      if (user && user.isActive) {
        req.user = user;
      }
    }

    next();
  } catch (error) {
    // En cas d'erreur avec le token optionnel, on continue sans utilisateur
    next();
  }
};

export const requireRoles = (...roles: ('user' | 'organizer' | 'admin')[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentification requise'));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Permissions insuffisantes'));
    }

    next();
  };
};
