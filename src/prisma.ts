import { PrismaClient } from '@prisma/client';

// Lightweight in-memory substitute used during tests to avoid requiring Postgres
class InMemoryPrisma {
  private _users: any[] = [];
  private _taxProfiles: any[] = [];
  private _invoices: any[] = [];
  private _ids = { user: 1, taxProfile: 1, invoice: 1 };

  private applySelect(obj: any, select?: Record<string, boolean>) {
    if (!select) return { ...obj };
    const out: any = {};
    for (const key of Object.keys(select)) {
      if ((select as any)[key]) out[key] = obj[key];
    }
    return out;
  }

  private sortAndPaginate(items: any[], skip?: number, take?: number) {
    const s = Math.max(0, skip || 0);
    const t = typeof take === 'number' ? take : items.length;
    return items.slice(s, s + t);
  }

  private orderByIdAsc(items: any[]) {
    return items.slice().sort((a, b) => a.id - b.id);
  }

  user = {
    create: async ({ data }: any) => {
      const obj = { id: this._ids.user++, ...data };
      this._users.push(obj);
      return { ...obj };
    },
    count: async (_args?: any) => {
      return this._users.length;
    },
    findMany: async ({ where, skip, take, orderBy, select }: any = {}) => {
      let items = this._users.slice();
      if (where) {
        if (where.id !== undefined) items = items.filter(u => u.id === where.id);
        if (where.email) items = items.filter(u => u.email === where.email);
        if (where.name && where.name.contains) items = items.filter(u => String(u.name || '').includes(where.name.contains));
      }
      items = this.orderByIdAsc(items);
      items = this.sortAndPaginate(items, skip, take);
      return items.map(u => this.applySelect(u, select));
    },
    findUnique: async ({ where, select }: any) => {
      let item: any | undefined;
      if (where.id !== undefined) item = this._users.find(u => u.id === where.id);
      else if (where.email !== undefined) item = this._users.find(u => u.email === where.email);
      return item ? this.applySelect(item, select) : null;
    },
    update: async ({ where, data, select }: any) => {
      const idx = this._users.findIndex(u => u.id === where.id);
      if (idx === -1) throw new Error('Not found');
      this._users[idx] = { ...this._users[idx], ...data };
      return this.applySelect(this._users[idx], select);
    },
    delete: async ({ where }: any) => {
      const idx = this._users.findIndex(u => u.id === where.id);
      if (idx === -1) throw new Error('Not found');
      const [deleted] = this._users.splice(idx, 1);
      return deleted;
    },
    deleteMany: async () => {
      this._users = [];
      this._ids.user = 1;
      return { count: 0 };
    },
  };

  taxProfile = {
    create: async ({ data }: any) => {
      const obj = { id: this._ids.taxProfile++, ...data };
      this._taxProfiles.push(obj);
      return { ...obj };
    },
    findMany: async ({ where, skip, take, orderBy }: any = {}) => {
      let items = this._taxProfiles.slice();
      if (where && where.userId !== undefined) items = items.filter(p => p.userId === where.userId);
      items = this.orderByIdAsc(items);
      items = this.sortAndPaginate(items, skip, take);
      return items;
    },
    findUnique: async ({ where }: any) => {
      return this._taxProfiles.find(p => p.id === where.id) || null;
    },
    update: async ({ where, data }: any) => {
      const idx = this._taxProfiles.findIndex(p => p.id === where.id);
      if (idx === -1) throw new Error('Not found');
      this._taxProfiles[idx] = { ...this._taxProfiles[idx], ...data };
      return this._taxProfiles[idx];
    },
    delete: async ({ where }: any) => {
      const idx = this._taxProfiles.findIndex(p => p.id === where.id);
      if (idx === -1) throw new Error('Not found');
      const [deleted] = this._taxProfiles.splice(idx, 1);
      return deleted;
    },
    deleteMany: async () => {
      this._taxProfiles = [];
      this._ids.taxProfile = 1;
      return { count: 0 };
    },
  };

  invoice = {
    create: async ({ data }: any) => {
      const obj = { id: this._ids.invoice++, issuedAt: data.issuedAt ?? new Date(), ...data };
      this._invoices.push(obj);
      return { ...obj };
    },
    findMany: async ({ where, skip, take, orderBy }: any = {}) => {
      let items = this._invoices.slice();
      if (where) {
        if (where.taxProfileId !== undefined) items = items.filter(i => i.taxProfileId === where.taxProfileId);
        if (where.amount) {
          if (where.amount.gte !== undefined) items = items.filter(i => i.amount >= where.amount.gte);
          if (where.amount.lte !== undefined) items = items.filter(i => i.amount <= where.amount.lte);
        }
        if (where.taxProfile && where.taxProfile.userId !== undefined) {
          const allowedTpIds = new Set(this._taxProfiles.filter(tp => tp.userId === where.taxProfile.userId).map(tp => tp.id));
          items = items.filter(i => allowedTpIds.has(i.taxProfileId));
        }
      }
      items = this.orderByIdAsc(items);
      items = this.sortAndPaginate(items, skip, take);
      return items;
    },
    findUnique: async ({ where }: any) => {
      return this._invoices.find(i => i.id === where.id) || null;
    },
    update: async ({ where, data }: any) => {
      const idx = this._invoices.findIndex(i => i.id === where.id);
      if (idx === -1) throw new Error('Not found');
      this._invoices[idx] = { ...this._invoices[idx], ...data };
      return this._invoices[idx];
    },
    delete: async ({ where }: any) => {
      const idx = this._invoices.findIndex(i => i.id === where.id);
      if (idx === -1) throw new Error('Not found');
      const [deleted] = this._invoices.splice(idx, 1);
      return deleted;
    },
    deleteMany: async () => {
      this._invoices = [];
      this._ids.invoice = 1;
      return { count: 0 };
    },
  };
}

export const prisma: any = process.env.NODE_ENV === 'test' && process.env.USE_REAL_DB !== 'true'
  ? new InMemoryPrisma()
  : new PrismaClient();
