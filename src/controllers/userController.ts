import { Request, Response } from 'express';
import { logger } from '../logger';
import * as userService from '../services/userService';
import type { Actor } from '../services/types';

export async function createUser(req: Request, res: Response) {
  try {
    const result = await userService.createUser(req.body);
    res.status(201).json(result);
  } catch (err) {
    logger.error(err);
    res.status(400).json({ error: 'Could not create user' });
  }
}

/**
 * List users with optional pagination and filtering.
 *
 * Query parameters:
 * - `page`: page number starting from 1 (default 1)
 * - `limit`: number of items per page (default 10)
 * - `email`: filter by exact email
 * - `name`: filter by name substring match
 */
export async function listUsers(req: Request, res: Response) {
  const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
  const users = await userService.listUsers(
    {
      page: parseInt((req.query.page as string) || '1'),
      limit: parseInt((req.query.limit as string) || '10'),
      email: req.query.email ? String(req.query.email) : undefined,
      name: req.query.name ? String(req.query.name) : undefined,
    },
    actor
  );
  res.json(users);
}

export async function getUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
  try {
    const user = await userService.getUser(id, actor);
    if (!user) return res.status(404).json({ error: 'Not found' });
    res.json(user);
  } catch (err) {
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    throw err;
  }
}

export async function updateUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const user = await userService.updateUser(id, req.body, actor);
    res.json(user);
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(404).json({ error: 'Not found' });
  }
}

export async function deleteUser(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    await userService.deleteUser(id, actor);
    res.status(204).send();
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(404).json({ error: 'Not found' });
  }
}
