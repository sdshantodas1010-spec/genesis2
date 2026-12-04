import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleAuthProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface StudentWorkspacePayload {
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
}

let currentUser: User | null = null;
let currentIdToken = '';
let unsubWorkspace: Unsubscribe | null = null;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let isApplyingRemote = false;
let hasCreatedRemoteDoc = false;
let syncStatus: 'idle' | 'syncing' | 'synced' | 'fallback' | 'error' = 'idle';
let lastSyncedAt = '';
let lastSyncError = '';

const listeners = new Set<(state: { user: User | null; token: string }) => void>();
const syncListeners = new Set<(state: ReturnType<typeof getSyncState>) => void>();

function notifySync() {
  const st = getSyncState();
  syncListeners.forEach((fn) => {
    try {
      fn(st);
    } catch (_) {}
  });
  try {
    window.dispatchEvent(new CustomEvent('geb:auth-sync', { detail: st }));
  } catch (_) {}
}

function readJsonLs<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed == null ? fallback : parsed;
  } catch (_) {
    return fallback;
  }
}

function sanitizeWorkspace(raw: any): StudentWorkspacePayload {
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

  return {
    planner: { exams, tasks, att, focus },
    gpa: { grades, saved, target },
    scheduleNotes,
  };
}

function buildLocalWorkspace(): StudentWorkspacePayload {
  const planner = readJsonLs('geb_planner_v1', { exams: [], att: {}, tasks: [], focus: { date: '', count: 0 } });
  const grades = readJsonLs('geb_grades', {});
  const saved = readJsonLs('geb_saved', []);
  const target = readJsonLs('geb_gpa_target', { cgpa: '3.50', nextCr: '' });
  const scheduleNotes = readJsonLs('geb_schedule_notes_v1', {});
  return sanitizeWorkspace({ planner, gpa: { grades, saved, target }, scheduleNotes });
}

function hasWorkspaceData(ws: StudentWorkspacePayload): boolean {
  return (
    ws.planner.exams.length > 0 ||
    ws.planner.tasks.length > 0 ||
    Object.keys(ws.planner.att).length > 0 ||
    ws.planner.focus.count > 0 ||
    Object.keys(ws.gpa.grades).length > 0 ||
    ws.gpa.saved.length > 0 ||
    Object.keys(ws.scheduleNotes).length > 0
  );
}

function applyRemoteWorkspace(raw: any) {
  const ws = sanitizeWorkspace(raw);
  isApplyingRemote = true;
  try {
    localStorage.setItem('geb_planner_v1', JSON.stringify(ws.planner));
    localStorage.setItem('geb_grades', JSON.stringify(ws.gpa.grades));
    localStorage.setItem('geb_saved', JSON.stringify(ws.gpa.saved));
    localStorage.setItem('geb_gpa_target', JSON.stringify(ws.gpa.target));
    localStorage.setItem('geb_schedule_notes_v1', JSON.stringify(ws.scheduleNotes));

    window.dispatchEvent(new CustomEvent('geb:planner-updated', { detail: { source: 'cloud' } }));
    window.dispatchEvent(new CustomEvent('geb:gpa-sync', { detail: { source: 'cloud' } }));
    window.dispatchEvent(new CustomEvent('geb:schedule-sync', { detail: { source: 'cloud' } }));
  } finally {
    setTimeout(() => {
      isApplyingRemote = false;
    }, 50);
  }
}

async function pushWorkspaceToServerFallback(ws: StudentWorkspacePayload) {
  const token = await getIdToken();
  if (!token) return false;
  const res = await fetch('/api/student/workspace', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
    },
    body: JSON.stringify(ws),
  });
  return res.ok;
}

async function fetchWorkspaceFromServerFallback(): Promise<StudentWorkspacePayload | null> {
  const token = await getIdToken();
  if (!token) return null;
  const res = await fetch('/api/student/workspace', {
    method: 'GET',
    headers: { Authorization: 'Bearer ' + token },
  });
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  return json && json.workspace ? sanitizeWorkspace(json.workspace) : null;
}

async function pushWorkspace() {
  if (!currentUser || isApplyingRemote) return;
  const uid = currentUser.uid;
  const ws = buildLocalWorkspace();
  syncStatus = 'syncing';
  lastSyncError = '';
  notifySync();

  const path = `students/${uid}`;
  let firestoreOk = false;
  try {
    const ref = doc(db, 'students', uid);
    const basePayload: Record<string, any> = {
      uid,
      email: (currentUser.email || '').slice(0, 200),
      displayName: (currentUser.displayName || '').slice(0, 120),
      planner: ws.planner,
      gpa: ws.gpa,
      scheduleNotes: ws.scheduleNotes,
      updatedAt: serverTimestamp(),
    };
    if (!hasCreatedRemoteDoc) {
      const snap = await getDoc(ref);
      hasCreatedRemoteDoc = snap.exists();
    }
    if (!hasCreatedRemoteDoc) {
      basePayload.createdAt = serverTimestamp();
      await setDoc(ref, basePayload);
      hasCreatedRemoteDoc = true;
    } else {
      await setDoc(ref, basePayload, { merge: true });
    }
    firestoreOk = true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch (structuredErr: any) {
      lastSyncError = structuredErr?.message || String(error);
    }
  }

  let serverOk = false;
  try {
    serverOk = await pushWorkspaceToServerFallback(ws);
  } catch (_) {}

  if (firestoreOk) {
    syncStatus = 'synced';
    lastSyncedAt = new Date().toISOString();
    lastSyncError = '';
  } else if (serverOk) {
    syncStatus = 'fallback';
    lastSyncedAt = new Date().toISOString();
    lastSyncError = '';
  } else {
    syncStatus = 'error';
  }
  notifySync();
}

