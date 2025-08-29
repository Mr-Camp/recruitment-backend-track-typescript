import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import { users } from './fixtures/users';

describe('Users API', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('requires auth to access user data', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `user${base}@example.com` };
    const createRes = await request(app).post('/users').send(userData);
    expect(createRes.status).toBe(201);
    const user = createRes.body;

    const noAuthRes = await request(app).get(`/users/${user.id}`);
    expect(noAuthRes.status).toBe(401);

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const getRes = await request(app)
      .get(`/users/${user.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.email).toBe(userData.email);
  });

  it('supports pagination and filtering', async () => {
    const password = users[0].password;
    const base = Date.now();
    const emails: string[] = [];
    for (let i = 0; i < 5; i++) {
      const email = `pageuser${base}${i}@example.com`;
      emails.push(email);
      const createRes = await request(app)
        .post('/users')
        .send({ email, name: `PageUser${i}`, password });
      expect(createRes.status).toBe(201);
    }

    // Promote one user to ADMIN for listing all
    const adminRecord = await prisma.user.findUnique({ where: { email: emails[0] } });
    await (prisma as any).user.update({ where: { id: adminRecord!.id }, data: { role: 'ADMIN' } });

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: emails[0], password });
    const token = loginRes.body.token;

    const pageRes = await request(app)
      .get(`/users?name=PageUser&limit=2&page=2`)
      .set('Authorization', `Bearer ${token}`);
    expect(pageRes.status).toBe(200);
    expect(pageRes.body).toHaveLength(2);
    expect(pageRes.body[0].email).toBe(emails[2]);

    const filterRes = await request(app)
      .get(`/users?email=${emails[3]}`)
      .set('Authorization', `Bearer ${token}`);
    expect(filterRes.status).toBe(200);
    expect(filterRes.body).toHaveLength(1);
    expect(filterRes.body[0].email).toBe(emails[3]);
  });

  it('updates and deletes the current user', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `upduser${base}@example.com`, name: 'Alpha' };
    const createRes = await request(app).post('/users').send(userData);
    expect(createRes.status).toBe(201);
    const user = createRes.body;

    const loginRes = await request(app)
      .post('/auth/login')
      .send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const putRes = await request(app)
      .put(`/users/${user.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Beta' });
    expect(putRes.status).toBe(200);
    expect(putRes.body.name).toBe('Beta');

    const delRes = await request(app)
      .delete(`/users/${user.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    const getAfter = await request(app)
      .get(`/users/${user.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getAfter.status).toBe(404);
  });
});
