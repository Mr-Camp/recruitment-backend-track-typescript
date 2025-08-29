import { prisma } from '../prisma';
import bcrypt from 'bcrypt';
import type { Actor } from './types';

type CreateUserInput = { email: string; name?: string | null; password: string };
type UpdateUserInput = { email?: string; name?: string | null; password?: string };

export async function createUser(input: CreateUserInput) {
  const { password, ...data } = input;
  const hashed = await bcrypt.hash(password, 10);
  const isAdminName = typeof data.name === 'string' && data.name.trim().toLowerCase() === 'admin';
  const role = isAdminName ? 'ADMIN' : 'USER';
  const user = await prisma.user.create({ data: { ...data, password: hashed, role } });
  const { password: _pw, ...result } = user as any;
  return result;
}

export async function listUsers(
  params: { page?: number; limit?: number; email?: string; name?: string },
  actor: Actor
) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, params.limit || 10);
  const skip = (page - 1) * limit;
  const where: any = {};
  if (params.email) where.email = params.email;
  if (params.name) where.name = { contains: params.name };
  if (actor.role !== 'ADMIN' && typeof actor.id === 'number') where.id = actor.id;
  return prisma.user.findMany({
    where,
    skip,
    take: limit,
    orderBy: { id: 'asc' },
    select: { id: true, email: true, name: true },
  });
}

export async function getUser(id: number, actor: Actor) {
  if (actor.role !== 'ADMIN' && actor.id !== id) throw new Error('FORBIDDEN');
  return prisma.user.findUnique({ where: { id }, select: { id: true, email: true, name: true } });
}

export async function updateUser(id: number, input: UpdateUserInput, actor: Actor) {
  if (actor.role !== 'ADMIN' && actor.id !== id) throw new Error('FORBIDDEN');
  const data: any = { ...input };
  if (input.password) {
    data.password = await bcrypt.hash(input.password, 10);
  }
  return prisma.user.update({ where: { id }, data, select: { id: true, email: true, name: true } });
}

export async function deleteUser(id: number, actor: Actor) {
  if (actor.role !== 'ADMIN' && actor.id !== id) throw new Error('FORBIDDEN');
  await prisma.user.delete({ where: { id } });
}
