import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');
const WORKSPACES_FILE = path.join(DATA_DIR, 'student-workspaces.json');

export interface StudentWorkspaceRecord {
  uid: string;
  email: string;
  displayName: string;
  planner: {
    exams: any[];
    tasks: any[];
    att: Record<string, { p: number; t: number }>;
    focus: { date: string; count: number };
  };
  gpa: {
    grades: Record<string, number>;
    saved: Array<{ name: string; sgpa: number; pts: number; cr: number }>;
    target: { cgpa: string; nextCr: string };
  };
  scheduleNotes: Record<string, string>;
  updatedAt: string;
}

function readAll(): Record<string, StudentWorkspaceRecord> {
  if (!fs.existsSync(WORKSPACES_FILE)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(WORKSPACES_FILE, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function writeAll(map: Record<string, StudentWorkspaceRecord>) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${WORKSPACES_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(map, null, 2));
  fs.renameSync(tmp, WORKSPACES_FILE);
}

export function getStudentWorkspace(uid: string): StudentWorkspaceRecord | null {
  const all = readAll();
  return all[uid] || null;
}

export function saveStudentWorkspace(
  uid: string,
  meta: { email: string; displayName: string },
  raw: any
): StudentWorkspaceRecord {
  const pl = raw?.planner && typeof raw.planner === 'object' ? raw.planner : {};
  const gpa = raw?.gpa && typeof raw.gpa === 'object' ? raw.gpa : {};
  const notesRaw = raw?.scheduleNotes && typeof raw.scheduleNotes === 'object' ? raw.scheduleNotes : {};

  const exams = Array.isArray(pl.exams)
    ? pl.exams.slice(0, 100).filter((x: any) => x && typeof x === 'object' && typeof x.title === 'string')
    : [];
  const tasks = Array.isArray(pl.tasks)
    ? pl.tasks.slice(0, 200).filter((x: any) => x && typeof x === 'object' && typeof x.title === 'string')
    : [];

  const att: Record<string, { p: number; t: number }> = {};
  if (pl.att && typeof pl.att === 'object') {
    for (const [k, v] of Object.entries(pl.att).slice(0, 60)) {
      if (v && typeof v === 'object') {
        att[String(k).slice(0, 32)] = {
          p: Math.max(0, Number((v as any).p) || 0),
          t: Math.max(0, Number((v as any).t) || 0),
        };
      }
    }
  }

  const focus =
    pl.focus && typeof pl.focus === 'object'
      ? { date: String(pl.focus.date || '').slice(0, 20), count: Math.max(0, Number(pl.focus.count) || 0) }
      : { date: '', count: 0 };

  const grades: Record<string, number> = {};
  if (gpa.grades && typeof gpa.grades === 'object') {
    for (const [k, v] of Object.entries(gpa.grades).slice(0, 160)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        grades[String(k).slice(0, 64)] = v;
      }
    }
  }

  const saved = Array.isArray(gpa.saved)
    ? gpa.saved.slice(0, 16).filter((x: any) => x && typeof x === 'object' && typeof x.name === 'string')
    : [];

  const target =
    gpa.target && typeof gpa.target === 'object'
      ? {
          cgpa: String(gpa.target.cgpa || '3.50').slice(0, 10),
          nextCr: String(gpa.target.nextCr || '').slice(0, 10),
        }
      : { cgpa: '3.50', nextCr: '' };

  const scheduleNotes: Record<string, string> = {};
  for (const [k, v] of Object.entries(notesRaw).slice(0, 60)) {
    if (typeof v === 'string' && v.trim()) {
      scheduleNotes[String(k).slice(0, 32)] = v.trim().slice(0, 400);
    }
  }

  const record: StudentWorkspaceRecord = {
    uid,
    email: String(meta.email || '').slice(0, 200),
    displayName: String(meta.displayName || '').slice(0, 120),
    planner: { exams, tasks, att, focus },
    gpa: { grades, saved, target },
    scheduleNotes,
    updatedAt: new Date().toISOString(),
  };

  const all = readAll();
  all[uid] = record;
  writeAll(all);
  return record;
}
