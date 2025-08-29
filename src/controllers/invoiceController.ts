import { Request, Response } from 'express';
import { logger } from '../logger';
import * as service from '../services/invoiceService';
import type { Actor } from '../services/types';

export async function createInvoice(req: Request, res: Response) {
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const invoice = await service.createInvoice(req.body, actor);
    res.status(201).json(invoice);
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(400).json({ error: 'Could not create invoice' });
  }
}

/**
 * List invoices with optional pagination and filtering.
 *
 * Query parameters:
 * - `page`: page number starting from 1 (default 1)
 * - `limit`: number of items per page (default 10)
 * - `taxProfileId`: filter by related tax profile
 * - `minAmount`/`maxAmount`: filter by amount range
 */
export async function listInvoices(req: Request, res: Response) {
  const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
  const invoices = await service.listInvoices(
    {
      page: parseInt((req.query.page as string) || '1'),
      limit: parseInt((req.query.limit as string) || '10'),
      taxProfileId: req.query.taxProfileId ? Number(req.query.taxProfileId) : undefined,
      minAmount: req.query.minAmount ? Number(req.query.minAmount) : undefined,
      maxAmount: req.query.maxAmount ? Number(req.query.maxAmount) : undefined,
    },
    actor
  );
  res.json(invoices);
}

export async function getInvoice(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const invoice = await service.getInvoice(id, actor);
    if (!invoice) return res.status(404).json({ error: 'Not found' });
    res.json(invoice);
  } catch (err) {
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    throw err;
  }
}

export async function updateInvoice(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const invoice = await service.updateInvoice(id, req.body, actor);
    if (!invoice) return res.status(404).json({ error: 'Not found' });
    res.json(invoice);
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(404).json({ error: 'Not found' });
  }
}

export async function deleteInvoice(req: Request, res: Response) {
  const id = Number(req.params.id);
  try {
    const actor: Actor = { id: (req as any).userId, role: (req as any).userRole };
    const ok = await service.deleteInvoice(id, actor);
    if (!ok) return res.status(404).json({ error: 'Not found' });
    res.status(204).send();
  } catch (err) {
    logger.error(err);
    if ((err as Error).message === 'FORBIDDEN') return res.status(403).json({ error: 'Forbidden' });
    res.status(404).json({ error: 'Not found' });
  }
}
