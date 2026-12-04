import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { asc, desc, eq, gt, inArray, lt } from 'drizzle-orm';
import { db, isSqlConfigured } from './index.ts';
import {
  adminCredentials,
  batchFundConfig,
  batchFundContributions,
  batchFundExpenses,
  busCheckins,
  busLostFound,
  busNoticeConfig,
  busOntimeVotes,
  communityLinks,
  communitySubmissions,
  galleryPhotos,
  libraryItems,
  notices,
  questionPapers,
  routineConfig,
  storedFiles,
  users,
  virtualLabs,
} from './schema.ts';

const ROOT_DIR = process.cwd();
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DB_PATH = path.join(DATA_DIR, 'db.json');
const SEED_PATH = path.join(DATA_DIR, 'seed.json');
const AUTH_PATH = path.join(DATA_DIR, 'admin-auth.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');

const DEFAULT_ADMIN_USER = process.env.ADMIN_USER || 'admin';
const DEFAULT_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'genesis22';

const LEGACY_COMMUNITY_IDS = ['grp_fb', 'grp_tg', 'frm_notes', 'frm_lost', 'frm_feedback'];

const DEFAULT_COMMUNITY_LINKS = [
  {
    id: 'fb_geb_group',
    section: 'groups',
    title: 'GEB, SUST (Official Group)',
    description: 'সকল ব্যাচের শিক্ষক-শিক্ষার্থী, আলোচনা ও বিভাগীয় আপডেটের অফিসিয়াল ফেসবুক গ্রুপ।',
    url: 'https://www.facebook.com/share/g/14zVSv7qHMq/',
    buttonLabel: 'গ্রুপে যোগ দিন',
    sortOrder: 1,
  },
  {
    id: 'fb_adv_group',
    section: 'groups',
    title: 'Advanced and Droppers of GEB, SUST',
    description: 'অ্যাডভান্সড ও ড্রপার্স শিক্ষার্থীদের সমন্বিত একাডেমিক ও ব্যাচ সহায়তা গ্রুপ।',
    url: 'https://www.facebook.com/share/g/1KN3o64z6V/',
    buttonLabel: 'গ্রুপে যোগ দিন',
    sortOrder: 2,
  },
  {
    id: 'fb_geb_page',
    section: 'groups',
    title: 'GEB, SUST (Facebook Page)',
    description: 'ডিপার্টমেন্ট অব জেনেটিক ইঞ্জিনিয়ারিং অ্যান্ড বায়োটেকনোলজি-র অফিসিয়াল ফেসবুক পেজ।',
    url: 'https://www.facebook.com/profile.php?id=61566167251143',
    buttonLabel: 'পেজ ভিজিট করুন',
    sortOrder: 3,
  },
  {
    id: 'fb_gen22_page',
    section: 'batch_pages',
    title: 'GENESIS 22 · GEB 22nd Batch',
    description: 'আমাদের GEB ২২তম ব্যাচ (SUST ৩৬তম ব্যাচ)-এর অফিসিয়াল ফেসবুক পেজ ও কার্যক্রম।',
    url: 'https://www.facebook.com/profile.php?id=61596481988164',
    buttonLabel: 'ব্যাচ পেজ দেখুন',
    sortOrder: 4,
  },
];

const DEFAULT_FUND_CONFIG = {
  fundTitle: 'GEB 22nd Batch Fund',
  semesterLabel: '2025–2026 · 1st Year 2nd Semester',
  totalBatchTarget: 0,
  targetPerStudent: 0,
  bkashNumber: '01585530833',
  bkashType: 'Personal',
  bkashQrUrl: '',
  nagadNumber: '01585530833',
  nagadType: 'Personal',
  nagadQrUrl: '',
  paymentNote: 'টাকা পাঠানোর সময় রেফারেন্সে আপনার নাম ও রেজিস্ট্রেশন নম্বর উল্লেখ করুন।',
};

let sqlSeededPromise: Promise<void> | null = null;

function readJsonSeed(): any {
  const src = fs.existsSync(DB_PATH) ? DB_PATH : SEED_PATH;
  return JSON.parse(fs.readFileSync(src, 'utf8'));
}

export function hashPassword(password: string, saltHex?: string) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash };
}

function writePublicDataSnapshot(out: any) {
  try {
    fs.writeFileSync(path.join(PUBLIC_DIR, 'data.json'), JSON.stringify(out));
  } catch (_) {}
}

function sanitizeFilename(name: string): string {
  const ext = path.extname(String(name || '')).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base =
    path
      .basename(String(name || 'file'), path.extname(String(name || '')))
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || 'file';
  return `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${base}${ext || '.pdf'}`;
}

export function guessMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  const map: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8',
    '.ppt': 'application/vnd.ms-powerpoint',
    '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    '.doc': 'application/msword',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  return map[ext] || 'application/octet-stream';
}

