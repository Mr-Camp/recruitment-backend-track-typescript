import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import { users as userFixtures } from './fixtures/users';

describe('Permissions (RBAC)', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('USER cannot read another user details', async () => {
    const base = Date.now();
    const adminData = { ...userFixtures[0], email: `admin0_${base}@example.com` };
    const u1Data = { ...userFixtures[0], email: `u1_${base}@example.com` };
    const u2Data = { ...userFixtures[1], email: `u2_${base}@example.com` };

    await request(app).post('/users').send(adminData); // first becomes ADMIN
    const u1Res = await request(app).post('/users').send(u1Data);
    const u2Res = await request(app).post('/users').send(u2Data);
    expect(u1Res.status).toBe(201);
    expect(u2Res.status).toBe(201);

    const loginRes = await request(app).post('/auth/login').send({ email: u1Data.email, password: u1Data.password });
    const token = loginRes.body.token;

    const res = await request(app).get(`/users/${u2Res.body.id}`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('USER cannot create invoice for someone else tax profile', async () => {
    const base = Date.now();
    const adminData = { ...userFixtures[0], email: `admin1_${base}@example.com` };
    const u1Data = { ...userFixtures[0], email: `ua_${base}@example.com` };
    const u2Data = { ...userFixtures[1], email: `ub_${base}@example.com` };
    await request(app).post('/users').send(adminData);
    const u1 = await request(app).post('/users').send(u1Data);
    const u2 = await request(app).post('/users').send(u2Data);
    expect(u1.status).toBe(201);
    expect(u2.status).toBe(201);

    const u2Login = await request(app).post('/auth/login').send({ email: u2Data.email, password: u2Data.password });
    const u2Token = u2Login.body.token;
    const tpRes = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${u2Token}`)
      .send({ userId: u2.body.id });
    expect(tpRes.status).toBe(201);

    const u1Login = await request(app).post('/auth/login').send({ email: u1Data.email, password: u1Data.password });
    const u1Token = u1Login.body.token;
    const invRes = await request(app)
      .post('/invoices')
      .set('Authorization', `Bearer ${u1Token}`)
      .send({ taxProfileId: tpRes.body.id, amount: 100 });
    expect(invRes.status).toBe(403);
  });

  it('USER cannot assign tax profile to another user (is forced to self)', async () => {
    const base = Date.now();
    const adminData = { ...userFixtures[0], email: `admin2_${base}@example.com` };
    const u1Data = { ...userFixtures[0], email: `ux_${base}@example.com` };
    const u2Data = { ...userFixtures[1], email: `uy_${base}@example.com` };
    await request(app).post('/users').send(adminData);
    const u1 = await request(app).post('/users').send(u1Data);
    const u2 = await request(app).post('/users').send(u2Data);
    const login = await request(app).post('/auth/login').send({ email: u1Data.email, password: u1Data.password });
    const token = login.body.token;
    const res = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: u2.body.id });
    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(u1.body.id);
  });

  it('ADMIN can list all users', async () => {
    const base = Date.now();
    const adminData = { ...userFixtures[0], email: `admin_${base}@example.com` };
    const userData = { ...userFixtures[1], email: `user_${base}@example.com` };
    const admin = await request(app).post('/users').send(adminData);
    const user = await request(app).post('/users').send(userData);
    expect(admin.status).toBe(201);
    expect(user.status).toBe(201);
    // Promote the first user to ADMIN explicitly for the test
    const createdAdmin = await prisma.user.findUnique({ where: { email: adminData.email } });
    await (prisma as any).user.update({ where: { id: createdAdmin!.id }, data: { role: 'ADMIN' } });
    const login = await request(app).post('/auth/login').send({ email: adminData.email, password: adminData.password });
    const token = login.body.token;
    const list = await request(app).get('/users').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body.length).toBeGreaterThanOrEqual(2);
  });
});
