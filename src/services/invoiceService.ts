import { prisma } from '../prisma';
import type { Actor } from './types';

type CreateInvoiceInput = { taxProfileId: number; amount: number; issuedAt?: Date };
type UpdateInvoiceInput = { taxProfileId?: number; amount?: number; issuedAt?: Date };

export async function createInvoice(input: CreateInvoiceInput, actor: Actor) {
  const data: any = { ...input };
  if (actor.role !== 'ADMIN') {
    const tp = await prisma.taxProfile.findUnique({ where: { id: data.taxProfileId } });
    if (!tp || tp.userId !== actor.id) throw new Error('FORBIDDEN');
  }
  return prisma.invoice.create({ data });
}

export async function listInvoices(
  params: { page?: number; limit?: number; taxProfileId?: number; minAmount?: number; maxAmount?: number },
  actor: Actor
) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, params.limit || 10);
  const skip = (page - 1) * limit;

  const where: any = {};
  if (typeof params.taxProfileId === 'number') where.taxProfileId = params.taxProfileId;
  if (typeof params.minAmount === 'number' || typeof params.maxAmount === 'number') {
    where.amount = {};
    if (typeof params.minAmount === 'number') where.amount.gte = params.minAmount;
    if (typeof params.maxAmount === 'number') where.amount.lte = params.maxAmount;
  }
  if (actor.role !== 'ADMIN' && typeof actor.id === 'number') where.taxProfile = { userId: actor.id };

  return prisma.invoice.findMany({ where, skip, take: limit, orderBy: { id: 'asc' } });
}

export async function getInvoice(id: number, actor: Actor) {
  const invoice = await prisma.invoice.findUnique({ where: { id }, include: { taxProfile: true } });
  if (!invoice) return null;
  if (actor.role !== 'ADMIN' && invoice.taxProfile.userId !== actor.id) throw new Error('FORBIDDEN');
  return invoice;
}

export async function updateInvoice(id: number, input: UpdateInvoiceInput, actor: Actor) {
  const existing = await prisma.invoice.findUnique({ where: { id }, include: { taxProfile: true } });
  if (!existing) return null;
  if (actor.role !== 'ADMIN' && existing.taxProfile.userId !== actor.id) throw new Error('FORBIDDEN');
  return prisma.invoice.update({ where: { id }, data: input });
}

export async function deleteInvoice(id: number, actor: Actor) {
  const existing = await prisma.invoice.findUnique({ where: { id }, include: { taxProfile: true } });
  if (!existing) return null;
  if (actor.role !== 'ADMIN' && existing.taxProfile.userId !== actor.id) throw new Error('FORBIDDEN');
  await prisma.invoice.delete({ where: { id } });
  return true;
}