export async function ensureSqlSeeded(): Promise<void> {
  if (!isSqlConfigured()) return;
  if (!sqlSeededPromise) {
    sqlSeededPromise = (async () => {
      try {
        const seed = readJsonSeed();

        // 1. Seed admin credentials if missing
        const existingCreds = await db.select().from(adminCredentials).limit(1);
        if (existingCreds.length === 0) {
          let user = DEFAULT_ADMIN_USER;
          let { salt, hash } = hashPassword(DEFAULT_ADMIN_PASSWORD);
          if (fs.existsSync(AUTH_PATH)) {
            try {
              const fileAuth = JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8'));
              if (fileAuth?.username && fileAuth?.salt && fileAuth?.hash) {
                user = fileAuth.username;
                salt = fileAuth.salt;
                hash = fileAuth.hash;
              }
            } catch (_) {}
          }
          await db
            .insert(adminCredentials)
            .values({ username: user, salt, passwordHash: hash })
            .onConflictDoNothing();
        }

        // 2. Seed routine if missing
        const existingRoutine = await db.select().from(routineConfig).limit(1);
        if (existingRoutine.length === 0 && seed.routine) {
          await db
            .insert(routineConfig)
            .values({
              id: 1,
              title: String(seed.routine.title || 'ক্লাস রুটিন'),
              period: String(seed.routine.period || ''),
              note: String(seed.routine.note || ''),
              slotsJson: Array.isArray(seed.routine.slots) ? seed.routine.slots : [],
            })
            .onConflictDoNothing();
        }

        // 3. Seed notices if empty
        const existingNotices = await db.select().from(notices).limit(1);
        if (existingNotices.length === 0 && Array.isArray(seed.notices)) {
          for (const n of seed.notices) {
            await db.insert(notices).values({
              type: n.type || 'info',
              pinned: Boolean(n.pinned),
              cat: n.cat || 'সাধারণ',
              date: n.date || new Date().toISOString().slice(0, 10),
              title: n.title || '',
              text: n.text || '',
              link: n.link || null,
              until: n.until || null,
            });
          }
        }

        // 4. Seed library items if empty
        const existingLib = await db.select().from(libraryItems).limit(1);
        if (existingLib.length === 0 && seed.library && typeof seed.library === 'object') {
          for (const course of Object.keys(seed.library)) {
            const group = seed.library[course] || {};
            for (const category of ['lectures', 'slides', 'books', 'notes']) {
              const arr = Array.isArray(group[category]) ? group[category] : [];
              for (const item of arr) {
                await db
                  .insert(libraryItems)
                  .values({
                    id: item.id || `lib_${crypto.randomBytes(4).toString('hex')}`,
                    course,
                    category,
                    title: item.title || 'রিসোর্স',
                    by: item.by || '',
                    url: item.url || '',
                    date: item.date || new Date().toISOString().slice(0, 10),
                  })
                  .onConflictDoNothing();
              }
            }
          }
        }

        // 5. Seed question papers if empty
        const existingPapers = await db.select().from(questionPapers).limit(1);
        if (existingPapers.length === 0 && Array.isArray(seed.papers)) {
          for (const p of seed.papers) {
            await db
              .insert(questionPapers)
              .values({
                id: String(p.id || `qp_${crypto.randomBytes(4).toString('hex')}`),
                courseCode: String(p.code || ''),
                courseId: String(p.c || ''),
                year: Number(p.y) || 0,
                examType: p.t === 'T' ? 'T' : 'F',
                label: String(p.l || ''),
                totalMarks: Number(p.total) || 0,
                note: String(p.note || ''),
                questionsJson: Array.isArray(p.q) ? p.q : [],
                answersJson: Array.isArray(p.a) ? p.a : [],
                attachmentUrl: p.url || null,
              })
              .onConflictDoNothing();
          }
        }

        // 6. Migrate legacy Telegram/Form community links & seed the 4 official Facebook links
        await db.delete(communityLinks).where(inArray(communityLinks.id, LEGACY_COMMUNITY_IDS));
        for (const l of DEFAULT_COMMUNITY_LINKS) {
          await db.insert(communityLinks).values(l).onConflictDoNothing();
        }

        // 7. Seed virtual labs if present in seed
        const existingLabs = await db.select().from(virtualLabs).limit(1);
        if (existingLabs.length === 0 && Array.isArray(seed.virtualLabs)) {
          for (const v of seed.virtualLabs) {
            await db
              .insert(virtualLabs)
              .values({
                id: String(v.id || `vlab_${crypto.randomBytes(4).toString('hex')}`),
                title: String(v.title || ''),
                courseCode: String(v.courseCode || ''),
                summary: String(v.summary || ''),
                protocol: String(v.protocol || ''),
                objectivesJson: Array.isArray(v.objectives) ? v.objectives : [],
                materialsJson: Array.isArray(v.materials) ? v.materials : [],
                attachmentUrl: v.attachmentUrl || null,
              })
              .onConflictDoNothing();
          }
        }

        // 8. Seed gallery photos if present in seed
        const existingGal = await db.select().from(galleryPhotos).limit(1);
        if (existingGal.length === 0 && Array.isArray(seed.gallery)) {
          for (const g of seed.gallery) {
            await db
              .insert(galleryPhotos)
              .values({
                id: String(g.id || `gal_${crypto.randomBytes(4).toString('hex')}`),
                url: String(g.url || ''),
                width: Number(g.w) || 1200,
                height: Number(g.h) || 900,
                category: String(g.k || 'ব্যাচ'),
                caption: String(g.t || ''),
              })
              .onConflictDoNothing();
          }
        }

        // 9. Seed default Batch Fund configuration if missing
        const existingFundCfg = await db.select().from(batchFundConfig).limit(1);
        if (existingFundCfg.length === 0) {
          const fc = seed.funds?.config || {};
          await db
            .insert(batchFundConfig)
            .values({
              id: 1,
              fundTitle: String(fc.fundTitle || DEFAULT_FUND_CONFIG.fundTitle),
              semesterLabel: String(fc.semesterLabel || DEFAULT_FUND_CONFIG.semesterLabel),
              totalBatchTarget: Number.isFinite(Number(fc.totalBatchTarget))
                ? Number(fc.totalBatchTarget)
                : DEFAULT_FUND_CONFIG.totalBatchTarget,
              targetPerStudent: Number.isFinite(Number(fc.targetPerStudent))
                ? Number(fc.targetPerStudent)
                : DEFAULT_FUND_CONFIG.targetPerStudent,
              bkashNumber: String(fc.bkashNumber ?? DEFAULT_FUND_CONFIG.bkashNumber),
              bkashType: String(fc.bkashType || 'Personal'),
              bkashQrUrl: String(fc.bkashQrUrl || ''),
              nagadNumber: String(fc.nagadNumber ?? DEFAULT_FUND_CONFIG.nagadNumber),
              nagadType: String(fc.nagadType || 'Personal'),
              nagadQrUrl: String(fc.nagadQrUrl || ''),
              paymentNote: String(fc.paymentNote || DEFAULT_FUND_CONFIG.paymentNote),
            })
            .onConflictDoNothing();
        }
      } catch (err) {
        sqlSeededPromise = null;
        console.error('SQL seed initialization failed:', err);
        throw new Error('Failed to initialize persistent database.', { cause: err });
      }
    })();
  }
  return sqlSeededPromise;
}

export async function verifyAdminPassword(username: string, password: string): Promise<boolean> {
  let rec: { username: string; salt: string; hash: string } | null = null;

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const rows = await db
        .select()
        .from(adminCredentials)
        .where(eq(adminCredentials.username, String(username || '').trim()))
        .limit(1);
      if (rows.length > 0) {
        rec = { username: rows[0].username, salt: rows[0].salt, hash: rows[0].passwordHash };
      } else {
        return false;
      }
    } catch (error) {
      console.error('Admin credential check failed:', error);
      throw new Error('Failed to verify admin credentials.', { cause: error });
    }
  } else {
    if (fs.existsSync(AUTH_PATH)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8'));
        if (parsed?.username && parsed?.salt && parsed?.hash) rec = parsed;
      } catch (_) {}
    }
    if (!rec) {
      const { salt, hash } = hashPassword(DEFAULT_ADMIN_PASSWORD);
      rec = { username: DEFAULT_ADMIN_USER, salt, hash };
    }
  }

  const userBuf = Buffer.from(String(username || '').trim());
  const recUserBuf = Buffer.from(String(rec.username));
  if (userBuf.length !== recUserBuf.length || !crypto.timingSafeEqual(userBuf, recUserBuf)) {
    return false;
  }
  const check = crypto.scryptSync(String(password || ''), rec.salt, 64);
  const expected = Buffer.from(rec.hash, 'hex');
  if (check.length !== expected.length) return false;
  return crypto.timingSafeEqual(check, expected);
}

export async function updateAdminCredentials(currentUsername: string, newUsername: string, newPassword: string) {
  const { salt, hash } = hashPassword(newPassword);
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const rows = await db
        .select()
        .from(adminCredentials)
        .where(eq(adminCredentials.username, currentUsername))
        .limit(1);
      if (rows.length > 0) {
        await db
          .update(adminCredentials)
          .set({ username: newUsername, salt, passwordHash: hash, updatedAt: new Date() })
          .where(eq(adminCredentials.id, rows[0].id));
      } else {
        await db.insert(adminCredentials).values({
          username: newUsername,
          salt,
          passwordHash: hash,
        });
      }
      return { username: newUsername };
    } catch (error) {
      console.error('Failed updating admin credentials in PostgreSQL:', error);
      throw new Error('Failed to update admin credentials.', { cause: error });
    }
  }
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(AUTH_PATH, JSON.stringify({ username: newUsername, salt, hash }, null, 2));
  return { username: newUsername };
}

export async function saveUploadedFile(originalName: string, dataBase64: string) {
  const rawB64 = String(dataBase64).includes(',') ? String(dataBase64).split(',').pop() || '' : String(dataBase64);
  const buf = Buffer.from(rawB64, 'base64');
  if (!buf.length) {
    throw Object.assign(new Error('ফাইল খালি বা পড়া যায়নি'), { status: 400 });
  }
  if (buf.length > 25 * 1024 * 1024) {
    throw Object.assign(new Error('ফাইলের আকার ২৫ MB-এর বেশি হতে পারবে না'), { status: 413 });
  }
  const safeName = sanitizeFilename(originalName);
  const mimeType = guessMimeType(safeName);

  if (isSqlConfigured()) {
    try {
      await db.insert(storedFiles).values({
        filename: safeName,
        originalName: String(originalName || safeName).slice(0, 180),
        mimeType,
        sizeBytes: buf.length,
        contentBase64: buf.toString('base64'),
      });
    } catch (error) {
      console.error('Failed saving uploaded file to PostgreSQL:', error);
      throw new Error('Failed to persist uploaded file.', { cause: error });
    }
  }

  // Also cache locally on disk for zero-latency reads when warm
  try {
    if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    fs.writeFileSync(path.join(UPLOADS_DIR, safeName), buf);
  } catch (_) {}

  return {
    file: safeName,
    url: `/uploads/${encodeURIComponent(safeName)}`,
    size: buf.length,
    mimeType,
  };
}

