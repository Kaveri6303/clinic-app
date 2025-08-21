import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export async function hashPassword(pw) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(pw, salt);
}

export async function comparePassword(pw, hash) {
  return bcrypt.compare(pw, hash);
}

export function signToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '2d' });
}

export function toISO(dt) {
  return dt.toISOString();
}

export function buildSlots(fromDate, toDate) {
  // Generate 30-min slots 09:00-17:00 UTC between [fromDate, toDate] inclusive
  const slots = [];
  const start = new Date(fromDate + "T00:00:00Z");
  const end = new Date(toDate + "T23:59:59Z");
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 9, 0, 0));
    const dayEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 17, 0, 0));
    for (let t = new Date(day); t < dayEnd; t = new Date(t.getTime() + 30 * 60000)) {
      const slotStart = new Date(t);
      const slotEnd = new Date(t.getTime() + 30 * 60000);
      slots.push({ startAt: slotStart, endAt: slotEnd });
    }
  }
  return slots;
}
