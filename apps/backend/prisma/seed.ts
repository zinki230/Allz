import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required to seed reference access roles');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

const roleDefinitions = [
  { code: 'ADMIN', name: 'Administrator', description: 'Full backoffice access' },
  {
    code: 'PRODUCT_MANAGER',
    name: 'Product manager',
    description: 'Manage categories and products',
  },
  { code: 'ORDER_MANAGER', name: 'Order manager', description: 'Review and confirm orders' },
] as const;

const permissionCodes = [
  'catalog:read',
  'catalog:write',
  'orders:read',
  'orders:confirm',
  'users:manage',
] as const;

async function main() {
  const roles = await Promise.all(
    roleDefinitions.map((role) =>
      prisma.role.upsert({
        where: { code: role.code },
        update: { name: role.name, description: role.description },
        create: { ...role, isSystem: true },
      }),
    ),
  );
  const permissions = await Promise.all(
    permissionCodes.map((code) =>
      prisma.permission.upsert({
        where: { code },
        update: {},
        create: { code },
      }),
    ),
  );
  const admin = roles.find(({ code }) => code === 'ADMIN')!;
  await prisma.rolePermission.createMany({
    data: permissions.map(({ id }) => ({ roleId: admin.id, permissionId: id })),
    skipDuplicates: true,
  });
  const initialAdminEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  if (initialAdminEmail) {
    const user = await prisma.user.findUnique({
      where: { email: initialAdminEmail },
      select: { id: true },
    });
    if (!user)
      throw new Error(`INITIAL_ADMIN_EMAIL does not match a registered user: ${initialAdminEmail}`);
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: admin.id } },
      update: {},
      create: { userId: user.id, roleId: admin.id },
    });
  }
  const productManager = roles.find(({ code }) => code === 'PRODUCT_MANAGER')!;
  for (const permission of permissions.filter(
    ({ code }) => code === 'catalog:read' || code === 'catalog:write',
  )) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: productManager.id, permissionId: permission.id } },
      update: {},
      create: { roleId: productManager.id, permissionId: permission.id },
    });
  }
  const orderManager = roles.find(({ code }) => code === 'ORDER_MANAGER')!;
  for (const permission of permissions.filter(
    ({ code }) => code === 'orders:read' || code === 'orders:confirm',
  )) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: orderManager.id, permissionId: permission.id } },
      update: {},
      create: { roleId: orderManager.id, permissionId: permission.id },
    });
  }
}

main().finally(() => prisma.$disconnect());
