import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {
  addBusCheckin,
  addBusLostFound,
  addBusOntimeVote,
  addCommunitySubmission,
  addFundContribution,
  addFundExpense,
  addGalleryPhoto,
  addLibraryItem,
  addNoticeItem,
  addQuestionPaper,
  addVirtualLab,
  getBusLiveState,
  getFullAppData,
  getStoredFile,
  listCommunitySubmissions,
  listUsers,
  removeBusLostFound,
  removeCommunitySubmission,
  removeFundContribution,
  removeFundExpense,
  removeGalleryPhoto,
  removeLibraryItem,
  removeNoticeItem,
  removeQuestionPaper,
  removeVirtualLab,
  saveUploadedFile,
  setUserRole,
  updateAdminCredentials,
  updateBusLostFoundStatus,
  updateBusNoticeConfig,
  updateCommunityLinks,
  updateCommunitySubmissionStatus,
  updateFundConfig,
  updateFundContribution,
  updateFundExpense,
  updateRoutine,
  verifyAdminPassword,
} from './src/db/repository.ts';
import {
  createAdminSession,
  requireAdmin,
  requireAuth,
  revokeAdminSession,
  updateAdminSessionUsername,
  type AuthRequest,
} from './src/middleware/auth.ts';
import { getOrCreateUser } from './src/db/users.ts';
import { isSqlConfigured } from './src/db/index.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import {
  broadcastPushNotification,
  getPushStats,
  getVapidConfig,
  removePushSubscription,
  sendPushNotificationToOne,
  upsertPushSubscription,
} from './src/lib/push.ts';
import { getStudentWorkspace, saveStudentWorkspace } from './src/lib/workspace-store.ts';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const submissionAttempts = new Map<string, { count: number; resetAt: number }>();
const busActionAttempts = new Map<string, { count: number; resetAt: number }>();
const ALLOWED_SUBMISSION_EXTS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);

function checkBusRateLimit(key: string, maxCount: number): boolean {
  const now = Date.now();
  const rec = busActionAttempts.get(key);
  if (!rec || now > rec.resetAt) {
    busActionAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (rec.count >= maxCount) return false;
  rec.count += 1;
  return true;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) return true;
  return rec.count < 8;
}

function recordLoginFailure(ip: string) {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    rec.count += 1;
  }
}

function checkSubmissionRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = submissionAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    submissionAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (rec.count >= 10) return false;
  rec.count += 1;
  return true;
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '36mb' }));
  try {
    getVapidConfig();
  } catch (err) {
    console.warn('VAPID initialization warning:', err);
  }

  /* ---------- Persistent Cloud File Serving ---------- */
  app.get('/uploads/:filename', async (req, res) => {
    try {
      const file = await getStoredFile(req.params.filename);
      if (!file) {
        return res.status(404).send('File not found');
      }
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(file.buffer);
    } catch (error: any) {
      console.error('Error serving uploaded file:', error);
      return res.status(500).json({ error: error.message || 'Failed to serve file' });
    }
  });

  app.get('/api/data', async (_req, res) => {
    try {
      const data = await getFullAppData();
      res.setHeader('Cache-Control', 'no-cache');
      return res.json(data);
    } catch (error: any) {
      console.error('Failed to fetch /api/data:', error);
      return res.status(500).json({ error: error.message || 'Failed to fetch data' });
    }
  });

  app.get('/api/grade-status', (_req, res) => {
    res.json({ on: false });
  });

  app.post('/api/grade', (_req, res) => {
    res.status(501).json({ error: 'AI grading is not configured in this static hub.' });
  });

  /* ---------- Public Community Submissions (Routed to Admin Inbox) ---------- */
  app.post('/api/community/submit', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkSubmissionRateLimit(ip)) {
      return res.status(429).json({ error: 'অনেকবার জমা দেওয়া হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।' });
    }
    try {
      const body = req.body || {};
      const kind = body.kind;
      if (kind !== 'feedback' && kind !== 'lost_found' && kind !== 'notes') {
        return res.status(400).json({ error: 'সঠিক ফর্মের ধরন নির্বাচন করুন' });
      }
      const message = String(body.message || '').trim();
      const title = String(body.title || '').trim();
      if (!message) {
        return res.status(400).json({ error: 'অনুগ্রহ করে বার্তা বা বিবরণ লিখুন' });
      }
      if (message.length > 2500) {
        return res.status(400).json({ error: 'বার্তা সর্বোচ্চ ২৫০০ অক্ষরের মধ্যে হতে হবে' });
      }
      if (kind === 'lost_found' && !title) {
        return res.status(400).json({ error: 'হারানো বা পাওয়া জিনিসের নাম লিখুন' });
      }

      let attachmentUrl: string | null = null;
      if (body.attachment && (kind === 'notes' || kind === 'lost_found')) {
        const filename = String(body.attachment.filename || '').trim();
        const dataBase64 = String(body.attachment.dataBase64 || '').trim();
        if (!filename || !dataBase64) {
          return res.status(400).json({ error: 'সংযুক্ত ফাইলটি সঠিক নয়' });
        }
        const ext = path.extname(filename).toLowerCase();
        if (!ALLOWED_SUBMISSION_EXTS.has(ext)) {
          return res.status(400).json({ error: 'শুধুমাত্র PDF, PNG, JPG বা WEBP ফাইল আপলোড করা যাবে' });
        }
        if (dataBase64.startsWith('data:')) {
          const mimePart = dataBase64.slice(5, dataBase64.indexOf(';')).toLowerCase();
          if (!['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(mimePart)) {
            return res.status(400).json({ error: 'অসমর্থিত ফাইল ফরম্যাট' });
          }
        }
        const rawB64 = dataBase64.includes(',') ? dataBase64.split(',').pop() || '' : dataBase64;
        const buf = Buffer.from(rawB64, 'base64');
        if (!buf.length) {
          return res.status(400).json({ error: 'সংযুক্ত ফাইলটি খালি' });
        }
        if (buf.length > 15 * 1024 * 1024) {
          return res.status(413).json({ error: 'ফাইলের আকার সর্বোচ্চ ১৫ MB হতে পারবে' });
        }
        const saved = await saveUploadedFile(filename, dataBase64);
        attachmentUrl = saved.url;
      }

      const submission = await addCommunitySubmission({
        kind,
        senderName: body.senderName,
        regNo: body.regNo,
        mobile: body.mobile,
        title,
        course: body.course,
        location: body.location,
        eventDate: body.eventDate,
        message,
        attachmentUrl,
      });
      return res.json({ ok: true, id: submission.id, submission });
    } catch (error: any) {
      console.error('Community submit error:', error);
      return res.status(500).json({ error: error.message || 'জমা পাঠানো যায়নি' });
    }
  });

  /* ---------- SUST Bus Live APIs (Check-in, Lost & Found, On-Time Vote, Official Banner) ---------- */
  app.get('/api/bus/live', async (_req, res) => {
    try {
      const live = await getBusLiveState();
      res.setHeader('Cache-Control', 'no-cache');
      return res.json({ ok: true, ...live });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'বাসের লাইভ তথ্য লোড হয়নি' });
    }
  });

  app.post('/api/bus/checkin', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkBusRateLimit(`chk:${ip}`, 18)) {
      return res.status(429).json({ error: 'কিছুক্ষণ পর আবার চেক-ইন আপডেট দিন।' });
    }
    try {
      const body = req.body || {};
      const tripId = String(body.tripId || '').trim();
      const stopKey = String(body.stopKey || '').trim();
      const crowdLevel = body.crowdLevel === 'standing' ? 'standing' : body.crowdLevel === 'full' ? 'full' : 'seats';
      const statusNote = body.statusNote === 'delay5' ? 'delay5' : body.statusNote === 'delay10' ? 'delay10' : 'ontime';
      const reporterName = String(body.reporterName || '').trim();
      if (!tripId || !stopKey || !/^[a-zA-Z0-9_-]{2,48}$/.test(tripId)) {
        return res.status(400).json({ error: 'সঠিক ট্রিপ ও স্টপেজ নির্বাচন করুন' });
      }
      const checkin = await addBusCheckin({ tripId, stopKey, crowdLevel, statusNote, reporterName });
      return res.json({ ok: true, checkin });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'চেক-ইন সেভ হয়নি' });
    }
  });

  app.post('/api/bus/lost-found', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkBusRateLimit(`lf:${ip}`, 10)) {
      return res.status(429).json({ error: 'অনেকবার পোস্ট করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।' });
    }
    try {
      const body = req.body || {};
      const kind = body.kind === 'found' ? 'found' : 'lost';
      const itemTitle = String(body.itemTitle || '').trim();
      const busNumber = String(body.busNumber || '').trim();
      const tripTime = String(body.tripTime || '').trim();
      const details = String(body.details || '').trim();
      const contactInfo = String(body.contactInfo || '').trim();
      if (!itemTitle) {
        return res.status(400).json({ error: 'জিনিসের নাম লিখুন (যেমন: আইডি কার্ড / ছাতা)' });
      }
      const item = await addBusLostFound({ kind, busNumber, tripTime, itemTitle, details, contactInfo });
      return res.json({ ok: true, item });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'পোস্ট সেভ হয়নি' });
    }
  });

  app.post('/api/bus/vote', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkBusRateLimit(`vote:${ip}`, 30)) {
      return res.status(429).json({ error: 'ভোট সীমা পূর্ণ হয়েছে, কিছুক্ষণ পর চেষ্টা করুন।' });
    }
    try {
      const body = req.body || {};
      const tripId = String(body.tripId || '').trim();
      if (!tripId || !/^[a-zA-Z0-9_-]{2,48}$/.test(tripId)) {
        return res.status(400).json({ error: 'সঠিক বাস ট্রিপ নির্বাচন করুন' });
      }
      const summary = await addBusOntimeVote(tripId, Boolean(body.isOnTime));
      return res.json({ ok: true, stat: summary });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ভোট সেভ হয়নি' });
    }
  });

  /* ---------- Student / User Google Sign-In Session & Cloud Workspace ---------- */
  app.post('/api/auth/session', requireAuth, async (req: AuthRequest, res) => {
    try {
      const decoded = req.user!;
      const email = decoded.email || '';
      let dbUser: { uid: string; email: string; displayName: string; role: string } = {
        uid: decoded.uid,
        email,
        displayName: String(decoded.name || ''),
        role: 'student',
      };
      if (isSqlConfigured() && email) {
        dbUser = await getOrCreateUser(decoded.uid, email, String(decoded.name || ''));
      }
      const allowedEmails = String(process.env.ADMIN_GOOGLE_EMAILS || '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);
      const isAdmin =
        dbUser.role === 'admin' ||
        (Boolean(email) && decoded.email_verified !== false && allowedEmails.includes(email.toLowerCase()));
      return res.json({ ok: true, user: dbUser, isAdmin });
    } catch (error: any) {
      console.error('Auth session sync error:', error);
      return res.status(500).json({ error: error.message || 'Failed to sync session' });
    }
  });

  app.get('/api/student/workspace', requireAuth, (req: AuthRequest, res) => {
    try {
      const workspace = getStudentWorkspace(req.user!.uid);
      res.setHeader('Cache-Control', 'no-cache');
      return res.json({ ok: true, workspace });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ক্লাউড ডেটা লোড হয়নি' });
    }
  });

  app.put('/api/student/workspace', requireAuth, (req: AuthRequest, res) => {
    try {
      const workspace = saveStudentWorkspace(
        req.user!.uid,
        {
          email: req.user!.email || '',
          displayName: String(req.user!.name || ''),
        },
        req.body || {}
      );
      return res.json({ ok: true, workspace });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ক্লাউড সিঙ্ক সেভ হয়নি' });
    }
  });

  /* ---------- Web Push Notifications (VAPID) ---------- */
  app.get('/api/push/vapid-key', (_req, res) => {
    try {
      const stats = getPushStats();
      res.setHeader('Cache-Control', 'no-cache');
      return res.json({ ok: true, ...stats });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'VAPID কী পাওয়া যায়নি' });
    }
  });

  app.post('/api/push/subscribe', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkBusRateLimit(`push-sub:${ip}`, 20)) {
      return res.status(429).json({ error: 'কিছুক্ষণ পর আবার চেষ্টা করুন' });
    }
    try {
      let uid: string | undefined;
      const authHeader = String(req.headers.authorization || '');
      const m = authHeader.match(/^Bearer\s+(.+)$/i);
      if (m) {
        try {
          const decoded = await adminAuth.verifyIdToken(m[1].trim());
          uid = decoded.uid;
        } catch (_) {}
      }
      const body = req.body || {};
      const record = upsertPushSubscription({
        subscription: body.subscription || body,
        topics: body.topics,
        uid,
      });
      return res.json({ ok: true, id: record.id, topics: record.topics, subscriberCount: getPushStats().subscriberCount });
    } catch (error: any) {
      return res.status(400).json({ error: error.message || 'পুশ সাবস্ক্রিপশন সংরক্ষণ করা যায়নি' });
    }
  });

  app.post('/api/push/unsubscribe', (req, res) => {
    try {
      const endpoint = String(req.body?.endpoint || '').trim();
      const removed = removePushSubscription(endpoint);
      return res.json({ ok: true, removed, subscriberCount: getPushStats().subscriberCount });
    } catch (error: any) {
      return res.status(400).json({ error: error.message || 'সাবস্ক্রিপশন বাতিল করা যায়নি' });
    }
  });

  app.post('/api/push/test-self', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkBusRateLimit(`push-test:${ip}`, 8)) {
      return res.status(429).json({ error: 'টেস্ট পুশ সীমা পূর্ণ হয়েছে, কিছুক্ষণ পর চেষ্টা করুন' });
    }
    try {
      const sub = req.body?.subscription;
      if (!sub || !sub.endpoint || !sub.keys?.p256dh || !sub.keys?.auth) {
        return res.status(400).json({ error: 'সঠিক PushSubscription তথ্য দিন' });
      }
      await sendPushNotificationToOne(sub, {
        title: 'GENESIS 22 · টেস্ট পুশ সফল',
        body: 'জরুরি নোটিস, পরীক্ষা ও বাস আপডেট এখন সরাসরি এই ডিভাইসে আসবে।',
        url: '/#settings',
        tag: 'geb-test-push',
      });
      return res.json({ ok: true });
    } catch (error: any) {
      const msg = error?.message || 'টেস্ট পুশ পাঠানো যায়নি';
      const status = msg.includes('HTTPS') || msg.includes('অবৈধ') ? 400 : 502;
      return res.status(status).json({ error: msg });
    }
  });

  /* ---------- Admin Auth ---------- */
  app.post('/api/admin/login', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkRateLimit(ip)) {
      return res.status(429).json({ error: 'অনেকবার ভুল চেষ্টা করা হয়েছে। ১০ মিনিট পর আবার চেষ্টা করুন।' });
    }
    try {
      const { username, password } = req.body || {};
      const ok = await verifyAdminPassword(username, password);
      if (!ok) {
        recordLoginFailure(ip);
        return res.status(401).json({ error: 'ইউজারনেম বা পাসওয়ার্ড ভুল' });
      }
      loginAttempts.delete(ip);
      const cleanUser = String(username).trim();
      const token = await createAdminSession(cleanUser);
      return res.json({ token, username: cleanUser });
    } catch (error: any) {
      console.error('Admin login error:', error);
      return res.status(500).json({ error: error.message || 'লগইন সম্পন্ন হয়নি' });
    }
  });

  app.get('/api/admin/me', requireAdmin, (req: AuthRequest, res) => {
    res.json({ ok: true, username: req.admin!.username, authType: req.admin!.authType });
  });

  app.post('/api/admin/logout', async (req, res) => {
    const hdr = String(req.headers.authorization || '');
    const m = hdr.match(/^Bearer\s+(.+)$/i);
    if (m) await revokeAdminSession(m[1].trim());
    res.json({ ok: true });
  });

  app.post('/api/admin/password', requireAdmin, async (req: AuthRequest, res) => {
    try {
      if (req.admin!.authType !== 'password') {
        return res.status(400).json({ error: 'পাসওয়ার্ড পরিবর্তনের জন্য অ্যাডমিন পাসওয়ার্ড দিয়ে লগইন করুন' });
      }
      const { currentPassword, newPassword, newUsername } = req.body || {};
      const ok = await verifyAdminPassword(req.admin!.username, currentPassword);
      if (!ok) {
        return res.status(401).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়' });
      }
      if (!newPassword || String(newPassword).length < 6) {
        return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
      }
      const nextUser = (newUsername && String(newUsername).trim()) || req.admin!.username;
      await updateAdminCredentials(req.admin!.username, nextUser, String(newPassword));
      await updateAdminSessionUsername(req.admin!.token, nextUser);
      return res.json({ ok: true, username: nextUser });
    } catch (error: any) {
      console.error('Password change failed:', error);
      return res.status(500).json({ error: error.message || 'পাসওয়ার্ড পরিবর্তন হয়নি' });
    }
  });

  /* ---------- Persistent File Upload ---------- */
  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    try {
      const { filename, dataBase64 } = req.body || {};
      if (!filename || !dataBase64) {
        return res.status(400).json({ error: 'ফাইল নাম এবং কনটেন্ট প্রয়োজন' });
      }
      const saved = await saveUploadedFile(filename, dataBase64);
      return res.json({ ok: true, ...saved });
    } catch (error: any) {
      const status = Number(error.status) || 500;
      return res.status(status).json({ error: error.message || 'ফাইল আপলোড হয়নি' });
    }
  });

  /* ---------- Admin Library ---------- */
  app.post('/api/admin/library', requireAdmin, async (req, res) => {
    try {
      const { course, category, title, by, url } = req.body || {};
      const validCats = ['lectures', 'slides', 'books', 'notes'];
      if (!course || !validCats.includes(category) || !title || !url) {
        return res.status(400).json({ error: 'কোর্স, ধরন, শিরোনাম এবং ফাইল/লিংক দিন' });
      }
      const result = await addLibraryItem({ course, category, title, by, url });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'লাইব্রেরিতে যোগ হয়নি' });
    }
  });

  app.delete('/api/admin/library', requireAdmin, async (req, res) => {
    try {
      const { course, category, index, id } = req.body || {};
      const data = await removeLibraryItem({ course, category, index, id });
      if (!data) return res.status(404).json({ error: 'আইটেম পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'আইটেম মুছতে সমস্যা হয়েছে' });
    }
  });

  /* ---------- Admin Routine ---------- */
  app.put('/api/admin/routine', requireAdmin, async (req, res) => {
    try {
      const { title, period, note, slots } = req.body || {};
      if (!Array.isArray(slots)) {
        return res.status(400).json({ error: 'স্লটের তালিকা সঠিক নয়' });
      }
      const data = await updateRoutine({ title, period, note, slots });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'রুটিন সেভ হয়নি' });
    }
  });

  /* ---------- Admin Notices ---------- */
  app.post('/api/admin/notices', requireAdmin, async (req, res) => {
    try {
      const { title, text, cat, type, pinned, link, until, sendPush } = req.body || {};
      if (!text || !String(text).trim()) {
        return res.status(400).json({ error: 'নোটিসের বিবরণ লিখুন' });
      }
      const result = await addNoticeItem({ title, text, cat, type, pinned, link, until });
      let pushResult: { sent: number; failed: number; removed: number } | null = null;
      if (sendPush) {
        try {
          pushResult = await broadcastPushNotification({
            title: String(title || `GENESIS 22 · ${cat || 'নতুন নোটিস'}`).trim(),
            body: String(text).trim(),
            url: '/#board',
            tag: `notice-${result.notice?.id || Date.now()}`,
            topic: 'notices',
          });
        } catch (pushErr) {
          console.warn('Notice broadcast push warning:', pushErr);
        }
      }
      return res.json({ ok: true, ...result, pushResult });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'নোটিস যোগ হয়নি' });
    }
  });

  app.delete('/api/admin/notices/:id', requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      const data = await removeNoticeItem(id);
      if (!data) return res.status(404).json({ error: 'নোটিস পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'নোটিস মুছতে সমস্যা হয়েছে' });
    }
  });

  /* ---------- Admin Question Bank ---------- */
  app.post('/api/admin/papers', requireAdmin, async (req, res) => {
    try {
      const { courseCode, courseId, year, examType, label, totalMarks, note, questions, answers, attachmentUrl } = req.body || {};
      if (!courseCode || !courseId || (!Array.isArray(questions) && !attachmentUrl)) {
        return res.status(400).json({ error: 'কোর্স এবং অন্তত একটি প্রশ্ন বা PDF সংযুক্ত করুন' });
      }
      const result = await addQuestionPaper({
        courseCode,
        courseId,
        year: Number(year) || new Date().getFullYear(),
        examType: examType === 'T' ? 'T' : 'F',
        label: String(label || (examType === 'T' ? 'Term Test' : `Final ${year || ''}`)).trim(),
        totalMarks: Number(totalMarks) || 0,
        note: String(note || ''),
        questions: Array.isArray(questions) ? questions : [],
        answers: Array.isArray(answers) ? answers : [],
        attachmentUrl,
      });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'প্রশ্নপত্র যোগ হয়নি' });
    }
  });

  app.delete('/api/admin/papers/:id', requireAdmin, async (req, res) => {
    try {
      const data = await removeQuestionPaper(req.params.id);
      if (!data) return res.status(404).json({ error: 'প্রশ্নপত্র পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'প্রশ্নপত্র মুছতে সমস্যা হয়েছে' });
    }
  });

  /* ---------- Admin Gallery ---------- */
  app.post('/api/admin/gallery', requireAdmin, async (req, res) => {
    try {
      const { url, category, caption, width, height } = req.body || {};
      if (!url || !caption) {
        return res.status(400).json({ error: 'ছবি এবং ক্যাপশন দিন' });
      }
      const result = await addGalleryPhoto({ url, category: category || 'ব্যাচ', caption, width, height });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'গ্যালারিতে ছবি যোগ হয়নি' });
    }
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, async (req, res) => {
    try {
      const data = await removeGalleryPhoto(req.params.id);
      if (!data) return res.status(404).json({ error: 'ছবি পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ছবি মুছতে সমস্যা হয়েছে' });
    }
  });

  /* ---------- Admin Virtual Lab ---------- */
  app.post('/api/admin/vlabs', requireAdmin, async (req, res) => {
    try {
      const { title, courseCode, summary, protocol, objectives, materials, attachmentUrl } = req.body || {};
      if (!title || !summary) {
        return res.status(400).json({ error: 'এক্সপেরিমেন্টের শিরোনাম ও সারসংক্ষেপ দিন' });
      }
      const result = await addVirtualLab({
        title,
        courseCode,
        summary,
        protocol,
        objectives: Array.isArray(objectives) ? objectives : [],
        materials: Array.isArray(materials) ? materials : [],
        attachmentUrl,
      });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ভার্চুয়াল ল্যাব যোগ হয়নি' });
    }
  });

  app.delete('/api/admin/vlabs/:id', requireAdmin, async (req, res) => {
    try {
      const data = await removeVirtualLab(req.params.id);
      if (!data) return res.status(404).json({ error: 'এক্সপেরিমেন্ট পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'এক্সপেরিমেন্ট মুছতে সমস্যা হয়েছে' });
    }
  });

  /* ---------- Admin Community Links & Inbox Submissions ---------- */
  app.put('/api/admin/community', requireAdmin, async (req, res) => {
    try {
      const { links } = req.body || {};
      if (!Array.isArray(links)) {
        return res.status(400).json({ error: 'কমিউনিটি লিংকের তালিকা সঠিক নয়' });
      }
      const data = await updateCommunityLinks(links);
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'কমিউনিটি লিংক সেভ হয়নি' });
    }
  });

  app.get('/api/admin/submissions', requireAdmin, async (_req, res) => {
    try {
      const submissions = await listCommunitySubmissions();
      return res.json({ ok: true, submissions });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ইনবক্স তথ্য লোড হয়নি' });
    }
  });

  app.patch('/api/admin/submissions/:id', requireAdmin, async (req, res) => {
    try {
      const status = req.body?.status === 'resolved' ? 'resolved' : 'pending';
      const updated = await updateCommunitySubmissionStatus(req.params.id, status);
      if (!updated) return res.status(404).json({ error: 'তথ্য পাওয়া যায়নি' });
      return res.json({ ok: true, submission: updated });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'স্ট্যাটাস আপডেট হয়নি' });
    }
  });

  app.delete('/api/admin/submissions/:id', requireAdmin, async (req, res) => {
    try {
      const ok = await removeCommunitySubmission(req.params.id);
      if (!ok) return res.status(404).json({ error: 'তথ্য পাওয়া যায়নি' });
      return res.json({ ok: true });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'তথ্য মুছা যায়নি' });
    }
  });

  /* ---------- Admin SUST Bus Banner & Lost/Found Moderation ---------- */
  app.put('/api/admin/bus-notice', requireAdmin, async (req, res) => {
    try {
      const body = req.body || {};
      const notice = await updateBusNoticeConfig({
        active: Boolean(body.active),
        mode: String(body.mode || 'normal'),
        bannerTitle: body.bannerTitle,
        bannerText: body.bannerText,
        specialTripNote: body.specialTripNote,
      });
      let pushResult: { sent: number; failed: number; removed: number } | null = null;
      if (body.sendPush && notice.active) {
        try {
          pushResult = await broadcastPushNotification({
            title: String(notice.bannerTitle || 'SUST Bus Schedule আপডেট').trim(),
            body: String(notice.bannerText || notice.specialTripNote || 'বাসের সময়সূচিতে নতুন নোটিস যুক্ত হয়েছে').trim(),
            url: '/#bus',
            tag: 'sust-bus-alert',
            topic: 'bus',
          });
        } catch (pushErr) {
          console.warn('Bus broadcast push warning:', pushErr);
        }
      }
      return res.json({ ok: true, notice, pushResult });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'বাস নোটিস আপডেট হয়নি' });
    }
  });

  app.post('/api/admin/push/send', requireAdmin, async (req, res) => {
    try {
      const { title, body, url, topic } = req.body || {};
      if (!title || !String(title).trim() || !body || !String(body).trim()) {
        return res.status(400).json({ error: 'পুশ নোটিফিকেশনের শিরোনাম এবং বার্তা লিখুন' });
      }
      const result = await broadcastPushNotification({
        title: String(title).trim(),
        body: String(body).trim(),
        url: String(url || '/#board').trim(),
        tag: `admin-broadcast-${Date.now()}`,
        topic: topic === 'bus' || topic === 'exams' ? topic : 'notices',
      });
      return res.json({ ok: true, result, subscriberCount: getPushStats().subscriberCount });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'পুশ নোটিফিকেশন পাঠানো যায়নি' });
    }
  });

  app.patch('/api/admin/bus-lost-found/:id', requireAdmin, async (req, res) => {
    try {
      const item = await updateBusLostFoundStatus(req.params.id, Boolean(req.body?.resolved));
      if (!item) return res.status(404).json({ error: 'তথ্য পাওয়া যায়নি' });
      return res.json({ ok: true, item });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'স্ট্যাটাস আপডেট হয়নি' });
    }
  });

  app.delete('/api/admin/bus-lost-found/:id', requireAdmin, async (req, res) => {
    try {
      const ok = await removeBusLostFound(req.params.id);
      if (!ok) return res.status(404).json({ error: 'তথ্য পাওয়া যায়নি' });
      return res.json({ ok: true });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'তথ্য মুছা যায়নি' });
    }
  });

  /* ---------- Admin User Roles (Co-Admin Google Access) ---------- */
  app.get('/api/admin/users', requireAdmin, async (_req, res) => {
    try {
      const rows = await listUsers();
      return res.json({ ok: true, users: rows });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ইউজার তালিকা লোড হয়নি' });
    }
  });

  app.post('/api/admin/users/:uid/role', requireAdmin, async (req, res) => {
    try {
      const role = req.body?.role === 'admin' ? 'admin' : 'student';
      const updated = await setUserRole(req.params.uid, role);
      if (!updated) return res.status(404).json({ error: 'ইউজার পাওয়া যায়নি' });
      return res.json({ ok: true, user: updated });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'রোল পরিবর্তন হয়নি' });
    }
  });

  /* ---------- Admin Batch Funds (Strictly Admin Protected) ---------- */
  app.put('/api/admin/funds/config', requireAdmin, async (req, res) => {
    try {
      const result = await updateFundConfig(req.body || {});
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'ফান্ড সেটিংস সেভ হয়নি' });
    }
  });

  app.post('/api/admin/funds/contributions', requireAdmin, async (req, res) => {
    try {
      const { regNo, studentName, amount, method, trxId, paidDate, note } = req.body || {};
      if (!regNo || !studentName) {
        return res.status(400).json({ error: 'শিক্ষার্থীর নাম ও রেজিস্ট্রেশন নম্বর নির্বাচন করুন' });
      }
      const result = await addFundContribution({ regNo, studentName, amount, method, trxId, paidDate, note });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      const msg = error?.message || 'জমা যোগ করা যায়নি';
      return res.status(msg.includes('বেশি') ? 400 : 500).json({ error: msg });
    }
  });

  app.put('/api/admin/funds/contributions/:id', requireAdmin, async (req, res) => {
    try {
      const result = await updateFundContribution(req.params.id, req.body || {});
      if (!result) return res.status(404).json({ error: 'জমার এন্ট্রি পাওয়া যায়নি' });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      const msg = error?.message || 'জমা আপডেট হয়নি';
      return res.status(msg.includes('বেশি') ? 400 : 500).json({ error: msg });
    }
  });

  app.delete('/api/admin/funds/contributions/:id', requireAdmin, async (req, res) => {
    try {
      const data = await removeFundContribution(req.params.id);
      if (!data) return res.status(404).json({ error: 'জমার এন্ট্রি পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'জমার এন্ট্রি মুছা যায়নি' });
    }
  });

  app.post('/api/admin/funds/expenses', requireAdmin, async (req, res) => {
    try {
      const { title, category, amount, spentDate, spentBy, note, receiptUrl } = req.body || {};
      if (!title || !String(title).trim()) {
        return res.status(400).json({ error: 'কোন কাজে খরচ হয়েছে তা লিখুন' });
      }
      const result = await addFundExpense({ title, category, amount, spentDate, spentBy, note, receiptUrl });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      const msg = error?.message || 'খরচ যোগ করা যায়নি';
      return res.status(msg.includes('বেশি') ? 400 : 500).json({ error: msg });
    }
  });

  app.put('/api/admin/funds/expenses/:id', requireAdmin, async (req, res) => {
    try {
      const result = await updateFundExpense(req.params.id, req.body || {});
      if (!result) return res.status(404).json({ error: 'খরচের এন্ট্রি পাওয়া যায়নি' });
      return res.json({ ok: true, ...result });
    } catch (error: any) {
      const msg = error?.message || 'খরচ আপডেট হয়নি';
      return res.status(msg.includes('বেশি') ? 400 : 500).json({ error: msg });
    }
  });

  app.delete('/api/admin/funds/expenses/:id', requireAdmin, async (req, res) => {
    try {
      const data = await removeFundExpense(req.params.id);
      if (!data) return res.status(404).json({ error: 'খরচের এন্ট্রি পাওয়া যায়নি' });
      return res.json({ ok: true, data });
    } catch (error: any) {
      return res.status(500).json({ error: error.message || 'খরচের এন্ট্রি মুছা যায়নি' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  app.use((req, res, next) => {
    if (req.path === '/sw.js' || req.path === '/data.json') {
      res.setHeader('Cache-Control', 'no-cache');
    } else if (/\.(jpg|jpeg|png|webp|svg)$/i.test(req.path)) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
    next();
  });

  app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));

  app.use((_req, res) => {
    const notFound = path.join(PUBLIC_DIR, '404.html');
    if (fs.existsSync(notFound)) {
      return res.status(404).sendFile(notFound);
    }
    return res.status(404).send('Not Found');
  });

  return app;
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith('server.ts');

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3000;
  const app = createApp();
  app.listen(port, '0.0.0.0', () => {
    console.log(`GENESIS 22 server listening on http://0.0.0.0:${port}`);
  });
}
