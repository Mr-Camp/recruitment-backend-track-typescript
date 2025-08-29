import { listTaxProfiles } from '../src/controllers/taxProfileController';
import { prisma } from '../src/prisma';

describe('taxProfileController.listTaxProfiles', () => {
  it('builds filter and pagination correctly', async () => {
    const spy = jest.spyOn(prisma.taxProfile, 'findMany').mockResolvedValue([] as any);
    const req: any = { query: { page: '3', limit: '2', userId: '7' } };
    const res: any = { json: jest.fn() };

    await listTaxProfiles(req, res);

    expect(spy).toHaveBeenCalledWith({
      where: { userId: 7 },
      skip: 4,
      take: 2,
      orderBy: { id: 'asc' }
    });
    expect(res.json).toHaveBeenCalledWith([]);
    spy.mockRestore();
  });
});