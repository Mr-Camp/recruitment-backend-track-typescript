import { login } from '../src/controllers/authController';
import { prisma } from '../src/prisma';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

describe('authController.login', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns 401 when user is not found', async () => {
    jest.spyOn(prisma.user, 'findUnique').mockResolvedValue(null as any);
    const req: any = { body: { email: 'a@example.com', password: 'pwd' } };
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();
    const res: any = { status, json };

    await login(req, res);

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ error: 'Invalid credentials' });
  });

  it('returns 401 when password does not match', async () => {
    jest
      .spyOn(prisma.user, 'findUnique')
      .mockResolvedValue({ id: 1, email: 'a@example.com', password: 'hash' } as any);
    jest.spyOn(bcrypt as any, 'compare').mockResolvedValue(false);
    const req: any = { body: { email: 'a@example.com', password: 'wrong' } };
    const status = jest.fn().mockReturnThis();
    const json = jest.fn();
    const res: any = { status, json };

    await login(req, res);

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith({ error: 'Invalid credentials' });
  });

  it('returns token when credentials are valid', async () => {
    jest
      .spyOn(prisma.user, 'findUnique')
      .mockResolvedValue({ id: 1, email: 'a@example.com', password: 'hash' } as any);
    jest.spyOn(bcrypt as any, 'compare').mockResolvedValue(true);
    jest.spyOn(jwt as any, 'sign').mockReturnValue('token123');
    const req: any = { body: { email: 'a@example.com', password: 'pwd' } };
    const json = jest.fn();
    const res: any = { json };

    await login(req, res);

    expect(json).toHaveBeenCalledWith({ token: 'token123' });
  });
});