import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';
import { isSqlConfigured, db } from '../db/index.ts';
import { adminSessions } from '../db/schema.ts';
import { eq, gt, and } from 'drizzle-orm';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  admin?: {
    token: string;
    username: string;
    authType: 'password' | 'firebase';
  };
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const memSessions = new Map<string, { username: string; exp: number }>();

const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');

export async function createAdminSession(username: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + TOKEN_TTL_MS);
  if (isSqlConfigured()) {
    try {
      await db.insert(adminSessions).values({
        tokenHash: hashToken(token),
        username,
        expiresAt: exp,
      });
      return token;
    } catch (err) {
      console.error('Failed to persist admin session to PostgreSQL, falling back to memory:', err);
    }
  }
  memSessions.set(token, { username, exp: exp.getTime() });
  return token;
}

export async function updateAdminSessionUsername(token: string, username: string): Promise<void> {
  if (isSqlConfigured()) {
    try {
      await db
        .update(adminSessions)
        .set({ username })
        .where(eq(adminSessions.tokenHash, hashToken(token)));
    } catch (err) {
      console.error('Failed to update admin session username:', err);
    }
  }
  const existing = memSessions.get(token);
  if (existing) memSessions.set(token, { username, exp: existing.exp });
}

export async function revokeAdminSession(token: string): Promise<void> {
  if (isSqlConfigured()) {
    try {
      await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashToken(token)));
    } catch (err) {
      console.error('Failed to revoke admin session:', err);
    }
  }
  memSessions.delete(token);
}

export async function verifyAdminToken(
  token: string
): Promise<{ token: string; username: string; authType: 'password' | 'firebase' } | null> {
  if (!token) return null;

  // 1. Check PostgreSQL persistent session
  if (isSqlConfigured()) {
    try {
      const now = new Date();
      const rows = await db
        .select()
        .from(adminSessions)
        .where(and(eq(adminSessions.tokenHash, hashToken(token)), gt(adminSessions.expiresAt, now)));
      if (rows.length > 0) {
        return { token, username: rows[0].username, authType: 'password' };
      }
    } catch (err) {
      console.error('Session lookup failed in PostgreSQL:', err);
    }
  }

  // 2. Check in-memory fallback (used in isolated tests without SQL env)
  const mem = memSessions.get(token);
  if (mem) {
    if (Date.now() > mem.exp) {
      memSessions.delete(token);
      return null;
    }
    return { token, username: mem.username, authType: 'password' };
  }

  // 3. Check Firebase ID token (for Google-authenticated admins)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (decoded && decoded.email && decoded.email_verified !== false) {
      const allowedEmails = String(process.env.ADMIN_GOOGLE_EMAILS || '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      const isAllowedEmail = allowedEmails.includes(decoded.email.toLowerCase());
      if (isSqlConfigured()) {
        const dbUser = await getOrCreateUser(
          decoded.uid,
          decoded.email,
          String(decoded.name || '')
        );
        if (dbUser.role === 'admin' || isAllowedEmail) {
          return { token, username: decoded.email, authType: 'firebase' };
        }
      } else if (isAllowedEmail) {
        return { token, username: decoded.email, authType: 'firebase' };
      }
    }
  } catch (_) {
    // Not a valid Firebase ID token
  }

  return null;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }
  const token = authHeader.split('Bearer ')[1].trim();
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    if (isSqlConfigured() && decodedToken.email) {
      await getOrCreateUser(decodedToken.uid, decodedToken.email, String(decodedToken.name || ''));
    }
    return next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = String(req.headers.authorization || '');
  const m = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!m) {
    return res.status(401).json({ error: 'অ্যাডমিন লগইন প্রয়োজন' });
  }
  const session = await verifyAdminToken(m[1].trim());
  if (!session) {
    return res.status(401).json({ error: 'অ্যাডমিন লগইন প্রয়োজন' });
  }
  req.admin = session;
  return next();
};
