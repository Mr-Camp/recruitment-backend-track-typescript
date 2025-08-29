import { Request, Response } from 'express';
import { logger } from '../logger';
import * as service from '../services/taxProfileService';
import type { Actor } from '../services/types';

export async function createTaxProfile(req: Request, res: Response) {
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const profile = await service.createTaxProfile(req.body, actor);
    res.status(201).json(profile);
  } catch (err) {
    logger.error(err);
    res.status(400).json({ error: 'Could not create tax profile' });
  }
}

/**
 * List tax profiles with optional pagination and filtering.
 *
 * Query parameters:
 * - `page`: page number starting from 1 (default 1)
 * - `limit`: number of items per page (default 10)
 * - `userId`: filter profiles belonging to the given user
 */
export async function listTaxProfiles(req: Request, res: Response) {
  const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
  const profiles = await service.listTaxProfiles(
    {
      page: parseInt((req.query.page as string) || '1'),
      limit: parseInt((req.query.limit as string) || '10'),
      userId: req.query.userId ? Number(req.query.userId) : undefined,
    },
    actor
  );
  res.json(profiles);
}

export async function getTaxProfile(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const profile = await service.getTaxProfile(id, actor);
    if (!profile) return res.status(404).json({ error: 'Not found' });
    res.json(profile);
  } catch (err) {
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    throw err;
  }
}

export async function updateTaxProfile(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const profile = await service.updateTaxProfile(id, req.body, actor);
    if (!profile) return res.status(404).json({ error: 'Not found' });
    res.json(profile);
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(404).json({ error: 'Not found' });
  }
}

export async function deleteTaxProfile(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const ok = await service.deleteTaxProfile(id, actor);
    if (!ok) return res.status(404).json({ error: 'Not found' });
    res.status(204).send();
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(404).json({ error: 'Not found' });
  }
}
