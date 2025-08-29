import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import { users } from './fixtures/users';
import { invoices as invoiceFixtures } from './fixtures/invoices';

describe('Invoices API', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
  });

  it('creates and lists invoices with pagination and filtering', async () => {
    const base = Date.now();
    const userData = { ...users[1], email: `invuser${base}@example.com` };
    const userRes = await request(app).post('/users').send(userData);
    expect(userRes.status).toBe(201);
    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const taxRes = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: userRes.body.id });
    const taxProfileId = taxRes.body.id;

    const invoices = invoiceFixtures(taxProfileId);
    for (const inv of invoices) {
      const createRes = await request(app)
        .post('/invoices')
        .set('Authorization', `Bearer ${token}`)
        .send(inv);
      expect(createRes.status).toBe(201);
    }

    const listRes = await request(app)
      .get(`/invoices?taxProfileId=${taxProfileId}&minAmount=150`)
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(2);

    const pageRes = await request(app)
      .get(`/invoices?taxProfileId=${taxProfileId}&limit=1&page=3`)
      .set('Authorization', `Bearer ${token}`);
    expect(pageRes.status).toBe(200);
    expect(pageRes.body).toHaveLength(1);
    expect(pageRes.body[0].amount).toBe(300);
  });

  it('lists invoices with maxAmount filter only', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `invmax${base}@example.com` };
    const userRes = await request(app).post('/users').send(userData);
    expect(userRes.status).toBe(201);
    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const taxRes = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: userRes.body.id });
    const taxProfileId = taxRes.body.id;

    await request(app).post('/invoices').set('Authorization', `Bearer ${token}`).send({ taxProfileId, amount: 50 });
    await request(app).post('/invoices').set('Authorization', `Bearer ${token}`).send({ taxProfileId, amount: 500 });

    const listRes = await request(app)
      .get(`/invoices?taxProfileId=${taxProfileId}&maxAmount=100`)
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0].amount).toBe(50);
  });

  it('gets, updates, and deletes an invoice', async () => {
    const base = Date.now();
    const userData = { ...users[0], email: `invupd${base}@example.com` };
    const userRes = await request(app).post('/users').send(userData);
    expect(userRes.status).toBe(201);
    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    const token = loginRes.body.token;

    const taxRes = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: userRes.body.id });
    const taxProfileId = taxRes.body.id;

    const createRes = await request(app)
      .post('/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ taxProfileId, amount: 111 });
    expect(createRes.status).toBe(201);
    const invoiceId = createRes.body.id;

    const getRes = await request(app)
      .get(`/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.amount).toBe(111);

    const putRes = await request(app)
      .put(`/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 555 });
    expect(putRes.status).toBe(200);
    expect(putRes.body.amount).toBe(555);

    const delRes = await request(app)
      .delete(`/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(204);

    const getAfter = await request(app)
      .get(`/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(getAfter.status).toBe(404);
  });
});
