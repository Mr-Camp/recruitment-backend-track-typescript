import { listUsers } from '../src/controllers/userController';
import { prisma } from '../src/prisma';

describe('userController.listUsers', () => {
  it('builds filters and pagination correctly', async () => {
    const spy = jest.spyOn(prisma.user, 'findMany').mockResolvedValue([] as any);
    const req: any = {
      query: { page: '2', limit: '3', email: 'alice@example.com', name: 'Ali' }
    };
    const res: any = { json: jest.fn() };

    await listUsers(req, res);

    expect(spy).toHaveBeenCalledWith({
      where: { email: 'alice@example.com', name: { contains: 'Ali' } },
      skip: 3,
      take: 3,
      orderBy: { id: 'asc' },
      select: { id: true, email: true, name: true }
    });
    expect(res.json).toHaveBeenCalledWith([]);
    spy.mockRestore();
  });
});