export async function getStoredFile(filename: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const safe = path.basename(decodeURIComponent(filename));
  const localPath = path.join(UPLOADS_DIR, safe);
  if (fs.existsSync(localPath)) {
    return { buffer: fs.readFileSync(localPath), mimeType: guessMimeType(safe) };
  }
  if (isSqlConfigured()) {
    try {
      const rows = await db
        .select()
        .from(storedFiles)
        .where(eq(storedFiles.filename, safe))
        .limit(1);
      if (rows.length > 0) {
        const buffer = Buffer.from(rows[0].contentBase64, 'base64');
        try {
          if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
          fs.writeFileSync(localPath, buffer);
        } catch (_) {}
        return { buffer, mimeType: rows[0].mimeType || guessMimeType(safe) };
      }
    } catch (error) {
      console.error('Failed retrieving file from PostgreSQL:', error);
      throw new Error('Failed to retrieve stored file.', { cause: error });
    }
  }
  return null;
}

export async function deleteStoredFileByUrl(url: string | null | undefined) {
  if (!url || !url.startsWith('/uploads/')) return;
  const safe = path.basename(decodeURIComponent(url.slice('/uploads/'.length)));
  const localPath = path.join(UPLOADS_DIR, safe);
  if (fs.existsSync(localPath)) {
    try { fs.unlinkSync(localPath); } catch (_) {}
  }
  if (isSqlConfigured()) {
    try {
      await db.delete(storedFiles).where(eq(storedFiles.filename, safe));
    } catch (error) {
      console.error('Failed deleting file record from PostgreSQL:', error);
    }
  }
}

export async function getFullAppData() {
  const seed = readJsonSeed();

  if (!isSqlConfigured()) {
    const out = {
      subjects: seed.subjects,
      topics: seed.topics || [],
      papers: seed.papers || [],
      curriculum: seed.curriculum,
      details: seed.details || {},
      program: seed.program,
      notices: seed.notices || [],
      routine: seed.routine || null,
      library: seed.library || {},
      resources: seed.resources || [],
      quiz: seed.quiz || [],
      viva: [],
      gallery: seed.gallery || [],
      virtualLabs: seed.virtualLabs || [],
      communityLinks:
        Array.isArray(seed.communityLinks) &&
        seed.communityLinks.some((c: any) => !LEGACY_COMMUNITY_IDS.includes(c.id))
          ? seed.communityLinks.filter((c: any) => !LEGACY_COMMUNITY_IDS.includes(c.id))
          : DEFAULT_COMMUNITY_LINKS,
      funds: {
        config: { ...DEFAULT_FUND_CONFIG, ...(seed.funds?.config || {}) },
        contributions: Array.isArray(seed.funds?.contributions) ? seed.funds.contributions : [],
        expenses: Array.isArray(seed.funds?.expenses) ? seed.funds.expenses : [],
      },
      settings: { ...(seed.settings || {}), community: { open: false } },
      visits: 0,
      updated: new Date().toISOString(),
    };
    writePublicDataSnapshot(out);
    return out;
  }

  try {
    await ensureSqlSeeded();
    const [ntRows, rtRows, libRows, qpRows, galRows, labRows, commRows, fundCfgRows, fundContribRows, fundExpRows] = await Promise.all([
      db.select().from(notices).orderBy(desc(notices.id)),
      db.select().from(routineConfig).limit(1),
      db.select().from(libraryItems).orderBy(desc(libraryItems.createdAt)),
      db.select().from(questionPapers).orderBy(desc(questionPapers.year), desc(questionPapers.createdAt)),
      db.select().from(galleryPhotos).orderBy(desc(galleryPhotos.createdAt)),
      db.select().from(virtualLabs).orderBy(desc(virtualLabs.createdAt)),
      db.select().from(communityLinks).orderBy(asc(communityLinks.sortOrder)),
      db.select().from(batchFundConfig).limit(1),
      db.select().from(batchFundContributions).orderBy(desc(batchFundContributions.paidDate), desc(batchFundContributions.createdAt)),
      db.select().from(batchFundExpenses).orderBy(desc(batchFundExpenses.spentDate), desc(batchFundExpenses.createdAt)),
    ]);

    const libMap: Record<string, Record<string, any[]>> = {};
    for (const row of libRows) {
      if (!libMap[row.course]) libMap[row.course] = { lectures: [], slides: [], books: [], notes: [] };
      if (!libMap[row.course][row.category]) libMap[row.course][row.category] = [];
      libMap[row.course][row.category].push({
        id: row.id,
        title: row.title,
        by: row.by,
        url: row.url,
        date: row.date,
      });
    }

    const routine = rtRows.length
      ? {
          title: rtRows[0].title,
          period: rtRows[0].period,
          note: rtRows[0].note,
          slots: rtRows[0].slotsJson,
        }
      : seed.routine || null;

    const papers = qpRows.map((p) => ({
      id: p.id,
      c: p.courseId,
      code: p.courseCode,
      y: p.year,
      t: p.examType,
      l: p.label,
      total: p.totalMarks,
      note: p.note,
      q: p.questionsJson,
      a: p.answersJson,
      ...(p.attachmentUrl ? { url: p.attachmentUrl } : {}),
    }));

    const out = {
      subjects: seed.subjects,
      topics: seed.topics || [],
      papers,
      curriculum: seed.curriculum,
      details: seed.details || {},
      program: seed.program,
      notices: ntRows.map((n) => ({
        id: n.id,
        type: n.type,
        pinned: n.pinned,
        cat: n.cat,
        date: n.date,
        title: n.title,
        text: n.text,
        ...(n.link ? { link: n.link } : {}),
        ...(n.until ? { until: n.until } : {}),
      })),
      routine,
      library: libMap,
      resources: seed.resources || [],
      quiz: seed.quiz || [],
      viva: [],
      gallery: galRows.map((g) => ({
        id: g.id,
        url: g.url,
        w: g.width,
        h: g.height,
        k: g.category,
        t: g.caption,
      })),
      virtualLabs: labRows.map((v) => ({
        id: v.id,
        title: v.title,
        courseCode: v.courseCode,
        summary: v.summary,
        protocol: v.protocol,
        objectives: v.objectivesJson,
        materials: v.materialsJson,
        ...(v.attachmentUrl ? { attachmentUrl: v.attachmentUrl } : {}),
      })),
      communityLinks: commRows.map((c) => ({
        id: c.id,
        section: c.section,
        title: c.title,
        description: c.description,
        url: c.url,
        buttonLabel: c.buttonLabel,
      })),
      funds: {
        config: fundCfgRows.length
          ? {
              fundTitle: fundCfgRows[0].fundTitle,
              semesterLabel: fundCfgRows[0].semesterLabel,
              totalBatchTarget: fundCfgRows[0].totalBatchTarget,
              targetPerStudent: fundCfgRows[0].targetPerStudent,
              bkashNumber: fundCfgRows[0].bkashNumber,
              bkashType: fundCfgRows[0].bkashType,
              bkashQrUrl: fundCfgRows[0].bkashQrUrl,
              nagadNumber: fundCfgRows[0].nagadNumber,
              nagadType: fundCfgRows[0].nagadType,
              nagadQrUrl: fundCfgRows[0].nagadQrUrl,
              paymentNote: fundCfgRows[0].paymentNote,
            }
          : { ...DEFAULT_FUND_CONFIG },
        contributions: fundContribRows.map((c) => ({
          id: c.id,
          regNo: c.regNo,
          studentName: c.studentName,
          amount: c.amount,
          method: c.method,
          trxId: c.trxId,
          paidDate: c.paidDate,
          note: c.note,
        })),
        expenses: fundExpRows.map((e) => ({
          id: e.id,
          title: e.title,
          category: e.category,
          amount: e.amount,
          spentDate: e.spentDate,
          spentBy: e.spentBy,
          note: e.note,
          ...(e.receiptUrl ? { receiptUrl: e.receiptUrl } : {}),
        })),
      },
      settings: { ...(seed.settings || {}), community: { open: false } },
      visits: 0,
      updated: new Date().toISOString(),
    };
    writePublicDataSnapshot(out);
    return out;
  } catch (error) {
    console.error('Database query failed while building app data:', error);
    throw new Error('Failed to load application data from database.', { cause: error });
  }
}