function schedulePushWorkspace() {
  if (!currentUser || isApplyingRemote) return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    void pushWorkspace();
  }, 900);
}

function detachWorkspaceListener() {
  if (unsubWorkspace) {
    unsubWorkspace();
    unsubWorkspace = null;
  }
  hasCreatedRemoteDoc = false;
}

function attachWorkspaceSync(user: User) {
  detachWorkspaceListener();
  syncStatus = 'syncing';
  lastSyncError = '';
  notifySync();

  const path = `students/${user.uid}`;
  const ref = doc(db, 'students', user.uid);
  let initialResolved = false;

  const fallbackSync = async () => {
    try {
      const srvWs = await fetchWorkspaceFromServerFallback();
      const localWs = buildLocalWorkspace();
      if (srvWs && hasWorkspaceData(srvWs)) {
        applyRemoteWorkspace(srvWs);
      } else if (hasWorkspaceData(localWs)) {
        await pushWorkspaceToServerFallback(localWs);
      }
      syncStatus = 'fallback';
      lastSyncedAt = new Date().toISOString();
      lastSyncError = '';
    } catch (_) {
      syncStatus = 'error';
    }
    notifySync();
  };

  unsubWorkspace = onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        hasCreatedRemoteDoc = true;
        const data = snap.data();
        const remoteWs = sanitizeWorkspace(data);
        if (!initialResolved) {
          initialResolved = true;
          const localWs = buildLocalWorkspace();
          if (!hasWorkspaceData(remoteWs) && hasWorkspaceData(localWs)) {
            void pushWorkspace();
            return;
          }
        }
        applyRemoteWorkspace(remoteWs);
        syncStatus = 'synced';
        lastSyncedAt = new Date().toISOString();
        lastSyncError = '';
        notifySync();
      } else {
        hasCreatedRemoteDoc = false;
        if (!initialResolved) {
          initialResolved = true;
          const localWs = buildLocalWorkspace();
          if (hasWorkspaceData(localWs)) {
            void pushWorkspace();
          } else {
            void fallbackSync();
          }
        }
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (structuredErr: any) {
        lastSyncError = structuredErr?.message || String(error);
      }
      void fallbackSync();
    }
  );
}

['geb:planner-updated', 'geb:gpa-updated', 'geb:schedule-notes-updated'].forEach((evName) => {
  window.addEventListener(evName, (ev: any) => {
    if (ev?.detail?.source === 'cloud') return;
    schedulePushWorkspace();
  });
});

onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  currentIdToken = user ? await user.getIdToken().catch(() => '') : '';
  if (user) {
    attachWorkspaceSync(user);
  } else {
    detachWorkspaceListener();
    syncStatus = 'idle';
    lastSyncedAt = '';
    lastSyncError = '';
    notifySync();
  }
  listeners.forEach((fn) => {
    try {
      fn({ user: currentUser, token: currentIdToken });
    } catch (_) {}
  });
});

async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleAuthProvider);
  currentUser = result.user;
  currentIdToken = await result.user.getIdToken();
  return { user: currentUser, token: currentIdToken };
}

async function signOut() {
  detachWorkspaceListener();
  await fbSignOut(auth);
  currentUser = null;
  currentIdToken = '';
  syncStatus = 'idle';
  lastSyncedAt = '';
  lastSyncError = '';
  notifySync();
}

async function getIdToken() {
  if (!auth.currentUser) return '';
  currentIdToken = await auth.currentUser.getIdToken();
  return currentIdToken;
}

function getUser() {
  return currentUser
    ? {
        uid: currentUser.uid,
        email: currentUser.email || '',
        displayName: currentUser.displayName || '',
        photoURL: currentUser.photoURL || '',
      }
    : null;
}

function getSyncState() {
  return {
    signedIn: Boolean(currentUser),
    status: syncStatus,
    lastSyncedAt,
    error: lastSyncError,
  };
}

function onChange(fn: (state: { user: User | null; token: string }) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function onSyncChange(fn: (state: ReturnType<typeof getSyncState>) => void) {
  syncListeners.add(fn);
  return () => syncListeners.delete(fn);
}

async function publishHubSnapshot(snapshot: { notices?: any[]; routine?: any; busNotice?: any }) {
  if (!currentUser) return false;
  const path = 'hub_public/live_state';
  try {
    await setDoc(
      doc(db, 'hub_public', 'live_state'),
      {
        notices: Array.isArray(snapshot.notices) ? snapshot.notices.slice(0, 60) : [],
        routine: snapshot.routine || {},
        busNotice: snapshot.busNotice || {},
        updatedByUid: currentUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch (_) {
      return false;
    }
  }
}

(window as any).GEBAuth = {
  signInWithGoogle,
  signOut,
  getIdToken,
  getUser,
  onChange,
  onSyncChange,
  getSyncState,
  syncNow: pushWorkspace,
  publishHubSnapshot,
};
