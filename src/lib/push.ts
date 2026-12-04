import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type webpushType from 'web-push';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof webpushType;

const DATA_DIR = path.join(process.cwd(), 'data');
const VAPID_FILE = path.join(DATA_DIR, 'vapid-keys.json');
const SUBS_FILE = path.join(DATA_DIR, 'push-subs.json');

export type PushTopic = 'notices' | 'exams' | 'bus';
const ALLOWED_TOPICS: PushTopic[] = ['notices', 'exams', 'bus'];

export interface StoredPushSubscription {
  id: string;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  topics: PushTopic[];
  uid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PushMessagePayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  topic?: PushTopic;
}

interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
}

let cachedVapid: VapidKeyPair | null = null;
let cachedSubs: StoredPushSubscription[] | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getVapidConfig(): VapidKeyPair {
  if (cachedVapid) return cachedVapid;

  const envPub = String(process.env.VAPID_PUBLIC_KEY || '').trim();
  const envPriv = String(process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = String(process.env.VAPID_SUBJECT || 'mailto:geb-hub@sust.edu').trim();

  if (envPub && envPriv) {
    cachedVapid = { publicKey: envPub, privateKey: envPriv, subject };
    webpush.setVapidDetails(cachedVapid.subject, cachedVapid.publicKey, cachedVapid.privateKey);
    return cachedVapid;
  }

  ensureDataDir();
  if (fs.existsSync(VAPID_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf8'));
      if (parsed?.publicKey && parsed?.privateKey) {
        cachedVapid = {
          publicKey: String(parsed.publicKey),
          privateKey: String(parsed.privateKey),
          subject,
        };
        webpush.setVapidDetails(cachedVapid.subject, cachedVapid.publicKey, cachedVapid.privateKey);
        return cachedVapid;
      }
    } catch (_) {}
  }

  const generated = webpush.generateVAPIDKeys();
  cachedVapid = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
  };
  try {
    fs.writeFileSync(VAPID_FILE, JSON.stringify(cachedVapid, null, 2), { mode: 0o600 });
  } catch (_) {}
  webpush.setVapidDetails(cachedVapid.subject, cachedVapid.publicKey, cachedVapid.privateKey);
  return cachedVapid;
}

function isPrivateOrBlockedHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h === '::1' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (h.includes(':') && /^(fc|fd|fe80)/i.test(h)) return true;
  return false;
}

export function validatePushEndpoint(rawEndpoint: string): string {
  const url = new URL(String(rawEndpoint || '').trim());
  if (url.protocol !== 'https:') {
    throw new Error('পুশ এন্ডপয়েন্ট অবশ্যই HTTPS হতে হবে');
  }
  if (isPrivateOrBlockedHost(url.hostname)) {
    throw new Error('অবৈধ পুশ এন্ডপয়েন্ট হোস্ট');
  }
  return url.toString();
}

function readSubs(): StoredPushSubscription[] {
  if (cachedSubs) return cachedSubs;
  ensureDataDir();
  if (!fs.existsSync(SUBS_FILE)) {
    cachedSubs = [];
    return cachedSubs;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf8'));
    cachedSubs = Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    cachedSubs = [];
  }
  return cachedSubs;
}

function writeSubs(list: StoredPushSubscription[]) {
  cachedSubs = list;
  ensureDataDir();
  const tmp = `${SUBS_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2));
  fs.renameSync(tmp, SUBS_FILE);
}

export function normalizeTopics(raw: unknown): PushTopic[] {
  if (!Array.isArray(raw)) return [...ALLOWED_TOPICS];
  const filtered = raw.filter((t): t is PushTopic => ALLOWED_TOPICS.includes(t as PushTopic));
  return filtered.length ? Array.from(new Set(filtered)) : [...ALLOWED_TOPICS];
}

export function upsertPushSubscription(input: {
  subscription: { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
  topics?: unknown;
  uid?: string;
}): StoredPushSubscription {
  const sub = input.subscription || {};
  const endpoint = validatePushEndpoint(String(sub.endpoint || ''));
  const p256dh = String(sub.keys?.p256dh || '').trim();
  const auth = String(sub.keys?.auth || '').trim();
  if (!p256dh || !auth || p256dh.length > 512 || auth.length > 512) {
    throw new Error('অবৈধ PushSubscription কী');
  }

  const id = crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 24);
  const now = new Date().toISOString();
  const list = readSubs();
  const topics = normalizeTopics(input.topics);
  const idx = list.findIndex((s) => s.id === id || s.endpoint === endpoint);
  const record: StoredPushSubscription = {
    id,
    endpoint,
    keys: { p256dh, auth },
    topics,
    uid: input.uid ? String(input.uid).slice(0, 128) : idx >= 0 ? list[idx].uid : undefined,
    createdAt: idx >= 0 ? list[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) list[idx] = record;
  else list.push(record);
  writeSubs(list);
  return record;
}

export function removePushSubscription(rawEndpoint: string): boolean {
  const endpoint = String(rawEndpoint || '').trim();
  if (!endpoint) return false;
  const list = readSubs();
  const next = list.filter((s) => s.endpoint !== endpoint);
  if (next.length === list.length) return false;
  writeSubs(next);
  return true;
}

export function getPushStats() {
  const list = readSubs();
  return {
    subscriberCount: list.length,
    publicKey: getVapidConfig().publicKey,
  };
}

export async function sendPushNotificationToOne(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: PushMessagePayload
): Promise<boolean> {
  getVapidConfig();
  const endpoint = validatePushEndpoint(subscription.endpoint);
  const body = JSON.stringify({
    title: String(payload.title || 'GENESIS 22').slice(0, 120),
    body: String(payload.body || '').slice(0, 320),
    url: String(payload.url || '/#board').startsWith('/') ? String(payload.url || '/#board') : '/#board',
    tag: String(payload.tag || 'geb-hub').slice(0, 64),
  });
  await webpush.sendNotification(
    {
      endpoint,
      keys: {
        p256dh: String(subscription.keys.p256dh || ''),
        auth: String(subscription.keys.auth || ''),
      },
    },
    body
  );
  return true;
}

export async function broadcastPushNotification(payload: PushMessagePayload) {
  getVapidConfig();
  const list = readSubs();
  const topic = payload.topic && ALLOWED_TOPICS.includes(payload.topic) ? payload.topic : null;
  const targets = topic ? list.filter((s) => !s.topics.length || s.topics.includes(topic)) : list;

  if (!targets.length) {
    return { sent: 0, failed: 0, removed: 0 };
  }

  const body = JSON.stringify({
    title: String(payload.title || 'GENESIS 22').slice(0, 120),
    body: String(payload.body || '').slice(0, 320),
    url: String(payload.url || '/#board').startsWith('/') ? String(payload.url || '/#board') : '/#board',
    tag: String(payload.tag || 'geb-hub').slice(0, 64),
  });

  const expiredIds = new Set<string>();
  let sent = 0;
  let failed = 0;

  await Promise.all(
    targets.map(async (sub) => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          body
        );
        sent += 1;
      } catch (err: any) {
        const status = Number(err?.statusCode);
        if (status === 404 || status === 410) {
          expiredIds.add(sub.id);
        } else {
          failed += 1;
        }
      }
    })
  );

  if (expiredIds.size > 0) {
    writeSubs(list.filter((s) => !expiredIds.has(s.id)));
  }

  return { sent, failed, removed: expiredIds.size };
}