/* ---------- Fallback JSON mutator when SQL is unconfigured (isolated unit tests) ---------- */
function mutateJsonDb(mutator: (dbObj: any) => void) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const seed = readJsonSeed();
  mutator(seed);
  fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2));
}

export async function addLibraryItem(input: { course: string; category: string; title: string; by?: string; url: string }) {
  const item = {
    id: `lib_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    course: input.course,
    category: input.category,
    title: input.title.trim(),
    by: String(input.by || '').trim(),
    url: input.url.trim(),
    date: new Date().toISOString().slice(0, 10),
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db.insert(libraryItems).values(item);
      const data = await getFullAppData();
      return { item, data };
    } catch (error) {
      console.error('Failed to add library item:', error);
      throw new Error('Failed to save library item.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.library = d.library || {};
    d.library[item.course] = d.library[item.course] || { lectures: [], slides: [], books: [], notes: [] };
    d.library[item.course][item.category] = d.library[item.course][item.category] || [];
    d.library[item.course][item.category].unshift(item);
  });
  return { item, data: await getFullAppData() };
}

export async function removeLibraryItem(input: { course: string; category: string; id?: string; index?: number }) {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const rows = await db
        .select()
        .from(libraryItems)
        .where(eq(libraryItems.course, input.course))
        .orderBy(desc(libraryItems.createdAt));
      const filtered = rows.filter((r) => r.category === input.category);
      const target = input.id ? filtered.find((r) => r.id === input.id) : filtered[Number(input.index)];
      if (!target) return null;
      await db.delete(libraryItems).where(eq(libraryItems.id, target.id));
      await deleteStoredFileByUrl(target.url);
      return await getFullAppData();
    } catch (error) {
      console.error('Failed to remove library item:', error);
      throw new Error('Failed to delete library item.', { cause: error });
    }
  }

  let removedUrl = '';
  let found = false;
  mutateJsonDb((d) => {
    const list = d.library?.[input.course]?.[input.category];
    if (!Array.isArray(list)) return;
    const idx = input.id ? list.findIndex((x: any) => x.id === input.id) : Number(input.index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= list.length) return;
    const [removed] = list.splice(idx, 1);
    removedUrl = removed?.url || '';
    found = true;
  });
  if (!found) return null;
  await deleteStoredFileByUrl(removedUrl);
  return await getFullAppData();
}

export async function updateRoutine(input: { title?: string; period?: string; note?: string; slots: any[] }) {
  const cleanSlots: Array<[number, string, string, string, 'T' | 'L']> = input.slots
    .filter((s) => Array.isArray(s) && s.length >= 5)
    .map((s): [number, string, string, string, 'T' | 'L'] => [
      Math.max(0, Math.min(4, Number(s[0]) || 0)),
      String(s[1] || '09:00').trim(),
      String(s[2] || '09:50').trim(),
      String(s[3] || '').trim(),
      s[4] === 'L' ? 'L' : 'T',
    ])
    .filter((s) => Boolean(s[3]));

  const title = String(input.title || 'ক্লাস রুটিন').trim();
  const period = String(input.period || '').trim();
  const note = String(input.note || '').trim();

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db
        .insert(routineConfig)
        .values({ id: 1, title, period, note, slotsJson: cleanSlots, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: routineConfig.id,
          set: { title, period, note, slotsJson: cleanSlots, updatedAt: new Date() },
        });
      return await getFullAppData();
    } catch (error) {
      console.error('Failed updating routine:', error);
      throw new Error('Failed to save class routine.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.routine = { title, period, note, slots: cleanSlots };
  });
  return await getFullAppData();
}

export async function addNoticeItem(input: { title?: string; text: string; cat?: string; type?: string; pinned?: boolean; link?: string; until?: string }) {
  const payload = {
    type: ['info', 'new', 'warn'].includes(String(input.type)) ? String(input.type) : 'info',
    pinned: Boolean(input.pinned),
    cat: String(input.cat || 'সাধারণ').trim(),
    date: new Date().toISOString().slice(0, 10),
    title: String(input.title || '').trim(),
    text: String(input.text).trim(),
    link: input.link ? String(input.link).trim() : null,
    until: input.until ? String(input.until).trim() : null,
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const [inserted] = await db.insert(notices).values(payload).returning();
      const data = await getFullAppData();
      return { notice: inserted, data };
    } catch (error) {
      console.error('Failed creating notice:', error);
      throw new Error('Failed to save notice.', { cause: error });
    }
  }

  let created: any = null;
  mutateJsonDb((d) => {
    d.notices = Array.isArray(d.notices) ? d.notices : [];
    const maxId = d.notices.reduce((m: number, n: any) => Math.max(m, Number(n.id) || 0), 0);
    created = { id: maxId + 1, ...payload };
    d.notices.unshift(created);
  });
  return { notice: created, data: await getFullAppData() };
}

export async function removeNoticeItem(id: number): Promise<any | null> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db.delete(notices).where(eq(notices.id, id)).returning();
      if (deleted.length === 0) return null;
      return await getFullAppData();
    } catch (error) {
      console.error('Failed deleting notice:', error);
      throw new Error('Failed to delete notice.', { cause: error });
    }
  }

  let removed = false;
  mutateJsonDb((d) => {
    const before = (d.notices || []).length;
    d.notices = (d.notices || []).filter((n: any) => Number(n.id) !== id);
    removed = d.notices.length < before;
  });
  if (!removed) return null;
  return await getFullAppData();
}

export async function addQuestionPaper(input: {
  courseCode: string;
  courseId: string;
  year: number;
  examType: 'F' | 'T';
  label: string;
  totalMarks: number;
  note?: string;
  questions: string[];
  answers?: string[];
  attachmentUrl?: string;
}) {
  const row = {
    id: `qp_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    courseCode: input.courseCode.trim(),
    courseId: input.courseId.trim(),
    year: Number(input.year) || new Date().getFullYear(),
    examType: input.examType === 'T' ? 'T' : 'F',
    label: input.label.trim(),
    totalMarks: Math.max(0, Number(input.totalMarks) || 0),
    note: String(input.note || '').trim(),
    questionsJson: Array.isArray(input.questions) ? input.questions.filter(Boolean) : [],
    answersJson: Array.isArray(input.answers) ? input.answers : [],
    attachmentUrl: input.attachmentUrl ? input.attachmentUrl.trim() : null,
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db.insert(questionPapers).values(row);
      return { paper: row, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed saving question paper:', error);
      throw new Error('Failed to save question paper.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.papers = Array.isArray(d.papers) ? d.papers : [];
    d.papers.unshift({
      id: row.id,
      c: row.courseId,
      code: row.courseCode,
      y: row.year,
      t: row.examType,
      l: row.label,
      total: row.totalMarks,
      note: row.note,
      q: row.questionsJson,
      a: row.answersJson,
      ...(row.attachmentUrl ? { url: row.attachmentUrl } : {}),
    });
  });
  return { paper: row, data: await getFullAppData() };
}

export async function removeQuestionPaper(id: string): Promise<any | null> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db.delete(questionPapers).where(eq(questionPapers.id, id)).returning();
      if (deleted.length === 0) return null;
      await deleteStoredFileByUrl(deleted[0].attachmentUrl);
      return await getFullAppData();
    } catch (error) {
      console.error('Failed deleting question paper:', error);
      throw new Error('Failed to delete question paper.', { cause: error });
    }
  }

  let removedUrl = '';
  let found = false;
  mutateJsonDb((d) => {
    const idx = (d.papers || []).findIndex((p: any) => String(p.id) === id);
    if (idx === -1) return;
    removedUrl = d.papers[idx].url || '';
    d.papers.splice(idx, 1);
    found = true;
  });
  if (!found) return null;
  await deleteStoredFileByUrl(removedUrl);
  return await getFullAppData();
}

