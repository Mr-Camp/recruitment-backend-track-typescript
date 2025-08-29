import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { logger } from '../logger';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'Unauthorized' });
  const [, token] = auth.split(' ');
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: number, role?: string };
    (req as any).userId = payload.userId;
    (req as any).userRole = payload.role || 'USER';
    next();
  } catch (err) {
    logger.error(err);
    res.status(401).json({ error: 'Unauthorized' });
  }
}
