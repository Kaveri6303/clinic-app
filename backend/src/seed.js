import 'dotenv/config';
import { prisma } from './prisma.js';
import { hashPassword } from './utils.js';

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@example.com';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    const passwordHash = await hashPassword(process.env.ADMIN_PASSWORD || 'Passw0rd!');
    await prisma.user.create({
      data: { name: process.env.ADMIN_NAME || 'Admin', email, passwordHash, role: 'ADMIN' }
    });
    console.log('Seeded admin:', email);
  } else {
    console.log('Admin already exists:', email);
  }
}
main().finally(() => process.exit());
