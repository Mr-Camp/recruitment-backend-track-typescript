import { listInvoices } from '../src/controllers/invoiceController';
import { prisma } from '../src/prisma';

describe('invoiceController.listInvoices', () => {
  it('builds filters and pagination correctly', async () => {
    const spy = jest.spyOn(prisma.invoice, 'findMany').mockResolvedValue([] as any);
    const req: any = {
      query: { page: '2', limit: '5', taxProfileId: '1', minAmount: '10', maxAmount: '50' }
    };
    const res: any = { json: jest.fn() };

    await listInvoices(req, res);

    expect(spy).toHaveBeenCalledWith({
      where: { taxProfileId: 1, amount: { gte: 10, lte: 50 } },
      skip: 5,
      take: 5,
      orderBy: { id: 'asc' }
    });
    expect(res.json).toHaveBeenCalledWith([]);
    spy.mockRestore();
  });
});