export async function addGalleryPhoto(input: { url: string; category: string; caption: string; width?: number; height?: number }) {
  const row = {
    id: `gal_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    url: input.url.trim(),
    width: Number(input.width) || 1200,
    height: Number(input.height) || 900,
    category: input.category.trim() || 'ব্যাচ',
    caption: input.caption.trim() || 'GENESIS 22',
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db.insert(galleryPhotos).values(row);
      return { photo: row, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed saving gallery photo:', error);
      throw new Error('Failed to save gallery photo.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.gallery = Array.isArray(d.gallery) ? d.gallery : [];
    d.gallery.unshift({ id: row.id, url: row.url, w: row.width, h: row.height, k: row.category, t: row.caption });
  });
  return { photo: row, data: await getFullAppData() };
}

export async function removeGalleryPhoto(id: string): Promise<any | null> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db.delete(galleryPhotos).where(eq(galleryPhotos.id, id)).returning();
      if (deleted.length === 0) return null;
      await deleteStoredFileByUrl(deleted[0].url);
      return await getFullAppData();
    } catch (error) {
      console.error('Failed deleting gallery photo:', error);
      throw new Error('Failed to delete gallery photo.', { cause: error });
    }
  }

  let removedUrl = '';
  let found = false;
  mutateJsonDb((d) => {
    const idx = (d.gallery || []).findIndex((g: any) => String(g.id) === id);
    if (idx === -1) return;
    removedUrl = d.gallery[idx].url || '';
    d.gallery.splice(idx, 1);
    found = true;
  });
  if (!found) return null;
  await deleteStoredFileByUrl(removedUrl);
  return await getFullAppData();
}

export async function addVirtualLab(input: {
  title: string;
  courseCode?: string;
  summary: string;
  protocol?: string;
  objectives?: string[];
  materials?: string[];
  attachmentUrl?: string;
}) {
  const row = {
    id: `vlab_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    title: input.title.trim(),
    courseCode: String(input.courseCode || '').trim(),
    summary: input.summary.trim(),
    protocol: String(input.protocol || '').trim(),
    objectivesJson: Array.isArray(input.objectives) ? input.objectives.filter(Boolean) : [],
    materialsJson: Array.isArray(input.materials) ? input.materials.filter(Boolean) : [],
    attachmentUrl: input.attachmentUrl ? input.attachmentUrl.trim() : null,
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db.insert(virtualLabs).values(row);
      return { lab: row, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed adding virtual lab:', error);
      throw new Error('Failed to save virtual lab experiment.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.virtualLabs = Array.isArray(d.virtualLabs) ? d.virtualLabs : [];
    d.virtualLabs.unshift({
      id: row.id,
      title: row.title,
      courseCode: row.courseCode,
      summary: row.summary,
      protocol: row.protocol,
      objectives: row.objectivesJson,
      materials: row.materialsJson,
      ...(row.attachmentUrl ? { attachmentUrl: row.attachmentUrl } : {}),
    });
  });
  return { lab: row, data: await getFullAppData() };
}

export async function removeVirtualLab(id: string): Promise<any | null> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db.delete(virtualLabs).where(eq(virtualLabs.id, id)).returning();
      if (deleted.length === 0) return null;
      await deleteStoredFileByUrl(deleted[0].attachmentUrl);
      return await getFullAppData();
    } catch (error) {
      console.error('Failed deleting virtual lab:', error);
      throw new Error('Failed to delete virtual lab experiment.', { cause: error });
    }
  }

  let removedUrl = '';
  let found = false;
  mutateJsonDb((d) => {
    const idx = (d.virtualLabs || []).findIndex((v: any) => String(v.id) === id);
    if (idx === -1) return;
    removedUrl = d.virtualLabs[idx].attachmentUrl || '';
    d.virtualLabs.splice(idx, 1);
    found = true;
  });
  if (!found) return null;
  await deleteStoredFileByUrl(removedUrl);
  return await getFullAppData();
}

export async function updateCommunityLinks(links: Array<{ id: string; section: string; title: string; description: string; url: string; buttonLabel: string }>) {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      for (let i = 0; i < links.length; i++) {
        const l = links[i];
        await db
          .insert(communityLinks)
          .values({
            id: l.id,
            section: l.section,
            title: l.title,
            description: l.description,
            url: String(l.url || '').trim(),
            buttonLabel: l.buttonLabel,
            sortOrder: i + 1,
          })
          .onConflictDoUpdate({
            target: communityLinks.id,
            set: {
              title: l.title,
              description: l.description,
              url: String(l.url || '').trim(),
              buttonLabel: l.buttonLabel,
              sortOrder: i + 1,
            },
          });
      }
      return await getFullAppData();
    } catch (error) {
      console.error('Failed updating community links:', error);
      throw new Error('Failed to save community links.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.communityLinks = links;
  });
  return await getFullAppData();
}

export async function listUsers() {
  if (!isSqlConfigured()) return [];
  try {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  } catch (error) {
    console.error('Failed listing users:', error);
    throw new Error('Failed to load user list.', { cause: error });
  }
}

export async function setUserRole(uid: string, role: 'admin' | 'student') {
  if (!isSqlConfigured()) return null;
  try {
    const updated = await db
      .update(users)
      .set({ role })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] || null;
  } catch (error) {
    console.error('Failed updating user role:', error);
    throw new Error('Failed to update user role.', { cause: error });
  }
}

