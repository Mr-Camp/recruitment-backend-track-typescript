import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import { users } from './fixtures/users';
import { taxProfiles } from './fixtures/taxProfiles';

describe('Tax Profiles API', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('creates and lists tax profiles with pagination and filtering', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `taxuser${base}@example.com` };
    const userRes = await request(app).post('/users').send(userData);
    expect(userRes.status).toBe(201);

    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const profiles = taxProfiles(userRes.body.id);
    for (const profile of profiles) {
      const createRes = await request(app)
        .post('/tax-profiles')
        .set('Authorization', `Bearer ${token}`)
        .send(profile);
      expect(createRes.status).toBe(201);
    }

    const listRes = await request(app)
      .get(`/tax-profiles?userId=${userRes.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(profiles.length);

    const pageRes = await request(app)
      .get(`/tax-profiles?userId=${userRes.body.id}&limit=1&page=2`)
      .set('Authorization', `Bearer ${token}`);
    expect(pageRes.status).toBe(200);
    expect(pageRes.body).toHaveLength(1);
  });

  it('lists tax profiles filtered by userId param', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `txflt${base}@example.com` };
    const userRes = await request(app).post('/users').send(userData);
    expect(userRes.status).toBe(201);
    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;
    await request(app).post('/tax-profiles').set('Authorization', `Bearer ${token}`).send({ userId: userRes.body.id });
    const res = await request(app)
      .get(`/tax-profiles?userId=${userRes.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it('gets, updates, and deletes a tax profile', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `txupd${base}@example.com` };
    const userRes = await request(app).post('/users').send(userData);
    expect(userRes.status).toBe(201);
    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const createRes = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: 999 }); // will be forced to current user for non-admin
    expect(createRes.status).toBe(201);
    const tpId = createRes.body.id;
    expect(createRes.body.userId).toBe(userRes.body.id);

    const getRes = await request(app)
      .get(`/tax-profiles/${tpId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.id).toBe(tpId);

    const putRes = await request(app)
      .put(`/tax-profiles/${tpId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: 123 }); // should be ignored for non-admin
    expect(putRes.status).toBe(200);
    expect(putRes.body.userId).toBe(userRes.body.id);

    const delRes = await request(app)
      .delete(`/tax-profiles/${tpId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    const getAfter = await request(app)
      .get(`/tax-profiles/${tpId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getAfter.status).toBe(404);
  });
});
