import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { verifyOrBindOwnerAdmin } from '../db/users.ts';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  adminUser?: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
    role: string;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado: sesión requerida.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    if (!decodedToken.email) {
      return res.status(401).json({ error: 'No autorizado: cuenta sin correo válido.' });
    }

    const result = await verifyOrBindOwnerAdmin(
      decodedToken.uid,
      decodedToken.email,
      decodedToken.name ?? null
    );

    if (!result.authorized || !result.admin) {
      return res.status(403).json({
        error: 'Acceso restringido únicamente al administrador propietario registrado.',
      });
    }

    req.user = decodedToken;
    req.adminUser = result.admin;
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Sesión inválida o expirada. Inicia sesión nuevamente.' });
  }
};
