/* GENESIS 22: App Shell navigation, Lazy Module Loader, Cloud Sync & Push Prefs, Home dashboard */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z"/>',
    schedule: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M12 14v3l2 1"/>',
    bus: '<path d="M4 16V6a3 3 0 013-3h10a3 3 0 013 3v10"/><path d="M4 11h16"/><path d="M6 16v2a1 1 0 001 1h1a1 1 0 001-1v-2M15 16v2a1 1 0 001 1h1a1 1 0 001-1v-2"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
    academic: '<path d="M2 5a2 2 0 012-2h6a3 3 0 013 3v14a2 2 0 00-2-2H4a2 2 0 01-2-2z"/><path d="M22 5a2 2 0 00-2-2h-6a3 3 0 00-3 3v14a2 2 0 012-2h7a2 2 0 002-2z"/>',
    board: '<path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
    library: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    lab: '<path d="M9 3h6"/><path d="M10 3v6L4.5 18.5A2 2 0 006.3 21.5h11.4a2 2 0 001.8-3L14 9V3"/>',
    dnacard: '<path d="M7 3c0 6 10 6 10 12v6M17 3c0 6-10 6-10 12v6M7 7h10M8 17h8"/>',
    covermaker: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    funds: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/><path d="M16 15h2"/>',
    teachers: '<path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>',
    community: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
    gallery: '<polygon points="12 2 15 8.5 22 9.3 17 14 18.2 21 12 17.5 5.8 21 7 14 2 9.3 9 8.5 12 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.6.79 1 1.44 1.07H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>',
    admin: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>'
  };

  const NAV = [
    { id: 'home', en: 'Home', bn: 'হোম' },
    { id: 'schedule', en: 'Class Schedule', bn: 'ক্লাস শিডিউল' },
    { id: 'bus', en: 'SUST Bus Schedule', bn: 'SUST বাস শিডিউল' },
    { id: 'academic', en: 'Academic Tools', bn: 'একাডেমিক টুলস' },
    { id: 'board', en: 'Notice Board', bn: 'নোটিস বোর্ড' },
    { id: 'library', en: 'Library', bn: 'লাইব্রেরি' },
    { id: 'covermaker', en: 'Cover Page Maker', bn: 'কভার পেজ মেকার' },
    { id: 'funds', en: 'Batch Funds', bn: 'ব্যাচ ফান্ডস' },
    { id: 'dnacard', en: 'DNA Card', bn: 'DNA কার্ড' },
    { id: 'teachers', en: 'Teachers', bn: 'শিক্ষকবৃন্দ' },
    { id: 'community', en: 'Community', bn: 'কমিউনিটি' },
    { id: 'gallery', en: 'Gallery', bn: 'গ্যালারি' },
    { id: 'settings', en: 'Settings', bn: 'সেটিংস' }
  ];

  const ACAD_TABS = [
    { id: 'syllabus', en: 'Syllabus', bn: 'সিলেবাস' },
    { id: 'routine', en: 'Class routine', bn: 'ক্লাস রুটিন' },
    { id: 'calendar', en: 'Calendar', bn: 'ক্যালেন্ডার' },
    { id: 'exam', en: 'Exams & progress', bn: 'পরীক্ষা ও অগ্রগতি' },
    { id: 'planner', en: 'My planner', bn: 'আমার প্ল্যানার' },
    { id: 'gpa', en: 'GPA calculator', bn: 'GPA ক্যালকুলেটর' },
    { id: 'program', en: 'Program', bn: 'প্রোগ্রাম' }
  ];

  const SET_TABS = [
    { id: 'settings', en: 'Preferences', bn: 'পছন্দসমূহ' },
    { id: 'admin', en: 'Admin Panel', bn: 'অ্যাডমিন প্যানেল' }
  ];

  const VIEW_ASSETS = {
    schedule: { css: [], js: ['/routine.js', '/planner.js'], mount: '#scheduleMount' },
    'academic:syllabus': { css: [], js: [] },
    'academic:routine': { css: [], js: ['/routine.js'], mount: '#routineMount' },
    'academic:calendar': { css: [], js: [] },
    'academic:exam': { css: [], js: ['/exam.js'], mount: '#examMount' },
    'academic:planner': { css: [], js: ['/planner.js'], mount: '#plMount' },
    'academic:gpa': { css: [], js: [] },
    'academic:program': { css: [], js: [] },
    bus: { css: ['/bus.css'], js: ['/bus.js'], mount: '#busMount' },
    board: { css: [], js: ['/board.js'], mount: '#boardMount' },
    library: { css: [], js: ['/library.js'], mount: '#libMount' },
    covermaker: { css: ['/covermaker.css'], js: ['/covermaker.js'], mount: '#coverMount' },
    funds: { css: ['/funds.css'], js: ['/funds.js'], mount: '#fundsMount' },
    dnacard: { css: ['/dnacard.css'], js: ['/dnacard.js'], mount: '#dnaMount' },
    teachers: { css: [], js: ['/teachers.js'], mount: '#tcMount' },
    community: { css: ['/social.css'], js: ['/connect.js'], mount: '#commMount' },
    'settings:admin': { css: [], js: ['/admin.js'], mount: '#adminMount' }
  };

  let lang = 'en';
  try { lang = JSON.parse(localStorage.getItem('geb_lang')) || 'en'; } catch (_) {}
  if (lang !== 'en' && lang !== 'bn') lang = 'en';

  let currentView = 'home';
  let currentAcad = 'syllabus';
  let currentSet = 'settings';
  let examStarted = false;
  let pushBusy = false;
  let authBusy = false;

  const loadedCss = new Map();
  const loadedJs = new Map();
  const loadingViews = new Map();

  function loadCss(href) {
    if (loadedCss.has(href)) return loadedCss.get(href);
    const existing = document.querySelector(`link[rel="stylesheet"][href="${href}"]`);
    if (existing) {
      const p = Promise.resolve();
      loadedCss.set(href, p);
      return p;
    }
    const p = new Promise(resolve => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => resolve();
      document.head.appendChild(link);
    });
    loadedCss.set(href, p);
    return p;
  }

  function loadScript(src) {
    if (loadedJs.has(src)) return loadedJs.get(src);
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      const p = Promise.resolve();
      loadedJs.set(src, p);
      return p;
    }
    const p = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('স্ক্রিপ্ট লোড হয়নি: ' + src));
      document.body.appendChild(s);
    });
    loadedJs.set(src, p);
    return p;
  }

  function getActiveAssetKey() {
    if (currentView === 'academic') return 'academic:' + currentAcad;
    if (currentView === 'settings') return 'settings:' + currentSet;
    return currentView;
  }

  async function ensureViewAssets(viewKey) {
    const spec = VIEW_ASSETS[viewKey];
    if (!spec) return;
    if (loadingViews.has(viewKey)) return loadingViews.get(viewKey);

    const task = (async () => {
      const needsJs = spec.js.filter(src => !loadedJs.has(src) && !document.querySelector(`script[src="${src}"]`));
      const mountEl = spec.mount ? $(spec.mount) : null;
      let showedSpinner = false;
      if (mountEl && needsJs.length && !mountEl.children.length) {
        showedSpinner = true;
        mountEl.innerHTML = '<div class="lazy-loading-card"><span class="lazy-dot"></span><span>মডিউল লোড হচ্ছে…</span></div>';
      }

      try {
        await Promise.all((spec.css || []).map(loadCss));
        const prevReadyLen = Array.isArray(window.GEBReady) ? window.GEBReady.length : 0;
        for (const src of (spec.js || [])) {
          await loadScript(src);
        }
        const D = window.GEB_D;
        if (D && Array.isArray(window.GEBReady)) {
          const fresh = window.GEBReady.slice(prevReadyLen);
          for (const fn of fresh) {
            try { await fn(D); } catch (err) { console.error('Lazy module init error:', err); }
          }
        }
        if (viewKey === 'academic:exam' && !examStarted && typeof window.startExam === 'function' && typeof window.__gebExamDeps === 'function') {
          examStarted = true;
          try { window.startExam(window.__gebExamDeps()); } catch (err) { console.error(err); }
        }
        if (currentView === 'academic') refreshAcadHub();
      } catch (err) {
        if (showedSpinner && mountEl) {
          mountEl.innerHTML = `<div class="empty-state"><b>লোড করতে সমস্যা হয়েছে</b><span>ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।</span></div>`;
        }
        console.error(err);
      } finally {
        loadingViews.delete(viewKey);
      }
    })();

    loadingViews.set(viewKey, task);
    return task;
  }

  function refreshAvatar() {
    const av = $('#avatarBtn');
    if (!av) return;
    const u = window.GEBAuth && typeof window.GEBAuth.getUser === 'function' ? window.GEBAuth.getUser() : null;
    if (u && u.photoURL) {
      av.innerHTML = `<img src="${esc(u.photoURL)}" width="40" height="40" alt="${esc(u.displayName || u.email || 'Profile')}" referrerpolicy="no-referrer">`;
      av.title = `${u.displayName || u.email} · সিঙ্ক চালু`;
    } else if (u && (u.displayName || u.email)) {
      const ch = (u.displayName || u.email).trim().slice(0, 1).toUpperCase();
      av.innerHTML = `<span class="av-init">${esc(ch)}</span>`;
      av.title = `${u.displayName || u.email} · সিঙ্ক চালু`;
    } else {
      av.innerHTML = '<picture><source srcset="/img/genesis22-avatar.webp" type="image/webp"><img src="/img/genesis22-avatar.jpg" width="40" height="40" alt="Profile" decoding="async"></picture>';
      av.title = 'সেটিংস ও ক্লাউড সিঙ্ক';
    }
  }

  function initBrands() {
    const logo = $('#brandLogo');
    if (logo && !logo.querySelector('img')) {
      logo.innerHTML = '<picture><source srcset="/img/genesis22-avatar.webp" type="image/webp"><img src="/img/genesis22-avatar.jpg" width="46" height="46" alt="" decoding="async"></picture>';
    }
    const av = $('#avatarBtn');
    if (av && !av.dataset.bound) {
      av.dataset.bound = '1';
      av.addEventListener('click', () => { location.hash = '#settings'; });
    }
    refreshAvatar();
  }

  function formatSyncBadge() {
    const authApi = window.GEBAuth;
    if (!authApi || typeof authApi.getSyncState !== 'function') {
      return { text: 'Google সিঙ্ক চালু করুন', active: false };
    }
    const st = authApi.getSyncState();
    if (!st.signedIn) return { text: 'Google সিঙ্ক চালু করুন', active: false };
    if (st.status === 'syncing') return { text: 'ক্লাউড সিঙ্ক হচ্ছে…', active: true };
    if (st.status === 'synced') return { text: 'Firestore ক্লাউড সিঙ্ক চালু', active: true };
    if (st.status === 'fallback') return { text: 'ক্লাউড ব্যাকআপ সিঙ্ক চালু', active: true };
    return { text: 'Google সাইন-ইন সম্পন্ন', active: true };
  }

  function renderStudentSyncCard() {
    const box = $('#stuSyncCard');
    if (!box) return;
    const authApi = window.GEBAuth;
    const u = authApi && typeof authApi.getUser === 'function' ? authApi.getUser() : null;
    const st = authApi && typeof authApi.getSyncState === 'function' ? authApi.getSyncState() : { signedIn: false, status: 'idle', lastSyncedAt: '' };

    if (!u) {
      box.innerHTML = `<h3>স্টুডেন্ট অ্যাকাউন্ট ও ক্লাউড সিঙ্ক</h3>
        <p class="count" style="margin:0 0 12px">Google অ্যাকাউন্ট দিয়ে সাইন-ইন করলে প্ল্যানার টাস্ক, পরীক্ষার তারিখ, রুটিন নোট ও CGPA হিসাব যেকোনো ফোন বা পিসিতে স্বয়ংক্রিয়ভাবে সিঙ্ক থাকবে।</p>
        <div class="frow">
          <button type="button" class="btn pri sm" id="stuSignInBtn"${authBusy ? ' disabled' : ''}>${authBusy ? 'সাইন-ইন হচ্ছে…' : 'Google দিয়ে সাইন-ইন করুন'}</button>
        </div>`;
      return;
    }

    const statusLabel = st.status === 'syncing'
      ? 'সিঙ্ক হচ্ছে…'
      : st.status === 'synced'
      ? 'Firestore ক্লাউড সিঙ্ক সক্রিয়'
      : st.status === 'fallback'
      ? 'সার্ভার ক্লাউড ব্যাকআপ সক্রিয়'
      : st.status === 'error'
      ? 'সিঙ্ক করতে সমস্যা হয়েছে'
      : 'সিঙ্কের জন্য প্রস্তুত';
    const lastStr = st.lastSyncedAt ? ` · সর্বশেষ: ${new Date(st.lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : '';

    box.innerHTML = `<h3>স্টুডেন্ট অ্যাকাউন্ট ও ক্লাউড সিঙ্ক</h3>
      <div class="sync-user-row">
        ${u.photoURL ? `<img src="${esc(u.photoURL)}" width="40" height="40" alt="" referrerpolicy="no-referrer">` : `<span class="sync-av-ch">${esc((u.displayName || u.email || 'S').slice(0, 1).toUpperCase())}</span>`}
        <div>
          <b>${esc(u.displayName || 'GENESIS 22 শিক্ষার্থী')}</b>
          <small>${esc(u.email || '')}</small>
        </div>
      </div>
      <p class="sync-status-line${st.status === 'error' ? ' err' : ''}">${esc(statusLabel + lastStr)}</p>
      <div class="frow">
        <button type="button" class="btn pri sm" id="stuSyncNowBtn"${authBusy || st.status === 'syncing' ? ' disabled' : ''}>এখনই সিঙ্ক করুন</button>
        <button type="button" class="btn ghost sm" id="stuSignOutBtn"${authBusy ? ' disabled' : ''}>সাইন-আউট</button>
      </div>`;
  }

  async function renderPushCard() {
    const box = $('#pushPrefsCard');
    if (!box) return;
    const pushApi = window.__gebPush;
    if (!pushApi || !pushApi.isSupported()) {
      box.innerHTML = `<h3>রিয়েল-টাইম পুশ নোটিফিকেশন</h3>
        <p class="count" style="margin:0 0 12px">এই ব্রাউজার বা ইন-অ্যাপ ভিউ ওয়েব পুশ নোটিফিকেশন সমর্থন করে না।</p>`;
      return;
    }
    const st = await pushApi.getState();
    const permText = st.subscribed
      ? 'চালু আছে — জরুরি নোটিস ও আপডেট সরাসরি ডিভাইসে আসবে'
      : st.permission === 'denied'
      ? 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন ব্লক করা আছে'
      : 'বন্ধ আছে — চালু করলে নোটিস, CT পরীক্ষা ও বাস অ্যালার্ট পাবেন';
    const topics = Array.isArray(st.topics) ? st.topics : ['notices', 'exams', 'bus'];

    box.innerHTML = `<h3>রিয়েল-টাইম পুশ নোটিফিকেশন</h3>
      <p class="count" style="margin:0 0 10px">${esc(permText)}</p>
      <div class="push-topics">
        <label class="chk"><input type="checkbox" data-push-topic="notices"${topics.includes('notices') ? ' checked' : ''}> <span>জরুরি নোটিস ও ক্লাস আপডেট</span></label>
        <label class="chk"><input type="checkbox" data-push-topic="exams"${topics.includes('exams') ? ' checked' : ''}> <span>পরীক্ষা ও CT রিমাইন্ডার</span></label>
        <label class="chk"><input type="checkbox" data-push-topic="bus"${topics.includes('bus') ? ' checked' : ''}> <span>SUST বাস স্পেশাল অ্যালার্ট</span></label>
      </div>
      <div class="frow">
        <button type="button" class="btn ${st.subscribed ? 'ghost' : 'pri'} sm" id="pushToggleBtn"${pushBusy ? ' disabled' : ''}>${pushBusy ? 'অপেক্ষা করুন…' : (st.subscribed ? 'নোটিফিকেশন বন্ধ করুন' : 'পুশ নোটিফিকেশন চালু করুন')}</button>
        <button type="button" class="btn ghost sm" id="pushTestBtn"${pushBusy ? ' disabled' : ''}>টেস্ট পুশ পাঠান</button>
      </div>`;
  }

  function buildHomeView() {
    const main = $('#main');
    if (!main || $('#v-home')) return;

    const todayIso = new Date().toISOString().slice(0, 10);
    const evs = (window.GEBCal && window.GEBCal.events ? window.GEBCal.events : [])
      .filter(e => e.e >= todayIso)
      .slice(0, 5);

    const fmtDate = iso => {
      const d = new Date(iso + 'T00:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    };

    const qaItems = [
      { ix: '01', href: '#schedule', en: 'Class schedule', bn: 'ক্লাস শিডিউল', subEn: 'Weekly routine, live & next class', subBn: 'সাপ্তাহিক রুটিন ও পরবর্তী ক্লাস' },
      { ix: '02', href: '#library', en: 'Course library', bn: 'লাইব্রেরি', subEn: 'Lectures, slides, books & notes', subBn: 'কোর্স অনুযায়ী লেকচার, স্লাইড ও নোট' },
      { ix: '03', href: '#board', en: 'Notice board', bn: 'নোটিস বোর্ড', subEn: 'Departmental notices & deadlines', subBn: 'ক্লাস, পরীক্ষা ও ল্যাব নোটিস' },
      { ix: '04', href: '#syllabus', en: 'OBE Syllabus', bn: 'সিলেবাস', subEn: 'Courses, credits & details by semester', subBn: 'সেমিস্টার অনুযায়ী কোর্স তালিকা' },
      { ix: '05', href: '#teachers', en: 'Faculty directory', bn: 'শিক্ষকবৃন্দ', subEn: '24 teachers, officers & advisors', subBn: 'শিক্ষক, কর্মকর্তা ও অ্যাডভাইজার' },
      { ix: '06', href: '#covermaker', en: 'Cover Page Maker', bn: 'কভার পেজ মেকার', subEn: '10 A4 report & assignment templates', subBn: 'ল্যাব রিপোর্ট ও অ্যাসাইনমেন্ট কভার' },
      { ix: '07', href: '#funds', en: 'Batch Funds', bn: 'ব্যাচ ফান্ডস', subEn: 'Student deposits, expenses & bKash/Nagad QR', subBn: 'জমা, খরচ, ব্যালেন্স ও বিকাশ/নগদ QR' },
      { ix: '08', href: '#community', en: 'Community', bn: 'কমিউনিটি', subEn: 'Batch groups, note forms & updates', subBn: 'ব্যাচ গ্রুপ, নোট জমা ও ফর্ম' },
      { ix: '09', href: '#bus', en: 'SUST Bus Schedule', bn: 'SUST বাস শিডিউল', subEn: 'Live next bus, routes & 5:10 PM Zindabazar', subBn: 'লাইভ পরবর্তী বাস, রুট ও ৫:১০ জিন্দাবাজার ট্রিপ' }
    ];

    const vHome = document.createElement('div');
    vHome.id = 'v-home';
    vHome.innerHTML = `<div id="dash" class="dash">
      <section class="g-hero" aria-label="GENESIS 22">
        <div class="g-tx">
          <div class="g-kick">SUST 36TH BATCH · GEB 22ND BATCH</div>
          <h1>GENESIS<span class="g-22">22</span></h1>
          <p class="g-b" data-i18n-key="heroDept">Department of Genetic Engineering &amp; Biotechnology</p>
          <p class="g-d">From Discovery to Application:<br>Pioneering the Next Bio-Revolution.</p>
          <div class="g-cta">
            <a class="go" href="#academic" data-i18n-key="cta1">Open academic tools</a>
            <a class="go sec" href="#bus" data-i18n-key="ctaBus">SUST Bus Schedule</a>
            <a class="go sec" href="#covermaker" data-i18n-key="ctaCover">Cover Page Maker</a>
            <a class="go sec" href="#funds" data-i18n-key="ctaFunds">Batch Funds</a>
            <a class="go sec" href="#schedule" data-i18n-key="ctaSched">Class schedule</a>
            <a class="go sec" href="#gallery" data-i18n-key="cta2">Batch gallery</a>
          </div>
        </div>
        <figure class="g-ph">
          <picture>
            <source srcset="/img/hero-banner.webp" type="image/webp">
            <img src="/assets/aistudio/WhatsApp_Image_2026-12-04_at_1.01.29_AM_ce3bf582.jpeg" alt="GENESIS 22, SUST 36th Batch &amp; GEB 22nd Batch in front of Academic Building-B" loading="eager" fetchpriority="high" decoding="async">
          </picture>
          <figcaption>GENESIS 22 · GEB 22nd Batch (SUST 36th Batch) · Academic Building-B</figcaption>
        </figure>
      </section>
      <section class="g-qa" aria-label="Quick access">
        <h2 class="panel-h" data-i18n-key="qa">Workspace index</h2>
        <div class="qgrid2">
          ${qaItems.map(q => `<a class="qt" href="${q.href}">
            <span class="qt-ix">${q.ix}</span>
            <span class="qt-tx"><b data-en="${esc(q.en)}" data-bn="${esc(q.bn)}">${esc(lang === 'bn' ? q.bn : q.en)}</b><small data-en="${esc(q.subEn)}" data-bn="${esc(q.subBn)}">${esc(lang === 'bn' ? q.subBn : q.subEn)}</small></span>
            <span class="qt-ar" aria-hidden="true">→</span>
          </a>`).join('')}
        </div>
      </section>
      <aside class="g-ev" aria-label="Upcoming holidays">
        <h2 class="panel-h" data-i18n-key="hol">Academic calendar</h2>
        <ul class="evl">${evs.map(e => `<li><time datetime="${esc(e.s)}">${e.s === e.e ? fmtDate(e.s) : `${fmtDate(e.s)}–${fmtDate(e.e).split(' ')[1]}`}</time><div><b>${esc(e.t)}</b>${e.s !== e.e ? `<span>${fmtDate(e.s)} – ${fmtDate(e.e)}</span>` : ''}</div></li>`).join('')}</ul>
        <a class="vall" href="#calendar" data-i18n-key="fcal">Full calendar →</a>
      </aside>
    </div>`;

    main.insertBefore(vHome, main.firstChild);

    // Build Academic Command Hub & subtabs bar
    const acadHub = document.createElement('section');
    acadHub.id = 'acadHub';
    acadHub.className = 'ac-hub';
    acadHub.setAttribute('aria-label', 'Academic Tools Overview');

    const acadBar = document.createElement('div');
    acadBar.id = 'acadTabs';
    acadBar.className = 'subtabs';
    acadBar.setAttribute('role', 'tablist');
    acadBar.innerHTML = ACAD_TABS.map(t => `<button type="button" role="tab" data-acad="${t.id}" aria-selected="${t.id === currentAcad}">${esc(lang === 'bn' ? t.bn : t.en)}</button>`).join('');
    const syl = $('#syllabus');
    if (syl) {
      main.insertBefore(acadHub, syl);
      main.insertBefore(acadBar, syl);
    }

    // Build Settings subtabs bar (Preferences | Admin Panel) right above #admin / #settings
    const setBar = document.createElement('div');
    setBar.id = 'setTabs';
    setBar.className = 'subtabs';
    setBar.setAttribute('role', 'tablist');
    setBar.innerHTML = SET_TABS.map(t => `<button type="button" role="tab" data-set="${t.id}" aria-selected="${t.id === currentSet}">${esc(lang === 'bn' ? t.bn : t.en)}</button>`).join('');
    const admSec = $('#admin');
    if (admSec) main.insertBefore(setBar, admSec);

    // Build Settings Preferences section
    if (!$('#settings')) {
      const sec = document.createElement('section');
      sec.className = 'blk';
      sec.id = 'settings';
      sec.innerHTML = `<div class="wrap"><div class="sh"><div><h2>সেটিংস · Settings</h2><p>থিম, ভাষা, Google ক্লাউড সিঙ্ক, পুশ নোটিফিকেশন এবং অ্যাডমিন প্যানেল এখান থেকে নিয়ন্ত্রণ করুন।</p></div></div>
        <div class="set-grid">
          <div class="panel">
            <h3>পছন্দসমূহ · Preferences</h3>
            <p class="count" style="margin:0 0 12px">লাইট বা ডার্ক থিম এবং ইন্টারফেসের ভাষা পরিবর্তন করুন।</p>
            <div class="frow">
              <button type="button" class="btn ghost sm" id="setThemeBtn">থিম বদলান (Light / Dark)</button>
              <button type="button" class="btn ghost sm" id="setLangBtn">ভাষা বদলান (EN / বাংলা)</button>
            </div>
          </div>
          <div class="panel" id="stuSyncCard"></div>
          <div class="panel" id="pushPrefsCard"></div>
          <div class="panel">
            <h3>অ্যাডমিন প্যানেল · Admin Panel</h3>
            <p class="count" style="margin:0 0 12px">অ্যাডমিন পাসওয়ার্ড দিয়ে লগইন করে ক্লাস রুটিন, লেকচার নোট, স্লাইড, বই, PDF, বাস ব্যানার ও পুশ নোটিস পরিচালনা করুন।</p>
            <div class="frow">
              <a class="btn pri sm" href="#admin" id="openAdminTab">অ্যাডমিন প্যানেল খুলুন →</a>
            </div>
          </div>
        </div></div>`;
      if (admSec) main.insertBefore(sec, admSec);
      else main.appendChild(sec);
    }

    renderStudentSyncCard();
    void renderPushCard();

    acadHub.addEventListener('click', e => {
      const card = e.target.closest('[data-acad-jump]');
      if (card) {
        currentAcad = card.dataset.acadJump;
        location.hash = '#' + currentAcad;
        return;
      }
      if (e.target.closest('[data-acad-search]')) {
        const pal = $('#openPal');
        if (pal) pal.click();
      }
    });
    acadBar.addEventListener('click', e => {
      const b = e.target.closest('[data-acad]');
      if (b) { currentAcad = b.dataset.acad; location.hash = '#' + currentAcad; }
    });
    setBar.addEventListener('click', e => {
      const b = e.target.closest('[data-set]');
      if (b) { currentSet = b.dataset.set; location.hash = '#' + currentSet; }
    });
  }

  function refreshAcadHub() {
    const hub = $('#acadHub');
    if (!hub) return;
    const bnNum = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
    const D = window.GEB_D || {};
    const cur = D.curriculum || [];
    const sem12 = cur.find(s => s.y === 1 && s.s === 2) || cur[0];
    const semCr = sem12 ? sem12.courses.reduce((a, c) => a + (Number(c.cr) || 0), 0) : 0;
    const semCourses = sem12 ? sem12.courses.length : 0;

    let cgpaText = 'হিসাব শুরু করুন', cgpaSub = '০ / ১৬২ ক্রেডিট সম্পন্ন';
    try {
      const saved = JSON.parse(localStorage.getItem('geb_saved') || '[]');
      if (Array.isArray(saved) && saved.length) {
        const tp = saved.reduce((a, x) => a + (Number(x.pts) || 0), 0);
        const tc = saved.reduce((a, x) => a + (Number(x.cr) || 0), 0);
        if (tc > 0) {
          cgpaText = (tp / tc).toFixed(2);
          cgpaSub = `${bnNum(tc)} / ১৬২ ক্রেডিট সম্পন্ন`;
        }
      }
    } catch (_) {}

    let examText = 'কোনো পরীক্ষা নেই', taskSub = 'টাস্ক ও ফোকাস টাইমার';
    try {
      const pl = JSON.parse(localStorage.getItem('geb_planner_v1') || '{}');
      const todayIso = new Date().toISOString().slice(0, 10);
      const exams = Array.isArray(pl.exams) ? pl.exams.filter(e => e.date >= todayIso).sort((a, b) => a.date.localeCompare(b.date)) : [];
      const tasks = Array.isArray(pl.tasks) ? pl.tasks.filter(t => !t.done) : [];
      if (exams.length) {
        const diff = Math.round((new Date(exams[0].date + 'T00:00:00') - new Date(todayIso + 'T00:00:00')) / 86400000);
        examText = diff === 0 ? `${exams[0].title} · আজ` : `${exams[0].title} · ${bnNum(diff)} দিন`;
      }
      taskSub = tasks.length ? `${bnNum(tasks.length)}টি বাকি টাস্ক` : 'সব টাস্ক সম্পন্ন';
    } catch (_) {}

    let wrongCount = 0, histCount = 0;
    try {
      if (window.GEBStore) {
        wrongCount = (window.GEBStore.wrong() || []).length;
        histCount = (window.GEBStore.hist() || []).length;
      }
    } catch (_) {}

    const activeLabel = ACAD_TABS.find(t => t.id === currentAcad);
    const syncInfo = formatSyncBadge();

    hub.innerHTML = `<div class="ac-hub-top">
      <div>
        <div class="ac-hub-k">ACADEMIC COMMAND HUB · GENESIS 22</div>
        <h2>${esc(lang === 'bn' ? 'একাডেমিক টুলস ওয়ার্কস্পেস' : 'Academic Tools Workspace')}</h2>
        <p>${esc(lang === 'bn' ? 'সিলেবাস, রুটিন, ক্যালেন্ডার, পরীক্ষা প্রস্তুতি, স্টাডি প্ল্যানার ও CGPA একসাথে।' : 'Syllabus, routine, calendar, exam prep, planner and CGPA in one place.')}</p>
      </div>
      <div class="ac-hub-acts">
        <a href="#settings" class="ac-hub-sync${syncInfo.active ? ' on' : ''}">${esc(syncInfo.text)}</a>
        <span class="ac-hub-cur">${esc(activeLabel ? (lang === 'bn' ? activeLabel.bn : activeLabel.en) : '')}</span>
        <button type="button" class="btn ghost sm" data-acad-search>কোর্স খুঁজুন (Ctrl+K)</button>
      </div>
    </div>
    <div class="ac-hub-grid">
      <button type="button" class="ac-stat${currentAcad === 'syllabus' ? ' on' : ''}" data-acad-jump="syllabus">
        <span class="ac-stat-k">সক্রিয় সিলেবাস</span>
        <b class="ac-stat-v">${esc(sem12 ? sem12.name : '১ম বর্ষ ২য় সেমিস্টার')}</b>
        <span class="ac-stat-s">${bnNum(semCourses)}টি কোর্স · ${bnNum(semCr)} ক্রেডিট</span>
      </button>
      <button type="button" class="ac-stat${currentAcad === 'gpa' ? ' on' : ''}" data-acad-jump="gpa">
        <span class="ac-stat-k">CGPA ও লক্ষ্য</span>
        <b class="ac-stat-v">${esc(cgpaText)}</b>
        <span class="ac-stat-s">${esc(cgpaSub)}</span>
      </button>
      <button type="button" class="ac-stat${currentAcad === 'planner' ? ' on' : ''}" data-acad-jump="planner">
        <span class="ac-stat-k">প্ল্যানার ও পরীক্ষা</span>
        <b class="ac-stat-v">${esc(examText)}</b>
        <span class="ac-stat-s">${esc(taskSub)}</span>
      </button>
      <button type="button" class="ac-stat${currentAcad === 'exam' ? ' on' : ''}" data-acad-jump="exam">
        <span class="ac-stat-k">পরীক্ষা ও ভুল খাতা</span>
        <b class="ac-stat-v">${bnNum(wrongCount)}টি ভুল প্রশ্ন</b>
        <span class="ac-stat-s">${bnNum(histCount)}টি পরীক্ষা সম্পন্ন</span>
      </button>
    </div>`;
  }

  function renderNav() {
    const nav = $('#snav');
    if (!nav) return;
    nav.innerHTML = NAV.map(item => `<a href="#${item.id}" class="${currentView === item.id ? 'on' : ''}">
      <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[item.id]}</svg>
      <span>${esc(lang === 'bn' ? item.bn : item.en)}</span>
    </a>`).join('');
  }

  function applyLang(l) {
    lang = l === 'bn' ? 'bn' : 'en';
    try { localStorage.setItem('geb_lang', JSON.stringify(lang)); } catch (_) {}
    $$('#langSw button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.l === lang)));
    renderNav();
    const s = $('.search span');
    if (s) s.textContent = lang === 'bn' ? 'কোর্স, টুল বা যেকোনো কিছু খুঁজুন…' : 'Search courses, tools or anything…';
    $$('#acadTabs [data-acad]').forEach(b => {
      const t = ACAD_TABS.find(x => x.id === b.dataset.acad);
      if (t) b.textContent = lang === 'bn' ? t.bn : t.en;
    });
    $$('#setTabs [data-set]').forEach(b => {
      const t = SET_TABS.find(x => x.id === b.dataset.set);
      if (t) b.textContent = lang === 'bn' ? t.bn : t.en;
    });
    $$('#v-home [data-en]').forEach(el => { el.textContent = lang === 'bn' ? el.dataset.bn : el.dataset.en; });
    const map = {
      heroDept: lang === 'bn' ? 'জেনেটিক ইঞ্জিনিয়ারিং ও বায়োটেকনোলজি বিভাগ' : 'Department of Genetic Engineering & Biotechnology',
      cta1: lang === 'bn' ? 'একাডেমিক টুলস খুলুন' : 'Open academic tools',
      ctaBus: lang === 'bn' ? 'SUST বাস শিডিউল' : 'SUST Bus Schedule',
      ctaCover: lang === 'bn' ? 'কভার পেজ মেকার' : 'Cover Page Maker',
      ctaFunds: lang === 'bn' ? 'ব্যাচ ফান্ডস' : 'Batch Funds',
      ctaSched: lang === 'bn' ? 'ক্লাস শিডিউল' : 'Class schedule',
      cta2: lang === 'bn' ? 'ব্যাচ গ্যালারি' : 'Batch gallery',
      qa: lang === 'bn' ? 'প্রয়োজনীয় বিভাগ' : 'Workspace index',
      hol: lang === 'bn' ? 'আসন্ন একাডেমিক ছুটি' : 'Academic calendar',
      fcal: lang === 'bn' ? 'পূর্ণ ক্যালেন্ডার →' : 'Full calendar →'
    };
    Object.keys(map).forEach(k => { const el = $(`[data-i18n-key="${k}"]`); if (el) el.textContent = map[k]; });
  }

  function updateVisibility() {
    const vHome = $('#v-home');
    const acadHub = $('#acadHub');
    const acadBar = $('#acadTabs');
    const setBar = $('#setTabs');
    const notices = $('#notices');

    const acadIds = ACAD_TABS.map(t => t.id);
    const setIds = SET_TABS.map(t => t.id);
    const singleViews = ['schedule', 'bus', 'board', 'library', 'covermaker', 'funds', 'dnacard', 'teachers', 'community', 'gallery'];

    if (vHome) vHome.hidden = currentView !== 'home';
    if (notices) notices.hidden = currentView !== 'home';
    if (acadHub) acadHub.hidden = currentView !== 'academic';
    if (acadBar) acadBar.hidden = currentView !== 'academic';
    if (setBar) setBar.hidden = currentView !== 'settings';

    acadIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.hidden = !(currentView === 'academic' && currentAcad === id);
    });
    setIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.hidden = !(currentView === 'settings' && currentSet === id);
    });
    singleViews.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.hidden = currentView !== id;
    });

    $$('#acadTabs [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.acad === currentAcad)));
    $$('#setTabs [role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.set === currentSet)));
    if (currentView === 'academic') refreshAcadHub();
    if (currentView === 'settings' && currentSet === 'settings') {
      renderStudentSyncCard();
      void renderPushCard();
    }
    renderNav();
  }

  function navigate(target) {
    const clean = String(target || 'home').replace(/^#/, '').split('?')[0] || 'home';
    if (clean === 'home') { currentView = 'home'; }
    else if (clean === 'academic') { currentView = 'academic'; }
    else if (ACAD_TABS.some(t => t.id === clean)) { currentView = 'academic'; currentAcad = clean; }
    else if (clean === 'settings') { currentView = 'settings'; currentSet = 'settings'; }
    else if (clean === 'admin') { currentView = 'settings'; currentSet = 'admin'; }
    else if (['schedule', 'bus', 'board', 'library', 'covermaker', 'funds', 'dnacard', 'teachers', 'community', 'gallery'].includes(clean)) { currentView = clean; }
    else if (clean.startsWith('cm-')) { currentView = 'covermaker'; }
    else { currentView = 'home'; }

    updateVisibility();
    void ensureViewAssets(getActiveAssetKey());
    document.body.classList.remove('nav-open');
    window.scrollTo({ top: 0 });
  }

  function refreshBell() {
    const D = window.GEB_D || {};
    const notices = D.notices || [];
    const pop = $('#bellPop'), cnt = $('#bellN');
    if (cnt) {
      if (notices.length) {
        cnt.textContent = String(notices.length);
        cnt.hidden = false;
      } else {
        cnt.hidden = true;
      }
    }
    if (pop) {
      pop.innerHTML = `<h3>সাম্প্রতিক নোটিস</h3><ul>${notices.length ? notices.map(n => `<li><b>${esc(n.date || '')} · ${esc(n.cat || 'সাধারণ')}</b><span>${esc(n.text || '')}</span></li>`).join('') : '<li>নোটিস বোর্ডে শীঘ্রই নতুন নোটিস আপডেট দেওয়া হবে।</li>'}</ul>`;
    }
  }

  function initBell() {
    refreshBell();
    const btn = $('#bellBtn'), pop = $('#bellPop');
    if (btn && pop) {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const open = pop.hidden;
        pop.hidden = !open;
        btn.setAttribute('aria-expanded', String(open));
      });
      document.addEventListener('click', e => {
        if (!pop.hidden && !e.target.closest('.popwrap')) {
          pop.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  function bindGlobal() {
    const toast = m => (window.__gebToast ? window.__gebToast(m) : null);
    const menu = $('#menuBtn'), scrim = $('#sideScrim');
    if (menu) menu.addEventListener('click', () => document.body.classList.toggle('nav-open'));
    if (scrim) scrim.addEventListener('click', () => document.body.classList.remove('nav-open'));

    const ls = $('#langSw');
    if (ls) ls.addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) applyLang(b.dataset.l); });

    document.addEventListener('click', async e => {
      if (e.target.id === 'setThemeBtn') { const tb = $('#themeBtn'); if (tb) tb.click(); }
      if (e.target.id === 'setLangBtn') { applyLang(lang === 'en' ? 'bn' : 'en'); }

      if (e.target.id === 'stuSignInBtn' && !authBusy) {
        if (!window.GEBAuth || typeof window.GEBAuth.signInWithGoogle !== 'function') {
          toast('Google Auth এখনো প্রস্তুত নয়');
          return;
        }
        authBusy = true; renderStudentSyncCard();
        try {
          const { token } = await window.GEBAuth.signInWithGoogle();
          await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
          }).catch(() => null);
          refreshAvatar();
          toast('Google সাইন-ইন ও ক্লাউড সিঙ্ক চালু হয়েছে');
        } catch (err) {
          toast((err && err.message) || 'Google সাইন-ইন বাতিল হয়েছে');
        } finally {
          authBusy = false;
          renderStudentSyncCard();
          refreshAcadHub();
        }
      }

      if (e.target.id === 'stuSyncNowBtn' && !authBusy) {
        if (!window.GEBAuth || typeof window.GEBAuth.syncNow !== 'function') return;
        authBusy = true; renderStudentSyncCard();
        try {
          await window.GEBAuth.syncNow();
          toast('আপনার সব ডেটা ক্লাউডে সিঙ্ক হয়েছে');
        } catch (_) {
          toast('সিঙ্ক করতে সমস্যা হয়েছে');
        } finally {
          authBusy = false;
          renderStudentSyncCard();
        }
      }

      if (e.target.id === 'stuSignOutBtn' && !authBusy) {
        if (!window.GEBAuth || typeof window.GEBAuth.signOut !== 'function') return;
        authBusy = true; renderStudentSyncCard();
        try {
          await window.GEBAuth.signOut();
          refreshAvatar();
          toast('সাইন-আউট হয়েছে');
        } finally {
          authBusy = false;
          renderStudentSyncCard();
          refreshAcadHub();
        }
      }

      if (e.target.id === 'pushToggleBtn' && !pushBusy) {
        if (!window.__gebPush) return;
        pushBusy = true; void renderPushCard();
        try {
          const st = await window.__gebPush.getState();
          if (st.subscribed) {
            await window.__gebPush.unsubscribe();
            toast('পুশ নোটিফিকেশন বন্ধ করা হয়েছে');
          } else {
            const topics = $$('[data-push-topic]:checked').map(el => el.dataset.pushTopic);
            await window.__gebPush.subscribe(topics);
            toast('পুশ নোটিফিকেশন চালু হয়েছে');
          }
        } catch (err) {
          toast((err && err.message) || 'পুশ সেটিংস পরিবর্তন হয়নি');
        } finally {
          pushBusy = false;
          void renderPushCard();
        }
      }

      if (e.target.id === 'pushTestBtn' && !pushBusy) {
        if (!window.__gebPush) return;
        pushBusy = true; void renderPushCard();
        try {
          await window.__gebPush.sendTest();
          toast('টেস্ট পুশ পাঠানো হয়েছে!');
        } catch (err) {
          toast((err && err.message) || 'টেস্ট পুশ পাঠানো যায়নি');
        } finally {
          pushBusy = false;
          void renderPushCard();
        }
      }
    });

    document.addEventListener('change', async e => {
      if (e.target && e.target.matches('[data-push-topic]')) {
        if (!window.__gebPush) return;
        const topics = $$('[data-push-topic]:checked').map(el => el.dataset.pushTopic);
        try {
          await window.__gebPush.setTopics(topics);
          toast('নোটিফিকেশন পছন্দ সেভ হয়েছে');
        } catch (_) {}
      }
    });

    window.addEventListener('hashchange', () => navigate(location.hash));
    ['geb:gpa-updated', 'geb:planner-updated', 'geb:exam-updated', 'geb:auth-sync'].forEach(evName => {
      window.addEventListener(evName, () => {
        if (evName === 'geb:auth-sync') {
          refreshAvatar();
          renderStudentSyncCard();
        }
        if (currentView === 'academic') refreshAcadHub();
      });
    });
    window.addEventListener('geb-push-change', () => {
      if (currentView === 'settings' && currentSet === 'settings') void renderPushCard();
    });
  }

  window.GEBShell = {
    VIEW_ASSETS,
    ensureViewAssets,
    ready() {
      initBrands();
      buildHomeView();
      initBell();
      bindGlobal();
      applyLang(lang);
      refreshAcadHub();
      navigate(location.hash || '#home');
    },
    refreshAcadHub,
    refreshData(newD) {
      if (!newD) return;
      window.GEB_D = newD;
      refreshBell();
      refreshAcadHub();
      if (typeof window.__gebUpdateAppData === 'function') {
        try { window.__gebUpdateAppData(newD); } catch (e) { console.error(e); }
      }
      (window.GEBReady || []).forEach(f => {
        try { f(newD); } catch (e) { console.error(e); }
      });
    }
  };
})();
