import express from 'express';
import { prisma } from './prisma.js';
import { auth } from './auth.js';
import { hashPassword, comparePassword, signToken, buildSlots } from './utils.js';

export const router = express.Router();

// POST /api/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "name, email, password required" }});
    }
    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return res.status(409).json({ error: { code: "EMAIL_TAKEN", message: "Email already registered" }});
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({ data: { name, email, passwordHash, role: 'PATIENT' }});
    return res.status(201).json({ id: user.id, name: user.name, email: user.email });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Unexpected error" }});
  }
});

// POST /api/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "email, password required" }});
    }
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }});
    const ok = await comparePassword(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password" }});
    const token = signToken(user);
    return res.status(200).json({ token, role: user.role });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Unexpected error" }});
  }
});

// GET /api/slots?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get('/slots', async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) {
      return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "from & to required (YYYY-MM-DD)" }});
    }
    // Ensure slots exist in DB within range (idempotent upsert-ish via find/create)
    const desired = buildSlots(from, to);
    for (const s of desired) {
      const found = await prisma.slot.findFirst({
        where: { startAt: s.startAt, endAt: s.endAt }
      });
      if (!found) {
        await prisma.slot.create({ data: { startAt: s.startAt, endAt: s.endAt }});
      }
    }
    // Return only those not booked
    const all = await prisma.slot.findMany({
      where: {
        startAt: { gte: new Date(from + "T00:00:00Z") },
        endAt: { lte: new Date(to + "T23:59:59Z") },
      },
      orderBy: { startAt: 'asc' },
      include: { bookings: true }
    });
    const available = all.filter(s => s.bookings.length === 0).map(s => ({
      id: s.id, startAt: s.startAt, endAt: s.endAt
    }));
    return res.json(available);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Unexpected error" }});
  }
});

// POST /api/book { slotId } (patient)
router.post('/book', auth('PATIENT'), async (req, res) => {
  try {
    const { slotId } = req.body || {};
    if (!slotId) return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "slotId required" }});
    // Create booking with unique constraint on slotId to prevent double-booking
    try {
      const booking = await prisma.booking.create({
        data: {
          slot: { connect: { id: Number(slotId) } },
          user: { connect: { id: Number(req.user.id) } }
        }
      });
      return res.status(201).json({ id: booking.id, slotId: booking.slotId, userId: booking.userId });
    } catch (e) {
      // Prisma unique constraint code P2002
      if (e.code === 'P2002' && e.meta && e.meta.target && e.meta.target.includes('slotId')) {
        return res.status(409).json({ error: { code: "SLOT_TAKEN", message: "Slot already booked" }});
      }
      if (e.code === 'P2025') {
        return res.status(404).json({ error: { code: "NOT_FOUND", message: "Slot not found" }});
      }
      throw e;
    }
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Unexpected error" }});
  }
});

// GET /api/my-bookings (patient)
router.get('/my-bookings', auth('PATIENT'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: { userId: Number(req.user.id) },
      include: { slot: true },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(bookings.map(b => ({
      id: b.id,
      slotId: b.slotId,
      startAt: b.slot.startAt,
      endAt: b.slot.endAt,
      createdAt: b.createdAt
    })));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Unexpected error" }});
  }
});

// GET /api/all-bookings (admin)
router.get('/all-bookings', auth('ADMIN'), async (req, res) => {
  try {
    const bookings = await prisma.booking.findMany({
      include: { slot: true, user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' }
    });
    return res.json(bookings.map(b => ({
      id: b.id,
      slotId: b.slotId,
      startAt: b.slot.startAt,
      endAt: b.slot.endAt,
      user: b.user,
      createdAt: b.createdAt
    })));
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Unexpected error" }});
  }
});
