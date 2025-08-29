import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import { users } from './fixtures/users';

describe('Auth middleware', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('returns 401 on invalid JWT token', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `badtoken${base}@example.com` };
    const createRes = await request(app).post('/users').send(userData);
    expect(createRes.status).toBe(201);

    const res = await request(app)
      .get(`/users/${createRes.body.id}`)
      .set('Authorization', 'Bearer invalid.token.value');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: 'Unauthorized' });
  });
});

