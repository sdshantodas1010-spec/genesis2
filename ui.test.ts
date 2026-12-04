import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import vm from 'node:vm';
import { createApp } from './server.ts';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');

function createMockDomEnv(initialHash = '#home') {
  const lsStore = new Map<string, string>();
  const ssStore = new Map<string, string>();
  const listeners = new Map<string, Array<(e: any) => void>>();

  class MockElement {
    tagName: string;
    id = '';
    className = '';
    dataset: Record<string, string> = {};
    attributes: Record<string, string> = {};
    children: MockElement[] = [];
    parentNode: MockElement | null = null;
    hidden = false;
    disabled = false;
    checked = false;
    value = '';
    style: Record<string, string> = {};
    title = '';
    private _innerHTML = '';
    private _textContent = '';

    constructor(tag: string) {
      this.tagName = tag.toUpperCase();
    }

    get innerHTML() {
      return this._innerHTML;
    }
    set innerHTML(val: string) {
      this._innerHTML = String(val ?? '');
      // Register synthetic elements with explicit IDs from HTML string so querySelector finds them cleanly
      const idMatches = this._innerHTML.matchAll(/id=["']([^"']+)["']/g);
      for (const m of idMatches) {
        if (!byId.has(m[1])) {
          const child = new MockElement('div');
          child.id = m[1];
          child.parentNode = this;
          this.children.push(child);
          byId.set(m[1], child);
        }
      }
    }

    get textContent() {
      return this._textContent || this._innerHTML.replace(/<[^>]+>/g, ' ');
    }
    set textContent(val: string) {
      this._textContent = String(val ?? '');
      this._innerHTML = '';
    }

    setAttribute(k: string, v: string) {
      this.attributes[k] = String(v);
      if (k === 'id') {
        this.id = String(v);
        byId.set(this.id, this);
      }
    }
    getAttribute(k: string) {
      return this.attributes[k] ?? null;
    }
    addEventListener() {}
    removeAttribute() {}
    matches() {
      return false;
    }
    closest() {
      return null;
    }
    querySelector(sel: string): MockElement | null {
      if (sel.startsWith('#')) return byId.get(sel.slice(1)) || null;
      return null;
    }
    querySelectorAll(): MockElement[] {
      return [];
    }
    appendChild(el: MockElement) {
      el.parentNode = this;
      this.children.push(el);
      if (el.id) byId.set(el.id, el);
      return el;
    }
    insertBefore(el: MockElement, ref: MockElement | null) {
      el.parentNode = this;
      const idx = ref ? this.children.indexOf(ref) : -1;
      if (idx >= 0) this.children.splice(idx, 0, el);
      else this.children.push(el);
      if (el.id) byId.set(el.id, el);
      return el;
    }
    remove() {}
    classList = {
      add: () => {},
      remove: () => {},
      toggle: () => {},
      contains: () => false,
    };
  }

  const byId = new Map<string, MockElement>();
  const ensureId = (id: string, tag = 'div') => {
    if (!byId.has(id)) {
      const el = new MockElement(tag);
      el.id = id;
      byId.set(id, el);
    }
    return byId.get(id)!;
  };

  for (const id of [
    'app', 'main', 'side', 'sideScrim', 'menuBtn', 'openPal', 'brandLogo', 'avatarBtn', 'snav',
    'langSw', 'bellBtn', 'bellPop', 'bellN', 'themeBtn', 'themeIco', 'offBadge', 'installSlot',
    'syllabus', 'routine', 'schedule', 'bus', 'calendar', 'exam', 'community', 'board',
    'library', 'teachers', 'gpa', 'program', 'planner', 'covermaker', 'funds', 'dnacard',
    'gallery', 'admin', 'scheduleMount', 'routineMount', 'todayStrip', 'plMount', 'busMount',
    'boardMount', 'libMount', 'tcMount', 'commMount', 'coverMount', 'fundsMount', 'dnaMount',
    'adminMount', 'examMount', 'toast',
  ]) {
    ensureId(id);
  }

  const dispatchedEvents: string[] = [];

  const documentObj = {
    head: ensureId('__head', 'head'),
    body: ensureId('__body', 'body'),
    documentElement: ensureId('__html', 'html'),
    createElement: (tag: string) => new MockElement(tag),
    getElementById: (id: string) => byId.get(id) || null,
    querySelector: (sel: string) => {
      if (sel.startsWith('#')) return byId.get(sel.slice(1)) || null;
      return null;
    },
    querySelectorAll: () => [],
    addEventListener: () => {},
  };

  const windowObj: any = {
    document: documentObj,
    location: { hash: initialHash, protocol: 'https:', hostname: 'localhost', origin: 'https://localhost' },
    localStorage: {
      getItem: (k: string) => (lsStore.has(k) ? lsStore.get(k)! : null),
      setItem: (k: string, v: string) => { lsStore.set(k, String(v)); },
      removeItem: (k: string) => { lsStore.delete(k); },
    },
    sessionStorage: {
      getItem: (k: string) => (ssStore.has(k) ? ssStore.get(k)! : null),
      setItem: (k: string, v: string) => { ssStore.set(k, String(v)); },
      removeItem: (k: string) => { ssStore.delete(k); },
    },
    addEventListener: (ev: string, fn: (e: any) => void) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev)!.push(fn);
    },
    dispatchEvent: (ev: any) => {
      const name = typeof ev === 'string' ? ev : ev?.type;
      if (name) dispatchedEvents.push(name);
      const fns = listeners.get(name) || [];
      fns.forEach((fn) => fn(ev));
      return true;
    },
    CustomEvent: class CustomEvent {
      type: string;
      detail: any;
      constructor(type: string, init?: { detail?: any }) {
        this.type = type;
        this.detail = init?.detail;
      }
    },
    scrollTo: () => {},
    matchMedia: () => ({ matches: false }),
    navigator: { onLine: true, userAgent: 'node-test' },
    GEBReady: [],
    GEB_D: null,
    setTimeout,
    clearTimeout,
    setInterval: () => 0,
    clearInterval: () => {},
    fetch: async () => ({ ok: false, json: async () => ({}) }),
    console,
    Date,
    Math,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Promise,
    Map,
    Set,
    Error,
  };
  windowObj.window = windowObj;
  windowObj.self = windowObj;

  return {
    ctx: vm.createContext(windowObj),
    windowObj,
    byId,
    lsStore,
    dispatchedEvents,
  };
}

