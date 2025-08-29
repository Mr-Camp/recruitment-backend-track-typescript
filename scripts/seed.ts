import { prisma } from '../src/prisma';
import bcrypt from 'bcrypt';

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const adminPass = process.env.SEED_ADMIN_PASSWORD || 'Admin123!';
  const userEmail = process.env.SEED_USER_EMAIL || 'user@example.com';
  const userPass = process.env.SEED_USER_PASSWORD || 'User123!';

  const adminHash = await bcrypt.hash(adminPass, 10);
  const userHash = await bcrypt.hash(userPass, 10);

  const admin = await (prisma as any).user.create({
    data: { email: adminEmail, password: adminHash, name: 'Admin', role: 'ADMIN' },
  }).catch(async () => {
    return (prisma as any).user.findUnique({ where: { email: adminEmail } });
  });

  const user = await (prisma as any).user.create({
    data: { email: userEmail, password: userHash, name: 'User', role: 'USER' },
  }).catch(async () => {
    return (prisma as any).user.findUnique({ where: { email: userEmail } });
  });

  const tp = await (prisma as any).taxProfile.create({
    data: { userId: user.id },
  });

  await (prisma as any).invoice.create({ data: { taxProfileId: tp.id, amount: 100 } });
  await (prisma as any).invoice.create({ data: { taxProfileId: tp.id, amount: 250 } });

  console.log('Seeded:', { admin: admin.email, user: user.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    if ((prisma as any).$disconnect) await (prisma as any).$disconnect();
  });

