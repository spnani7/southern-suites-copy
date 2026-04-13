import { createHmac } from 'crypto';
import { NextRequest } from 'next/server';

const SECRET = process.env.ADMIN_SECRET_KEY || 'secret';

export function signSession(payload: string): string {
  const expires = Date.now() + 86400000 * 7; // 7 days
  const data = `${payload}|${expires}`;
  const signature = createHmac('sha256', SECRET).update(data).digest('hex');
  return `${data}|${signature}`;
}

export function verifySession(req: NextRequest): { role: string; id: string; hotel_slug: string } | null {
  const session = req.cookies.get('admin_session')?.value;
  if (!session) return null;

  const parts = session.split('|');
  if (parts.length !== 3) return null;

  const [payload, expires, signature] = parts;
  
  // Verify HMAC
  const expectedSignature = createHmac('sha256', SECRET).update(`${payload}|${expires}`).digest('hex');
  if (signature !== expectedSignature) return null;

  // Verify Expiration
  if (Date.now() > parseInt(expires)) return null;

  // Parse payload (role:id:hotel_slug or role)
  const [role, id, hotel_slug] = payload.split(':');
  return { role, id: id || '', hotel_slug: hotel_slug || 'all' };
}
