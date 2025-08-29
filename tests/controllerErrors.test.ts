import request from 'supertest';
import app from '../src/server';
import { prisma } from '../src/prisma';
import * as invoiceService from '../src/services/invoiceService';
import * as taxService from '../src/services/taxProfileService';
import * as userService from '../src/services/userService';
import { users } from './fixtures/users';

describe('Controller error paths', () => {
  beforeEach(async () => {
    await prisma.invoice.deleteMany();
    await prisma.taxProfile.deleteMany();
    await prisma.user.deleteMany();
    jest.restoreAllMocks();
  });

  async function createAndLogin(emailSuffix = 'x') {
    const base = Date.now();
    const userData = { ...users[0], email: `ctrl${emailSuffix}${base}@example.com` };
    const createRes = await request(app).post('/users').send(userData);
    const loginRes = await request(app).post('/auth/login').send({ email: userData.email, password: userData.password });
    return { token: loginRes.body.token, userId: createRes.body.id };
  }

  it('createInvoice returns 400 on unexpected error', async () => {
    const { token } = await createAndLogin('inv');
    jest.spyOn(invoiceService, 'createInvoice').mockRejectedValueOnce(new Error('oops'));
    const res = await request(app)
      .post('/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({ taxProfileId: 1, amount: 10 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Could not create invoice' });
  });

  it('updateInvoice returns 404 on unexpected error', async () => {
    const { token } = await createAndLogin('invupd');
    jest.spyOn(invoiceService, 'updateInvoice').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .put('/invoices/123')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 22 });
    expect(res.status).toBe(404);
  });

  it('updateInvoice returns 403 when updating someone else invoice', async () => {
    const base = Date.now();
    const aData = { ...users[0], email: `Aup${base}@example.com` };
    const bData = { ...users[1], email: `Bup${base}@example.com` };
    const a = await request(app).post('/users').send(aData);
    const b = await request(app).post('/users').send(bData);
    const bLogin = await request(app).post('/auth/login').send({ email: bData.email, password: bData.password });
    const bToken = bLogin.body.token;
    const tp = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ userId: b.body.id });
    const inv = await request(app)
      .post('/invoices')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ taxProfileId: tp.body.id, amount: 10 });

    const aLogin = await request(app).post('/auth/login').send({ email: aData.email, password: aData.password });
    const aToken = aLogin.body.token;
    const res = await request(app)
      .put(`/invoices/${inv.body.id}`)
      .set('Authorization', `Bearer ${aToken}`)
      .send({ amount: 99 });
    expect(res.status).toBe(403);
  });

  it('getInvoice returns 403 when reading someone else invoice', async () => {
    const base = Date.now();
    const aData = { ...users[0], email: `Aget${base}@example.com` };
    const bData = { ...users[1], email: `Bget${base}@example.com` };
    await request(app).post('/users').send(aData);
    const b = await request(app).post('/users').send(bData);
    const bLogin = await request(app).post('/auth/login').send({ email: bData.email, password: bData.password });
    const bToken = bLogin.body.token;
    const tp = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ userId: b.body.id });
    const inv = await request(app)
      .post('/invoices')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ taxProfileId: tp.body.id, amount: 10 });

    const aLogin = await request(app).post('/auth/login').send({ email: aData.email, password: aData.password });
    const aToken = aLogin.body.token;
    const res = await request(app)
      .get(`/invoices/${inv.body.id}`)
      .set('Authorization', `Bearer ${aToken}`);
    expect(res.status).toBe(403);
  });

  it('deleteInvoice returns 404 on unexpected error', async () => {
    const { token } = await createAndLogin('invdel');
    jest.spyOn(invoiceService, 'deleteInvoice').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .delete('/invoices/123')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('updateInvoice returns 404 when invoice does not exist', async () => {
    const { token } = await createAndLogin('invupd404');
    const res = await request(app)
      .put('/invoices/999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ amount: 10 });
    expect(res.status).toBe(404);
  });

  it('deleteInvoice returns 404 when invoice does not exist', async () => {
    const { token } = await createAndLogin('invdel404');
    const res = await request(app)
      .delete('/invoices/999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('deleteInvoice returns 403 when deleting someone else invoice', async () => {
    const base = Date.now();
    const aData = { ...users[0], email: `Adelinv${base}@example.com` };
    const bData = { ...users[1], email: `Bdelinv${base}@example.com` };
    await request(app).post('/users').send(aData);
    const b = await request(app).post('/users').send(bData);
    const bLogin = await request(app).post('/auth/login').send({ email: bData.email, password: bData.password });
    const bToken = bLogin.body.token;
    const tp = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ userId: b.body.id });
    const inv = await request(app)
      .post('/invoices')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ taxProfileId: tp.body.id, amount: 1 });

    const aLogin = await request(app).post('/auth/login').send({ email: aData.email, password: aData.password });
    const aToken = aLogin.body.token;
    const res = await request(app)
      .delete(`/invoices/${inv.body.id}`)
      .set('Authorization', `Bearer ${aToken}`);
    expect(res.status).toBe(403);
  });

  it('createTaxProfile returns 400 on unexpected error', async () => {
    const { token } = await createAndLogin('tax');
    jest.spyOn(taxService, 'createTaxProfile').mockRejectedValueOnce(new Error('oops'));
    const res = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: 999 });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Could not create tax profile' });
  });

  it('updateTaxProfile returns 404 on unexpected error', async () => {
    const { token } = await createAndLogin('taxupd');
    jest.spyOn(taxService, 'updateTaxProfile').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .put('/tax-profiles/999')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: 1 });
    expect(res.status).toBe(404);
  });

  it('deleteTaxProfile returns 404 on unexpected error', async () => {
    const { token } = await createAndLogin('taxdel');
    jest.spyOn(taxService, 'deleteTaxProfile').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .delete('/tax-profiles/999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('deleteTaxProfile returns 404 when profile does not exist', async () => {
    const { token } = await createAndLogin('tpdel404');
    const res = await request(app)
      .delete('/tax-profiles/999999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });

  it('deleteTaxProfile returns 403 when deleting someone else profile', async () => {
    const base = Date.now();
    const aData = { ...users[0], email: `Adeltp${base}@example.com` };
    const bData = { ...users[1], email: `Bdeltp${base}@example.com` };
    await request(app).post('/users').send(aData);
    const b = await request(app).post('/users').send(bData);
    const bLogin = await request(app).post('/auth/login').send({ email: bData.email, password: bData.password });
    const bToken = bLogin.body.token;
    const tp = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ userId: b.body.id });

    const aLogin = await request(app).post('/auth/login').send({ email: aData.email, password: aData.password });
    const aToken = aLogin.body.token;
    const res = await request(app)
      .delete(`/tax-profiles/${tp.body.id}`)
      .set('Authorization', `Bearer ${aToken}`);
    expect(res.status).toBe(403);
  });

  it('updateTaxProfile returns 404 when profile does not exist', async () => {
    const { token } = await createAndLogin('tpupd404');
    const res = await request(app)
      .put('/tax-profiles/999999')
      .set('Authorization', `Bearer ${token}`)
      .send({ userId: 1 });
    expect(res.status).toBe(404);
  });

  it('getTaxProfile returns 403 when reading someone else profile', async () => {
    const base = Date.now();
    const aData = { ...users[0], email: `Agettp${base}@example.com` };
    const bData = { ...users[1], email: `Bgettp${base}@example.com` };
    const a = await request(app).post('/users').send(aData);
    const b = await request(app).post('/users').send(bData);
    const bLogin = await request(app).post('/auth/login').send({ email: bData.email, password: bData.password });
    const bToken = bLogin.body.token;
    const tp = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ userId: b.body.id });
    const aLogin = await request(app).post('/auth/login').send({ email: aData.email, password: aData.password });
    const aToken = aLogin.body.token;
    const res = await request(app)
      .get(`/tax-profiles/${tp.body.id}`)
      .set('Authorization', `Bearer ${aToken}`);
    expect(res.status).toBe(403);
  });

  it('getInvoice returns 500 on unexpected error', async () => {
    const { token } = await createAndLogin('ginv');
    jest.spyOn(invoiceService, 'getInvoice').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .get('/invoices/999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(500);
  });

  it('getTaxProfile returns 500 on unexpected error', async () => {
    const { token } = await createAndLogin('gtp');
    jest.spyOn(taxService, 'getTaxProfile').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .get('/tax-profiles/999')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(500);
  });

  it('updateTaxProfile returns 403 on forbidden error', async () => {
    // Two users, profile belongs to B, A tries update -> FORBIDDEN
    const base = Date.now();
    const aData = { ...users[0], email: `A${base}@example.com` };
    const bData = { ...users[1], email: `B${base}@example.com` };
    const a = await request(app).post('/users').send(aData);
    const b = await request(app).post('/users').send(bData);
    const bLogin = await request(app).post('/auth/login').send({ email: bData.email, password: bData.password });
    const bToken = bLogin.body.token;
    const tp = await request(app)
      .post('/tax-profiles')
      .set('Authorization', `Bearer ${bToken}`)
      .send({ userId: b.body.id });

    const aLogin = await request(app).post('/auth/login').send({ email: aData.email, password: aData.password });
    const aToken = aLogin.body.token;
    const res = await request(app)
      .put(`/tax-profiles/${tp.body.id}`)
      .set('Authorization', `Bearer ${aToken}`)
      .send({ userId: a.body.id });
    expect(res.status).toBe(403);
  });

  it('userController.createUser returns 400 on service error', async () => {
    jest.spyOn(userService, 'createUser').mockRejectedValueOnce(new Error('db'));
    const base = Date.now();
    const res = await request(app).post('/users').send({ email: `err${base}@example.com`, password: 'x', name: 'x' });
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: 'Could not create user' });
  });

  it('userController.updateUser returns 403 when updating another user', async () => {
    const base = Date.now();
    const u1 = { ...users[0], email: `one${base}@example.com` };
    const u2 = { ...users[1], email: `two${base}@example.com` };
    const r1 = await request(app).post('/users').send(u1);
    const r2 = await request(app).post('/users').send(u2);
    const login = await request(app).post('/auth/login').send({ email: u1.email, password: u1.password });
    const token = login.body.token;
    const res = await request(app)
      .put(`/users/${r2.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'nope' });
    expect(res.status).toBe(403);
  });

  it('userController.deleteUser returns 403 when deleting another user', async () => {
    const base = Date.now();
    const u1 = { ...users[0], email: `del1${base}@example.com` };
    const u2 = { ...users[1], email: `del2${base}@example.com` };
    const r1 = await request(app).post('/users').send(u1);
    const r2 = await request(app).post('/users').send(u2);
    const login = await request(app).post('/auth/login').send({ email: u1.email, password: u1.password });
    const token = login.body.token;
    const res = await request(app)
      .delete(`/users/${r2.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  it('userController.updateUser returns 404 on unexpected error', async () => {
    const { token, userId } = await createAndLogin('userupd');
    jest.spyOn(userService, 'updateUser').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .put(`/users/${userId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'x' });
    expect(res.status).toBe(404);
  });

  it('userController.deleteUser returns 404 on unexpected error', async () => {
    const { token, userId } = await createAndLogin('userdel');
    jest.spyOn(userService, 'deleteUser').mockRejectedValueOnce(new Error('db'));
    const res = await request(app)
      .delete(`/users/${userId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(404);
  });
});