/* ---------- Batch Funds CRUD ---------- */
export async function updateFundConfig(input: {
  fundTitle?: string;
  semesterLabel?: string;
  totalBatchTarget?: number;
  targetPerStudent?: number;
  bkashNumber?: string;
  bkashType?: string;
  bkashQrUrl?: string;
  nagadNumber?: string;
  nagadType?: string;
  nagadQrUrl?: string;
  paymentNote?: string;
}) {
  const payload = {
    fundTitle: String(input.fundTitle || DEFAULT_FUND_CONFIG.fundTitle).trim().slice(0, 120),
    semesterLabel: String(input.semesterLabel || '').trim().slice(0, 120),
    totalBatchTarget: Math.max(0, Math.round(Number(input.totalBatchTarget) || 0)),
    targetPerStudent: Math.max(0, Math.round(Number(input.targetPerStudent) || 0)),
    bkashNumber: String(input.bkashNumber || '').trim().slice(0, 40),
    bkashType: ['Personal', 'Merchant', 'Agent'].includes(String(input.bkashType)) ? String(input.bkashType) : 'Personal',
    bkashQrUrl: String(input.bkashQrUrl || '').trim().slice(0, 500),
    nagadNumber: String(input.nagadNumber || '').trim().slice(0, 40),
    nagadType: ['Personal', 'Merchant', 'Agent'].includes(String(input.nagadType)) ? String(input.nagadType) : 'Personal',
    nagadQrUrl: String(input.nagadQrUrl || '').trim().slice(0, 500),
    paymentNote: String(input.paymentNote || '').trim().slice(0, 400),
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db
        .insert(batchFundConfig)
        .values({ id: 1, ...payload, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: batchFundConfig.id,
          set: { ...payload, updatedAt: new Date() },
        });
      return { config: payload, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed updating batch fund config:', error);
      throw new Error('Failed to save batch fund settings.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.funds = d.funds || { config: { ...DEFAULT_FUND_CONFIG }, contributions: [], expenses: [] };
    d.funds.config = payload;
  });
  return { config: payload, data: await getFullAppData() };
}

export async function addFundContribution(input: {
  regNo: string;
  studentName: string;
  amount: number;
  method?: string;
  trxId?: string;
  paidDate?: string;
  note?: string;
}) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('জমার পরিমাণ ০ টাকার বেশি হতে হবে');
  }
  const row = {
    id: `fc_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    regNo: String(input.regNo || '').trim().slice(0, 32),
    studentName: String(input.studentName || '').trim().slice(0, 140),
    amount,
    method: String(input.method || 'bKash').trim().slice(0, 32) || 'bKash',
    trxId: String(input.trxId || '').trim().slice(0, 64),
    paidDate: String(input.paidDate || new Date().toISOString().slice(0, 10)).trim().slice(0, 20),
    note: String(input.note || '').trim().slice(0, 240),
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db.insert(batchFundContributions).values(row);
      return { contribution: row, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed adding batch fund contribution:', error);
      throw new Error('Failed to save student deposit.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.funds = d.funds || { config: { ...DEFAULT_FUND_CONFIG }, contributions: [], expenses: [] };
    d.funds.contributions = Array.isArray(d.funds.contributions) ? d.funds.contributions : [];
    d.funds.contributions.unshift(row);
  });
  return { contribution: row, data: await getFullAppData() };
}

export async function updateFundContribution(
  id: string,
  input: {
    regNo?: string;
    studentName?: string;
    amount: number;
    method?: string;
    trxId?: string;
    paidDate?: string;
    note?: string;
  }
) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('জমার পরিমাণ ০ টাকার বেশি হতে হবে');
  }

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const existing = await db.select().from(batchFundContributions).where(eq(batchFundContributions.id, id)).limit(1);
      if (existing.length === 0) return null;
      const cur = existing[0];
      const next = {
        regNo: input.regNo !== undefined ? String(input.regNo).trim().slice(0, 32) : cur.regNo,
        studentName: input.studentName !== undefined ? String(input.studentName).trim().slice(0, 140) : cur.studentName,
        amount,
        method: input.method !== undefined ? String(input.method).trim().slice(0, 32) || 'bKash' : cur.method,
        trxId: input.trxId !== undefined ? String(input.trxId).trim().slice(0, 64) : cur.trxId,
        paidDate: input.paidDate !== undefined ? String(input.paidDate).trim().slice(0, 20) : cur.paidDate,
        note: input.note !== undefined ? String(input.note).trim().slice(0, 240) : cur.note,
      };
      const [updated] = await db
        .update(batchFundContributions)
        .set(next)
        .where(eq(batchFundContributions.id, id))
        .returning();
      return { contribution: updated, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed updating batch fund contribution:', error);
      throw new Error('Failed to update student deposit.', { cause: error });
    }
  }

  let updatedRow: any = null;
  mutateJsonDb((d) => {
    const list = d.funds?.contributions;
    if (!Array.isArray(list)) return;
    const item = list.find((x: any) => x.id === id);
    if (!item) return;
    if (input.regNo !== undefined) item.regNo = String(input.regNo).trim().slice(0, 32);
    if (input.studentName !== undefined) item.studentName = String(input.studentName).trim().slice(0, 140);
    item.amount = amount;
    if (input.method !== undefined) item.method = String(input.method).trim().slice(0, 32) || 'bKash';
    if (input.trxId !== undefined) item.trxId = String(input.trxId).trim().slice(0, 64);
    if (input.paidDate !== undefined) item.paidDate = String(input.paidDate).trim().slice(0, 20);
    if (input.note !== undefined) item.note = String(input.note).trim().slice(0, 240);
    updatedRow = item;
  });
  if (!updatedRow) return null;
  return { contribution: updatedRow, data: await getFullAppData() };
}

export async function removeFundContribution(id: string): Promise<any | null> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db.delete(batchFundContributions).where(eq(batchFundContributions.id, id)).returning();
      if (deleted.length === 0) return null;
      return await getFullAppData();
    } catch (error) {
      console.error('Failed deleting batch fund contribution:', error);
      throw new Error('Failed to delete student deposit.', { cause: error });
    }
  }

  let found = false;
  mutateJsonDb((d) => {
    const list = d.funds?.contributions;
    if (!Array.isArray(list)) return;
    const idx = list.findIndex((x: any) => x.id === id);
    if (idx === -1) return;
    list.splice(idx, 1);
    found = true;
  });
  if (!found) return null;
  return await getFullAppData();
}

export async function addFundExpense(input: {
  title: string;
  category?: string;
  amount: number;
  spentDate?: string;
  spentBy?: string;
  note?: string;
  receiptUrl?: string;
}) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('খরচের পরিমাণ ০ টাকার বেশি হতে হবে');
  }
  const title = String(input.title || '').trim().slice(0, 180);
  if (!title) {
    throw new Error('কোন কাজে খরচ হয়েছে তা লিখুন');
  }
  const row = {
    id: `fx_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    title,
    category: String(input.category || 'একাডেমিক ও ল্যাব').trim().slice(0, 60) || 'একাডেমিক ও ল্যাব',
    amount,
    spentDate: String(input.spentDate || new Date().toISOString().slice(0, 10)).trim().slice(0, 20),
    spentBy: String(input.spentBy || '').trim().slice(0, 100),
    note: String(input.note || '').trim().slice(0, 240),
    receiptUrl: input.receiptUrl ? String(input.receiptUrl).trim().slice(0, 500) : null,
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      await db.insert(batchFundExpenses).values(row);
      return { expense: row, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed adding batch fund expense:', error);
      throw new Error('Failed to save expense.', { cause: error });
    }
  }

  mutateJsonDb((d) => {
    d.funds = d.funds || { config: { ...DEFAULT_FUND_CONFIG }, contributions: [], expenses: [] };
    d.funds.expenses = Array.isArray(d.funds.expenses) ? d.funds.expenses : [];
    d.funds.expenses.unshift({
      id: row.id,
      title: row.title,
      category: row.category,
      amount: row.amount,
      spentDate: row.spentDate,
      spentBy: row.spentBy,
      note: row.note,
      ...(row.receiptUrl ? { receiptUrl: row.receiptUrl } : {}),
    });
  });
  return { expense: row, data: await getFullAppData() };
}

export async function updateFundExpense(
  id: string,
  input: {
    title: string;
    category?: string;
    amount: number;
    spentDate?: string;
    spentBy?: string;
    note?: string;
    receiptUrl?: string | null;
  }
) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('খরচের পরিমাণ ০ টাকার বেশি হতে হবে');
  }
  const title = String(input.title || '').trim().slice(0, 180);
  if (!title) {
    throw new Error('কোন কাজে খরচ হয়েছে তা লিখুন');
  }

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const existing = await db.select().from(batchFundExpenses).where(eq(batchFundExpenses.id, id)).limit(1);
      if (existing.length === 0) return null;
      const cur = existing[0];
      const next = {
        title,
        category: input.category !== undefined ? String(input.category).trim().slice(0, 60) || 'একাডেমিক ও ল্যাব' : cur.category,
        amount,
        spentDate: input.spentDate !== undefined ? String(input.spentDate).trim().slice(0, 20) : cur.spentDate,
        spentBy: input.spentBy !== undefined ? String(input.spentBy).trim().slice(0, 100) : cur.spentBy,
        note: input.note !== undefined ? String(input.note).trim().slice(0, 240) : cur.note,
        receiptUrl:
          input.receiptUrl === undefined
            ? cur.receiptUrl
            : input.receiptUrl
              ? String(input.receiptUrl).trim().slice(0, 500)
              : null,
      };
      if (cur.receiptUrl && next.receiptUrl !== cur.receiptUrl) {
        await deleteStoredFileByUrl(cur.receiptUrl);
      }
      const [updated] = await db
        .update(batchFundExpenses)
        .set(next)
        .where(eq(batchFundExpenses.id, id))
        .returning();
      return { expense: updated, data: await getFullAppData() };
    } catch (error) {
      console.error('Failed updating batch fund expense:', error);
      throw new Error('Failed to update expense.', { cause: error });
    }
  }

  let oldUrl = '';
  let updatedRow: any = null;
  mutateJsonDb((d) => {
    const list = d.funds?.expenses;
    if (!Array.isArray(list)) return;
    const item = list.find((x: any) => x.id === id);
    if (!item) return;
    oldUrl = item.receiptUrl || '';
    item.title = title;
    if (input.category !== undefined) item.category = String(input.category).trim().slice(0, 60) || 'একাডেমিক ও ল্যাব';
    item.amount = amount;
    if (input.spentDate !== undefined) item.spentDate = String(input.spentDate).trim().slice(0, 20);
    if (input.spentBy !== undefined) item.spentBy = String(input.spentBy).trim().slice(0, 100);
    if (input.note !== undefined) item.note = String(input.note).trim().slice(0, 240);
    if (input.receiptUrl !== undefined) {
      if (input.receiptUrl) item.receiptUrl = String(input.receiptUrl).trim().slice(0, 500);
      else delete item.receiptUrl;
    }
    updatedRow = item;
  });
  if (!updatedRow) return null;
  if (oldUrl && updatedRow.receiptUrl !== oldUrl) await deleteStoredFileByUrl(oldUrl);
  return { expense: updatedRow, data: await getFullAppData() };
}

