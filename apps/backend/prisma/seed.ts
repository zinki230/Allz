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
  {
    code: 'INVENTORY_MANAGER',
    name: 'Inventory manager',
    description: 'Manage warehouses and stock',
  },
  {
    code: 'DELIVERY_MANAGER',
    name: 'Delivery manager',
    description: 'Manage delivery zones and deliveries',
  },
  { code: 'COURIER', name: 'Courier', description: 'Update assigned deliveries' },
  {
    code: 'AFFILIATE_MANAGER',
    name: 'Affiliate manager',
    description: 'Manage affiliates and commissions',
  },
  { code: 'REPORTS_MANAGER', name: 'Reports manager', description: 'Read operational reports' },
  { code: 'SUPPORT', name: 'Customer support', description: 'Manage notification requests' },
] as const;

const permissionCodes = [
  'catalog:read',
  'catalog:write',
  'orders:read',
  'orders:confirm',
  'users:manage',
  'inventory:read',
  'inventory:write',
  'delivery:read',
  'delivery:write',
  'delivery:update',
  'affiliates:read',
  'affiliates:write',
  'reports:read',
  'notifications:read',
  'notifications:write',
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
  const roleGrants: Record<string, string[]> = {
    PRODUCT_MANAGER: ['catalog:read', 'catalog:write'],
    ORDER_MANAGER: ['orders:read', 'orders:confirm'],
    INVENTORY_MANAGER: ['inventory:read', 'inventory:write'],
    DELIVERY_MANAGER: ['delivery:read', 'delivery:write', 'delivery:update'],
    COURIER: ['delivery:read', 'delivery:update'],
    AFFILIATE_MANAGER: ['affiliates:read', 'affiliates:write'],
    REPORTS_MANAGER: ['reports:read'],
    SUPPORT: ['notifications:read', 'notifications:write'],
  };
  for (const [roleCode, grants] of Object.entries(roleGrants)) {
    const role = roles.find(({ code }) => code === roleCode)!;
    for (const permission of permissions.filter(({ code }) => grants.includes(code))) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }
}

main().finally(() => prisma.$disconnect());
