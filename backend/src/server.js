import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { prisma } from './prisma.js';
import { router } from './routes.js';
import { hashPassword } from './utils.js';

const app = express();

const corsOrigin = process.env.CORS_ORIGIN || '*';
app.use(cors({ origin: corsOrigin, credentials: true }));
app.use(helmet());
app.use(express.json());
app.use(morgan('dev'));

app.use(rateLimit({ windowMs: 60 * 1000, max: 100 }));

app.get('/health', (_, res) => res.json({ ok: true }));

app.use('/api', router);

// Seed admin on startup if not present
async function ensureAdmin() {
  const email = process.env.ADMIN_EMAIL;
  if (!email) return;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    const passwordHash = await hashPassword(process.env.ADMIN_PASSWORD || 'Passw0rd!');
    await prisma.user.create({
      data: {
        name: process.env.ADMIN_NAME || 'Admin',
        email,
        passwordHash,
        role: 'ADMIN'
      }
    });
    console.log('Seeded admin:', email);
  }
}

const port = process.env.PORT || 8080;
app.listen(port, async () => {
  await ensureAdmin();
  console.log(`API listening on :${port}`);
});