export async function removeFundExpense(id: string): Promise<any | null> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db.delete(batchFundExpenses).where(eq(batchFundExpenses.id, id)).returning();
      if (deleted.length === 0) return null;
      await deleteStoredFileByUrl(deleted[0].receiptUrl);
      return await getFullAppData();
    } catch (error) {
      console.error('Failed deleting batch fund expense:', error);
      throw new Error('Failed to delete expense.', { cause: error });
    }
  }

  let removedUrl = '';
  let found = false;
  mutateJsonDb((d) => {
    const list = d.funds?.expenses;
    if (!Array.isArray(list)) return;
    const idx = list.findIndex((x: any) => x.id === id);
    if (idx === -1) return;
    removedUrl = list[idx].receiptUrl || '';
    list.splice(idx, 1);
    found = true;
  });
  if (!found) return null;
  await deleteStoredFileByUrl(removedUrl);
  return await getFullAppData();
}

/* ---------- Community Submissions (Feedback, Lost & Found, Notes/PDF) ---------- */
export async function addCommunitySubmission(input: {
  kind: 'feedback' | 'lost_found' | 'notes';
  senderName?: string;
  regNo?: string;
  mobile?: string;
  title?: string;
  course?: string;
  location?: string;
  eventDate?: string;
  message: string;
  attachmentUrl?: string | null;
}) {
  const row = {
    id: `sub_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    kind: input.kind,
    senderName: String(input.senderName || '').trim().slice(0, 140),
    regNo: String(input.regNo || '').trim().slice(0, 32),
    mobile: String(input.mobile || '').trim().slice(0, 32),
    title: String(input.title || '').trim().slice(0, 180),
    course: String(input.course || '').trim().slice(0, 120),
    location: String(input.location || '').trim().slice(0, 140),
    eventDate: String(input.eventDate || '').trim().slice(0, 64),
    message: String(input.message || '').trim().slice(0, 2500),
    attachmentUrl: input.attachmentUrl ? String(input.attachmentUrl).trim().slice(0, 500) : null,
    status: 'pending' as const,
  };

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const [inserted] = await db.insert(communitySubmissions).values(row).returning();
      return inserted;
    } catch (error) {
      console.error('Failed saving community submission to PostgreSQL:', error);
      throw new Error('জমা সংরক্ষণ করা যায়নি।', { cause: error });
    }
  }

  const saved = { ...row, createdAt: new Date().toISOString() };
  mutateJsonDb((d) => {
    d.communitySubmissions = Array.isArray(d.communitySubmissions) ? d.communitySubmissions : [];
    d.communitySubmissions.unshift(saved);
  });
  return saved;
}

export async function listCommunitySubmissions() {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      return await db
        .select()
        .from(communitySubmissions)
        .orderBy(desc(communitySubmissions.createdAt));
    } catch (error) {
      console.error('Failed listing community submissions:', error);
      throw new Error('ইনবক্স তথ্য লোড করা যায়নি।', { cause: error });
    }
  }
  const seed = readJsonSeed();
  return Array.isArray(seed.communitySubmissions) ? seed.communitySubmissions : [];
}

export async function updateCommunitySubmissionStatus(id: string, status: 'pending' | 'resolved') {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const updated = await db
        .update(communitySubmissions)
        .set({ status })
        .where(eq(communitySubmissions.id, id))
        .returning();
      return updated[0] || null;
    } catch (error) {
      console.error('Failed updating community submission status:', error);
      throw new Error('স্ট্যাটাস আপডেট করা যায়নি।', { cause: error });
    }
  }

  let found: any = null;
  mutateJsonDb((d) => {
    const list = Array.isArray(d.communitySubmissions) ? d.communitySubmissions : [];
    const item = list.find((x: any) => x.id === id);
    if (!item) return;
    item.status = status;
    found = item;
  });
  return found;
}

export async function removeCommunitySubmission(id: string): Promise<boolean> {
  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      const deleted = await db
        .delete(communitySubmissions)
        .where(eq(communitySubmissions.id, id))
        .returning();
      if (deleted.length === 0) return false;
      await deleteStoredFileByUrl(deleted[0].attachmentUrl);
      return true;
    } catch (error) {
      console.error('Failed deleting community submission:', error);
      throw new Error('জমা মুছে ফেলা যায়নি।', { cause: error });
    }
  }

  let removedUrl = '';
  let found = false;
  mutateJsonDb((d) => {
    const list = Array.isArray(d.communitySubmissions) ? d.communitySubmissions : [];
    const idx = list.findIndex((x: any) => x.id === id);
    if (idx === -1) return;
    removedUrl = list[idx].attachmentUrl || '';
    list.splice(idx, 1);
    found = true;
  });
  if (!found) return false;
  await deleteStoredFileByUrl(removedUrl);
  return true;
}

/* ---------- SUST Bus Live Features (Check-ins, Lost & Found, Votes, Admin Banner) ---------- */
const DEFAULT_BUS_NOTICE = {
  active: false,
  mode: 'normal',
  bannerTitle: '',
  bannerText: '',
  specialTripNote: '',
  updatedAt: null as string | null,
};

export async function getBusLiveState() {
  const cutoff30m = new Date(Date.now() - 30 * 60 * 1000);
  const cutoff6h = new Date(Date.now() - 6 * 60 * 60 * 1000);

  if (isSqlConfigured()) {
    try {
      await ensureSqlSeeded();
      // Opportunistically clean check-ins older than 6 hours
      await db.delete(busCheckins).where(lt(busCheckins.createdAt, cutoff6h)).catch(() => {});

      const [checkins, lostFound, votes, noticeRows] = await Promise.all([
        db
          .select()
          .from(busCheckins)
          .where(gt(busCheckins.createdAt, cutoff30m))
          .orderBy(desc(busCheckins.createdAt))
          .limit(60),
        db
          .select()
          .from(busLostFound)
          .orderBy(desc(busLostFound.createdAt))
          .limit(30),
        db
          .select()
          .from(busOntimeVotes)
          .orderBy(desc(busOntimeVotes.createdAt))
          .limit(1000),
        db.select().from(busNoticeConfig).where(eq(busNoticeConfig.id, 1)).limit(1),
      ]);

      const voteStats: Record<string, { onTime: number; total: number; pct: number }> = {};
      for (const v of votes) {
        const cur = voteStats[v.tripId] || { onTime: 0, total: 0, pct: 0 };
        cur.total += 1;
        if (v.isOnTime) cur.onTime += 1;
        cur.pct = Math.round((cur.onTime / cur.total) * 100);
        voteStats[v.tripId] = cur;
      }

      const n = noticeRows[0];
      const notice = n
        ? {
            active: Boolean(n.active),
            mode: n.mode || 'normal',
            bannerTitle: n.bannerTitle || '',
            bannerText: n.bannerText || '',
            specialTripNote: n.specialTripNote || '',
            updatedAt: n.updatedAt ? n.updatedAt.toISOString() : null,
          }
        : DEFAULT_BUS_NOTICE;

      return {
        checkins: checkins.map((c) => ({
          id: c.id,
          tripId: c.tripId,
          stopKey: c.stopKey,
          crowdLevel: c.crowdLevel,
          statusNote: c.statusNote,
          reporterName: c.reporterName,
          createdAt: c.createdAt.toISOString(),
        })),
        lostFound: lostFound.map((lf) => ({
          id: lf.id,
          kind: lf.kind,
          busNumber: lf.busNumber,
          tripTime: lf.tripTime,
          itemTitle: lf.itemTitle,
          details: lf.details,
          contactInfo: lf.contactInfo,
          resolved: Boolean(lf.resolved),
          createdAt: lf.createdAt.toISOString(),
        })),
        voteStats,
        notice,
      };
    } catch (error) {
      console.error('Failed reading live bus state:', error);
      throw new Error('বাসের লাইভ তথ্য লোড করা যায়নি।', { cause: error });
    }
  }

  const seed = readJsonSeed();
  const minTs = Date.now() - 30 * 60 * 1000;
  const checkins = (Array.isArray(seed.busCheckins) ? seed.busCheckins : []).filter(
    (c: any) => new Date(c.createdAt).getTime() > minTs
  );
  const lostFound = Array.isArray(seed.busLostFound) ? seed.busLostFound.slice(0, 30) : [];
  const votes = Array.isArray(seed.busOntimeVotes) ? seed.busOntimeVotes : [];
  const voteStats: Record<string, { onTime: number; total: number; pct: number }> = {};
  for (const v of votes) {
    const cur = voteStats[v.tripId] || { onTime: 0, total: 0, pct: 0 };
    cur.total += 1;
    if (v.isOnTime) cur.onTime += 1;
    cur.pct = Math.round((cur.onTime / cur.total) * 100);
    voteStats[v.tripId] = cur;
  }
  return {
    checkins,
    lostFound,
    voteStats,
    notice: seed.busNotice || DEFAULT_BUS_NOTICE,
  };
}

export async function addBusCheckin(input: {
  tripId: string;
  stopKey: string;
  crowdLevel: 'seats' | 'standing' | 'full';
  statusNote: 'ontime' | 'delay5' | 'delay10';
  reporterName?: string;
}) {
  const row = {
    id: `bc_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    tripId: String(input.tripId).trim().slice(0, 48),
    stopKey: String(input.stopKey).trim().slice(0, 64),
    crowdLevel: input.crowdLevel,
    statusNote: input.statusNote,
    reporterName: String(input.reporterName || '').trim().slice(0, 60),
  };

  if (isSqlConfigured()) {
    await ensureSqlSeeded();
    const [inserted] = await db.insert(busCheckins).values(row).returning();
    return {
      ...inserted,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  const saved = { ...row, createdAt: new Date().toISOString() };
  mutateJsonDb((d) => {
    d.busCheckins = Array.isArray(d.busCheckins) ? d.busCheckins : [];
    d.busCheckins.unshift(saved);
    d.busCheckins = d.busCheckins.slice(0, 60);
  });
  return saved;
}

export async function addBusLostFound(input: {
  kind: 'lost' | 'found';
  busNumber?: string;
  tripTime?: string;
  itemTitle: string;
  details?: string;
  contactInfo?: string;
}) {
  const row = {
    id: `blf_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    kind: input.kind === 'found' ? 'found' : 'lost',
    busNumber: String(input.busNumber || '').trim().slice(0, 80),
    tripTime: String(input.tripTime || '').trim().slice(0, 60),
    itemTitle: String(input.itemTitle || '').trim().slice(0, 140),
    details: String(input.details || '').trim().slice(0, 500),
    contactInfo: String(input.contactInfo || '').trim().slice(0, 100),
    resolved: false,
  };

  if (isSqlConfigured()) {
    await ensureSqlSeeded();
    const [inserted] = await db.insert(busLostFound).values(row).returning();
    return {
      ...inserted,
      createdAt: inserted.createdAt.toISOString(),
    };
  }

  const saved = { ...row, createdAt: new Date().toISOString() };
  mutateJsonDb((d) => {
    d.busLostFound = Array.isArray(d.busLostFound) ? d.busLostFound : [];
    d.busLostFound.unshift(saved);
    d.busLostFound = d.busLostFound.slice(0, 50);
  });
  return saved;
}

export async function updateBusLostFoundStatus(id: string, resolved: boolean) {
  if (isSqlConfigured()) {
    await ensureSqlSeeded();
    const updated = await db
      .update(busLostFound)
      .set({ resolved })
      .where(eq(busLostFound.id, id))
      .returning();
    if (!updated[0]) return null;
    return { ...updated[0], createdAt: updated[0].createdAt.toISOString() };
  }

  let found: any = null;
  mutateJsonDb((d) => {
    const list = Array.isArray(d.busLostFound) ? d.busLostFound : [];
    const item = list.find((x: any) => x.id === id);
    if (item) {
      item.resolved = resolved;
      found = item;
    }
  });
  return found;
}

export async function removeBusLostFound(id: string): Promise<boolean> {
  if (isSqlConfigured()) {
    await ensureSqlSeeded();
    const deleted = await db.delete(busLostFound).where(eq(busLostFound.id, id)).returning();
    return deleted.length > 0;
  }

  let found = false;
  mutateJsonDb((d) => {
    const list = Array.isArray(d.busLostFound) ? d.busLostFound : [];
    const idx = list.findIndex((x: any) => x.id === id);
    if (idx !== -1) {
      list.splice(idx, 1);
      found = true;
    }
  });
  return found;
}

export async function addBusOntimeVote(tripId: string, isOnTime: boolean) {
  const row = {
    id: `bv_${Date.now().toString(36)}${crypto.randomBytes(2).toString('hex')}`,
    tripId: String(tripId).trim().slice(0, 48),
    isOnTime: Boolean(isOnTime),
  };

  if (isSqlConfigured()) {
    await ensureSqlSeeded();
    await db.insert(busOntimeVotes).values(row);
    const rows = await db
      .select()
      .from(busOntimeVotes)
      .where(eq(busOntimeVotes.tripId, row.tripId));
    const total = rows.length;
    const onTime = rows.filter((r) => r.isOnTime).length;
    return {
      tripId: row.tripId,
      onTime,
      total,
      pct: total ? Math.round((onTime / total) * 100) : 0,
    };
  }

  let summary = { tripId: row.tripId, onTime: 0, total: 0, pct: 0 };
  mutateJsonDb((d) => {
    d.busOntimeVotes = Array.isArray(d.busOntimeVotes) ? d.busOntimeVotes : [];
    d.busOntimeVotes.push({ ...row, createdAt: new Date().toISOString() });
    const rows = d.busOntimeVotes.filter((r: any) => r.tripId === row.tripId);
    const total = rows.length;
    const onTime = rows.filter((r: any) => r.isOnTime).length;
    summary = { tripId: row.tripId, onTime, total, pct: total ? Math.round((onTime / total) * 100) : 0 };
  });
  return summary;
}

export async function updateBusNoticeConfig(input: {
  active: boolean;
  mode: string;
  bannerTitle?: string;
  bannerText?: string;
  specialTripNote?: string;
}) {
  const allowedModes = new Set(['normal', 'holiday', 'exam', 'emergency']);
  const mode = allowedModes.has(String(input.mode)) ? String(input.mode) : 'normal';
  const payload = {
    id: 1,
    active: Boolean(input.active),
    mode,
    bannerTitle: String(input.bannerTitle || '').trim().slice(0, 160),
    bannerText: String(input.bannerText || '').trim().slice(0, 600),
    specialTripNote: String(input.specialTripNote || '').trim().slice(0, 260),
    updatedAt: new Date(),
  };

  if (isSqlConfigured()) {
    await ensureSqlSeeded();
    const existing = await db.select().from(busNoticeConfig).where(eq(busNoticeConfig.id, 1)).limit(1);
    if (existing.length === 0) {
      await db.insert(busNoticeConfig).values(payload);
    } else {
      await db.update(busNoticeConfig).set(payload).where(eq(busNoticeConfig.id, 1));
    }
    return {
      ...payload,
      updatedAt: payload.updatedAt.toISOString(),
    };
  }

  const saved = { ...payload, updatedAt: payload.updatedAt.toISOString() };
  mutateJsonDb((d) => {
    d.busNotice = saved;
  });
  return saved;
}

