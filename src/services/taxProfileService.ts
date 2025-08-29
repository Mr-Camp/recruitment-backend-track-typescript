import { prisma } from '../prisma';
import type { Actor } from './types';

type CreateTaxProfileInput = { userId?: number };
type UpdateTaxProfileInput = { userId?: number };

export async function createTaxProfile(input: CreateTaxProfileInput, actor: Actor) {
  const data: any = { ...input };
  if (actor.role !== 'ADMIN') data.userId = actor.id;
  return prisma.taxProfile.create({ data });
}

export async function listTaxProfiles(
  params: { page?: number; limit?: number; userId?: number },
  actor: Actor
) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, params.limit || 10);
  const skip = (page - 1) * limit;
  const where: any = {};
  if (typeof params.userId === 'number') where.userId = params.userId;
  if (actor.role !== 'ADMIN' && typeof actor.id === 'number') where.userId = actor.id;
  return prisma.taxProfile.findMany({ where, skip, take: limit, orderBy: { id: 'asc' } });
}

export async function getTaxProfile(id: number, actor: Actor) {
  const profile = await prisma.taxProfile.findUnique({ where: { id } });
  if (!profile) return null;
  if (actor.role !== 'ADMIN' && profile.userId !== actor.id) throw new Error('FORBIDDEN');
  return profile;
}

export async function updateTaxProfile(id: number, input: UpdateTaxProfileInput, actor: Actor) {
  const existing = await prisma.taxProfile.findUnique({ where: { id } });
  if (!existing) return null;
  if (actor.role !== 'ADMIN' && existing.userId !== actor.id) throw new Error('FORBIDDEN');
  const data: any = { ...input };
  if (actor.role !== 'ADMIN') delete data.userId;
  return prisma.taxProfile.update({ where: { id }, data });
}

export async function deleteTaxProfile(id: number, actor: Actor) {
  const existing = await prisma.taxProfile.findUnique({ where: { id } });
  if (!existing) return null;
  if (actor.role !== 'ADMIN' && existing.userId !== actor.id) throw new Error('FORBIDDEN');
  await prisma.taxProfile.delete({ where: { id } });
  return true;
}
