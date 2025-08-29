import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import { auth } from './fixtures/auth';

describe('Auth API', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('allows login with valid credentials and rejects invalid credentials', async () => {
    const base = Date.now();
    const userData = { ...auth, email: `auth${base}@example.com` };
    const createRes = await request(app).post('/users').send(userData);
    expect(createRes.status).toBe(201);

    const badRes = await request(app)
      .post('/auth/login')
      .send({ email: userData.email, password: 'wrongpass' });
    expect(badRes.status).toBe(401);

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: userData.email, password: userData.password });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeDefined();
  });
});