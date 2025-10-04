import { Request, Response } from 'express';
import { db } from '../db';
import { users } from '../db/schemas';
import { eq } from 'drizzle-orm';
import { hashPassword, comparePassword, generateResetToken, generateVerificationToken } from '../utils/password';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../utils/asyncHandler';
import { emailService } from '../services/email.service';
import { AuthRequest } from '../middleware/auth.middleware';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const { email, password, firstName, lastName, phone } = req.body;

  // Vérifier si l'utilisateur existe déjà
  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  if (existingUser) {
    throw new ApiError(409, 'Un utilisateur avec cet email existe déjà');
  }

  // Hasher le mot de passe
  const hashedPassword = await hashPassword(password);
  
  // Générer le token de vérification
  const verificationToken = generateVerificationToken();

  // Créer l'utilisateur
  const [newUser] = await db.insert(users).values({
    email,
    password: hashedPassword,
    firstName,
    lastName,
    phone,
    verificationToken,
  });

  // Envoyer l'email de vérification
  await emailService.sendVerificationEmail(email, verificationToken, firstName);

  res.status(201).json(
    new ApiResponse(201, {
      message: 'Utilisateur créé avec succès. Veuillez vérifier votre email.',
      user: {
        id: newUser.insertId,
        email,
        firstName,
        lastName,
      }
    }, 'Inscription réussie')
  );
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  // Trouver l'utilisateur
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  if (!user) {
    throw new ApiError(401, 'Email ou mot de passe incorrect');
  }

  // Vérifier le mot de passe
  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Email ou mot de passe incorrect');
  }

  // Vérifier si le compte est actif
  if (!user.isActive) {
    throw new ApiError(401, 'Compte désactivé');
  }

  // Vérifier si l'email est vérifié
  if (!user.isVerified) {
    throw new ApiError(401, 'Email non vérifié. Vérifiez votre boîte mail.');
  }

  // Générer les tokens
  const tokens = generateTokens({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  // Mettre à jour la dernière connexion
  await db
    .update(users)
    .set({ lastLogin: new Date() })
    .where(eq(users.id, user.id));

  // Configurer les cookies
  res.cookie('refreshToken', tokens.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 jours
  });

  res.json(
    new ApiResponse(200, {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        avatar: user.avatar,
      },
      accessToken: tokens.accessToken,
    }, 'Connexion réussie')
  );
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  res.clearCookie('refreshToken');
  res.json(new ApiResponse(200, null, 'Déconnexion réussie'));
});

export const refreshToken = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = req.cookies;

  if (!refreshToken) {
    throw new ApiError(401, 'Token de rafraîchissement manquant');
  }

  try {
    const decoded = verifyRefreshToken(refreshToken);
    
    // Vérifier que l'utilisateur existe toujours
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, decoded.userId));

    if (!user || !user.isActive) {
      throw new ApiError(401, 'Utilisateur non trouvé ou désactivé');
    }

    // Générer de nouveaux tokens
    const tokens = generateTokens({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    // Configurer le nouveau cookie
    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json(
      new ApiResponse(200, {
        accessToken: tokens.accessToken,
      }, 'Token rafraîchi')
    );
  } catch (error) {
    res.clearCookie('refreshToken');
    throw new ApiError(401, 'Token de rafraîchissement invalide');
  }
});

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.params;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.verificationToken, token));

  if (!user) {
    throw new ApiError(400, 'Token de vérification invalide');
  }

  // Marquer comme vérifié
  await db
    .update(users)
    .set({
      isVerified: true,
      verificationToken: null,
    })
    .where(eq(users.id, user.id));

  res.json(new ApiResponse(200, null, 'Email vérifié avec succès'));
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const { email } = req.body;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email));

  if (!user) {
    // Pour la sécurité, on ne révèle pas si l'email existe
    res.json(new ApiResponse(200, null, 'Si cet email existe, un lien de réinitialisation a été envoyé'));
    return;
  }

  // Générer le token de réinitialisation
  const resetToken = generateResetToken();
  const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 heure

  // Sauvegarder le token
  await db
    .update(users)
    .set({
      resetPasswordToken: resetToken,
      resetPasswordExpires: resetExpires,
    })
    .where(eq(users.id, user.id));

  // Envoyer l'email
  await emailService.sendPasswordResetEmail(email, resetToken, user.firstName);

  res.json(new ApiResponse(200, null, 'Si cet email existe, un lien de réinitialisation a été envoyé'));
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const { token } = req.params;
  const { password } = req.body;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.resetPasswordToken, token));

  if (!user || !user.resetPasswordExpires || user.resetPasswordExpires < new Date()) {
    throw new ApiError(400, 'Token de réinitialisation invalide ou expiré');
  }

  // Hasher le nouveau mot de passe
  const hashedPassword = await hashPassword(password);

  // Mettre à jour le mot de passe
  await db
    .update(users)
    .set({
      password: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    })
    .where(eq(users.id, user.id));

  res.json(new ApiResponse(200, null, 'Mot de passe réinitialisé avec succès'));
});

export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      phone: users.phone,
      avatar: users.avatar,
      bio: users.bio,
      role: users.role,
      isVerified: users.isVerified,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, req.user!.id));

  res.json(new ApiResponse(200, { user }));
});