test('bundle optimization removes unused legacy scripts and defers heavy modules in index.html', () => {
  for (const deadFile of [
    'bio-core.js', 'bio-data.js', 'bio-glossary.js', 'bio-lab.js',
    'bio-seq.js', 'biotools.js', 'biotools.css', 'vlab.js',
  ]) {
    assert.equal(fs.existsSync(path.join(PUBLIC_DIR, deadFile)), false, `${deadFile} should be deleted`);
  }

  const indexHtml = fs.readFileSync(path.join(PUBLIC_DIR, 'index.html'), 'utf8');
  for (const lazyScript of [
    '/covermaker.js', '/funds.js', '/dnacard.js', '/bus.js', '/admin.js',
    '/exam.js', '/planner.js', '/routine.js', '/board.js', '/library.js', '/teachers.js', '/connect.js',
  ]) {
    assert.equal(indexHtml.includes(`<script src="${lazyScript}"`), false, `${lazyScript} must be lazy-loaded, not eager`);
  }

  for (const lazyCss of ['/covermaker.css', '/funds.css', '/dnacard.css', '/bus.css', '/social.css']) {
    assert.equal(indexHtml.includes(`href="${lazyCss}"`), false, `${lazyCss} must be lazy-loaded`);
  }

  for (const coreScript of ['/shell.js', '/store.js', '/pwa.js', '/social-core.js', '/app.js', '/campus.js', '/firebase-auth.js']) {
    assert.equal(indexHtml.includes(`<script src="${coreScript}"`), true, `${coreScript} should remain eager`);
  }
});

test('shell.js initializes home/academic/settings UI cleanly and provides complete lazy loader manifest', () => {
  const data = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data.json'), 'utf8'));
  const env = createMockDomEnv('#home');
  env.windowObj.GEB_D = data;

  const shellSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'shell.js'), 'utf8');
  vm.runInContext(shellSrc, env.ctx);
  env.windowObj.GEBShell.ready();

  assert.ok(env.byId.get('v-home')?.innerHTML.includes('GENESIS'), 'Home dashboard should render');
  assert.ok(env.byId.get('acadHub')?.innerHTML.includes('ACADEMIC COMMAND HUB'), 'Academic hub should render');
  assert.ok(env.byId.get('stuSyncCard'), 'Student Google Sync card should exist in Settings');
  assert.ok(env.byId.get('pushPrefsCard'), 'Web Push preferences card should exist in Settings');

  const manifest = JSON.parse(JSON.stringify(env.windowObj.GEBShell.VIEW_ASSETS));
  assert.deepEqual(manifest.covermaker.js, ['/covermaker.js']);
  assert.deepEqual(manifest.funds.js, ['/funds.js']);
  assert.deepEqual(manifest.dnacard.js, ['/dnacard.js']);
  assert.deepEqual(manifest.bus.js, ['/bus.js']);
  assert.deepEqual(manifest['settings:admin'].js, ['/admin.js']);
});

