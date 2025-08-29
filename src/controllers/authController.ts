import { Request, Response } from 'express';
import { logger } from '../logger';
import * as authService from '../services/authService';

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const token = await authService.login(email, password);
    res.json({ token });
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'INVALID_CREDENTIALS') {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    res.status(500).json({ error: 'Login failed' });
  }
}
