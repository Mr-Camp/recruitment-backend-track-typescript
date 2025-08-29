import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import * as userService from '../src/services/userService';
import { users } from './fixtures/users';

describe('Global error handler', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
    jest.restoreAllMocks();
  });

  it('returns 500 when a controller throws an unexpected error', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `err${base}@example.com` };
    const createRes = await request(app).post('/users').send(userData);
    expect(createRes.status).toBe(201);

    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    jest.spyOn(userService, 'getUser').mockRejectedValueOnce(new Error('boom'));

    const res = await request(app).get(`/users/${createRes.body.id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Internal server error' });
  });
});