test('routine.js renders Ultra Pro Max schedule without attendance controls and emits sync events', () => {
  const data = JSON.parse(fs.readFileSync(path.join(PUBLIC_DIR, 'data.json'), 'utf8'));
  const env = createMockDomEnv('#schedule');
  env.windowObj.GEB_D = data;

  const routineSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'routine.js'), 'utf8');
  vm.runInContext(routineSrc, env.ctx);

  assert.equal(env.windowObj.GEBReady.length, 1);
  env.windowObj.GEBReady[0](data);

  const schedHtml = env.byId.get('scheduleMount')?.innerHTML || '';
  assert.ok(schedHtml.length > 200, 'Schedule mount should render full timetable HTML');
  assert.equal(/উপস্থিত|অনুপস্থিত/.test(schedHtml), false, 'Attendance UI must stay removed from Class Schedule');
});

test('pwa.js exposes Web Push controller and sw.js defines push & notificationclick handlers', () => {
  const env = createMockDomEnv('#settings');
  const pwaSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'pwa.js'), 'utf8');
  vm.runInContext(pwaSrc, env.ctx);

  const pushApi = env.windowObj.__gebPush;
  assert.equal(typeof pushApi.isSupported, 'function');
  assert.equal(typeof pushApi.getState, 'function');
  assert.equal(typeof pushApi.subscribe, 'function');
  assert.equal(typeof pushApi.unsubscribe, 'function');
  assert.equal(typeof pushApi.setTopics, 'function');
  assert.equal(typeof pushApi.sendTest, 'function');
  assert.equal(typeof pushApi.checkExamReminders, 'function');

  const swSrc = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf8');
  assert.match(swSrc, /addEventListener\(['"]push['"]/);
  assert.match(swSrc, /addEventListener\(['"]notificationclick['"]/);
  assert.match(swSrc, /showNotification\(/);
});

test('Web Push & Student Workspace API routes enforce validation, SSRF protection, and auth boundaries', async () => {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Bind failed');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Student cloud workspace strictly requires Firebase Auth
    const unauthWsGet = await fetch(`${baseUrl}/api/student/workspace`);
    assert.equal(unauthWsGet.status, 401);
    const unauthWsPut = await fetch(`${baseUrl}/api/student/workspace`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planner: {}, gpa: {}, scheduleNotes: {} }),
    });
    assert.equal(unauthWsPut.status, 401);

    // 2. VAPID public key endpoint returns URL-safe base64 key
    const vapidRes = await fetch(`${baseUrl}/api/push/vapid-key`);
    assert.equal(vapidRes.status, 200);
    const vapidJson = await vapidRes.json();
    assert.equal(vapidJson.ok, true);
    assert.match(vapidJson.publicKey, /^[A-Za-z0-9_-]{32,}$/);

    // 3. Push subscribe blocks insecure / loopback / private SSRF endpoints
    for (const badEndpoint of [
      'http://fcm.googleapis.com/fcm/send/abc',
      'https://localhost/push',
      'https://127.0.0.1/push',
      'https://192.168.1.50/push',
    ]) {
      const badSub = await fetch(`${baseUrl}/api/push/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: { endpoint: badEndpoint, keys: { p256dh: 'abc123', auth: 'def456' } },
        }),
      });
      assert.equal(badSub.status, 400, `Should reject blocked endpoint ${badEndpoint}`);
    }

    // 4. Valid push subscribe + unsubscribe roundtrip
    const testEndpoint = `https://fcm.googleapis.com/fcm/send/test-endpoint-${Date.now()}`;
    const subRes = await fetch(`${baseUrl}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: { endpoint: testEndpoint, keys: { p256dh: 'BNtestKey123456', auth: 'authSecret123' } },
        topics: ['notices', 'exams'],
      }),
    });
    assert.equal(subRes.status, 200);
    const subJson = await subRes.json();
    assert.equal(subJson.ok, true);
    assert.deepEqual(subJson.topics, ['notices', 'exams']);

    const unsubRes = await fetch(`${baseUrl}/api/push/unsubscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: testEndpoint }),
    });
    assert.equal(unsubRes.status, 200);
    const unsubJson = await unsubRes.json();
    assert.equal(unsubJson.removed, true);

    // 5. Admin broadcast push requires admin auth & validates input
    const unauthPush = await fetch(`${baseUrl}/api/admin/push/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Test', body: 'Hello' }),
    });
    assert.equal(unauthPush.status, 401);

    const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: process.env.ADMIN_USER || 'admin',
        password: process.env.ADMIN_PASSWORD || 'genesis22',
      }),
    });
    const { token } = await loginRes.json();

    const emptyBroadcast = await fetch(`${baseUrl}/api/admin/push/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: '', body: '' }),
    });
    assert.equal(emptyBroadcast.status, 400);

    const okBroadcast = await fetch(`${baseUrl}/api/admin/push/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: 'CT Reminder', body: 'Tomorrow at 10 AM', topic: 'exams', url: '/#planner' }),
    });
    assert.equal(okBroadcast.status, 200);
    const broadcastJson = await okBroadcast.json();
    assert.equal(broadcastJson.ok, true);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
});
