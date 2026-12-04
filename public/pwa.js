/* PWA: service worker registration, install button, offline badge, Web Push & CT reminders */
(function () {
  'use strict';
  const TOPICS_KEY = 'geb_push_topics_v1';
  const NOTIFIED_KEY = 'geb_exam_notified_v1';

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').then(reg => {
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          if (w) w.addEventListener('statechange', () => {
            if (w.state === 'installed' && navigator.serviceWorker.controller) window.__gebUpdate && window.__gebUpdate();
          });
        });
        setTimeout(() => { void checkExamReminders(); }, 2800);
      }).catch(() => {});
    });
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.type === 'geb:navigate' && e.data.hash) {
        location.hash = e.data.hash;
      }
    });
  }

  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  let deferred = null;
  const slot = () => document.getElementById('installSlot');

  function emitState() {
    window.dispatchEvent(new CustomEvent('geb-pwa-change', {
      detail: { canInstall: !!deferred, isInstalled: isStandalone(), isIOS: ios, isOnline: navigator.onLine }
    }));
  }

  function paint() {
    const s = slot(); if (!s) return;
    if (isStandalone()) { s.innerHTML = ''; emitState(); return; }
    if (deferred) s.innerHTML = '<button class="ibtn" id="installBtn" title="ফোনে অ্যাপ হিসেবে ইনস্টল করুন"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg><span class="txt">ইনস্টল</span></button>';
    else if (ios) s.innerHTML = '<button class="ibtn" id="iosBtn"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6"/></svg><span class="txt">ইনস্টল</span></button>';
    else s.innerHTML = '';
    emitState();
  }

  async function promptInstall() {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      paint();
      return true;
    }
    if (ios) {
      window.__gebToast && window.__gebToast('Safari-তে Share বাটন চেপে "Add to Home Screen" বাছুন।');
      return true;
    }
    return false;
  }

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; paint(); });
  window.addEventListener('appinstalled', () => { deferred = null; paint(); window.__gebToast && window.__gebToast('অ্যাপ ইনস্টল হয়েছে'); });
  document.addEventListener('click', async e => {
    if (e.target.closest('#installBtn') && deferred) { await promptInstall(); }
    else if (e.target.closest('#iosBtn')) {
      window.__gebToast && window.__gebToast('Safari-তে Share বাটন চেপে "Add to Home Screen" বাছুন।');
    }
  });

  function net() {
    const b = document.getElementById('offBadge');
    if (b) b.hidden = navigator.onLine;
    emitState();
  }
  window.addEventListener('online', net);
  window.addEventListener('offline', net);
  document.addEventListener('DOMContentLoaded', () => { paint(); net(); });
  window.__gebUpdate = () => window.__gebToast && window.__gebToast('সাইটের নতুন সংস্করণ এসেছে, পেজ রিফ্রেশ করুন');

  /* ---------- Web Push & Exam Reminders ---------- */
  function isPushSupported() {
    return typeof window !== 'undefined' &&
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;
  }

  function getSavedTopics() {
    try {
      const raw = JSON.parse(localStorage.getItem(TOPICS_KEY) || '["notices","exams","bus"]');
      if (Array.isArray(raw) && raw.length) return raw;
    } catch (_) {}
    return ['notices', 'exams', 'bus'];
  }

  function setSavedTopics(topics) {
    const valid = ['notices', 'exams', 'bus'];
    const clean = Array.isArray(topics) ? topics.filter(t => valid.includes(t)) : valid;
    try { localStorage.setItem(TOPICS_KEY, JSON.stringify(clean.length ? clean : valid)); } catch (_) {}
    return clean.length ? clean : valid;
  }

  function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
    const rawData = atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function emitPushState(state) {
    try {
      window.dispatchEvent(new CustomEvent('geb-push-change', { detail: state }));
    } catch (_) {}
  }

  async function getPushState() {
    const supported = isPushSupported();
    const topics = getSavedTopics();
    if (!supported) {
      return { supported: false, permission: 'unsupported', subscribed: false, topics };
    }
    const permission = Notification.permission;
    let subscribed = false;
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.pushManager) {
        const sub = await reg.pushManager.getSubscription();
        subscribed = Boolean(sub);
      }
    } catch (_) {}
    return { supported: true, permission, subscribed, topics };
  }

  async function syncSubWithServer(sub, topics) {
    const headers = { 'Content-Type': 'application/json' };
    try {
      if (window.GEBAuth && typeof window.GEBAuth.getIdToken === 'function') {
        const tk = await window.GEBAuth.getIdToken();
        if (tk) headers.Authorization = 'Bearer ' + tk;
      }
    } catch (_) {}
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({ subscription: sub.toJSON ? sub.toJSON() : sub, topics })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'পুশ সাবস্ক্রিপশন ব্যর্থ হয়েছে');
    return json;
  }

  async function subscribePush(customTopics) {
    if (!isPushSupported()) {
      throw new Error('এই ব্রাউজার পুশ নোটিফিকেশন সমর্থন করে না');
    }
    const topics = setSavedTopics(customTopics || getSavedTopics());
    const perm = Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();
    if (perm !== 'granted') {
      const st = await getPushState();
      emitPushState(st);
      throw new Error('ব্রাউজারে নোটিফিকেশন অনুমতি দেওয়া হয়নি');
    }
    const reg = await navigator.serviceWorker.ready;
    const keyRes = await fetch('/api/push/vapid-key', { cache: 'no-store' });
    const keyJson = await keyRes.json().catch(() => ({}));
    if (!keyRes.ok || !keyJson.publicKey) {
      throw new Error(keyJson.error || 'VAPID পাবলিক কী পাওয়া যায়নি');
    }
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(keyJson.publicKey)
      });
    }
    await syncSubWithServer(sub, topics);
    const st = await getPushState();
    emitPushState(st);
    void checkExamReminders();
    return st;
  }

  async function unsubscribePush() {
    if (!isPushSupported()) return { supported: false, permission: 'unsupported', subscribed: false, topics: getSavedTopics() };
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg && reg.pushManager) {
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub.endpoint })
        }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
    }
    const st = await getPushState();
    emitPushState(st);
    return st;
  }

  async function updatePushTopics(nextTopics) {
    const topics = setSavedTopics(nextTopics);
    if (isPushSupported()) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        await syncSubWithServer(sub, topics);
      }
    }
    const st = await getPushState();
    emitPushState(st);
    return st;
  }

  async function sendTestPush() {
    if (!isPushSupported()) throw new Error('ব্রাউজার পুশ সমর্থন করে না');
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      await subscribePush();
      sub = await reg.pushManager.getSubscription();
    }
    if (!sub) throw new Error('সক্রিয় পুশ সাবস্ক্রিপশন নেই');
    const res = await fetch('/api/push/test-self', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription: sub.toJSON ? sub.toJSON() : sub })
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || 'টেস্ট পুশ পাঠানো যায়নি');
    return true;
  }

  async function checkExamReminders() {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const topics = getSavedTopics();
    if (!topics.includes('exams')) return;
    let pl;
    try { pl = JSON.parse(localStorage.getItem('geb_planner_v1') || '{}'); } catch (_) { return; }
    const exams = Array.isArray(pl.exams) ? pl.exams : [];
    if (!exams.length) return;

    const now = new Date();
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    let notified = {};
    try { notified = JSON.parse(localStorage.getItem(NOTIFIED_KEY) || '{}') || {}; } catch (_) { notified = {}; }

    let reg = null;
    try {
      if ('serviceWorker' in navigator) reg = await navigator.serviceWorker.getRegistration();
    } catch (_) {}

    let changed = false;
    for (const ex of exams) {
      if (!ex || !ex.date || !ex.title) continue;
      const diff = Math.round((new Date(ex.date + 'T00:00:00') - new Date(todayIso + 'T00:00:00')) / 86400000);
      if (diff !== 0 && diff !== 1) continue;
      const key = `${todayIso}:${ex.id || ex.title}:${diff}`;
      if (notified[key]) continue;
      const title = diff === 0
        ? `আজ পরীক্ষা: ${ex.title}`
        : `আগামীকাল পরীক্ষা: ${ex.title}`;
      const body = `${ex.course || 'GEB, SUST'} · ${ex.date}${ex.note ? ' · ' + ex.note : ''}`;
      try {
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            tag: 'exam-reminder-' + key,
            data: { url: '/#planner' }
          });
        } else {
          new Notification(title, { body, icon: '/icons/icon-192.png' });
        }
        notified[key] = Date.now();
        changed = true;
      } catch (_) {}
    }

    if (changed) {
      // Keep only recent keys to avoid bloating localStorage
      const entries = Object.entries(notified).slice(-40);
      try { localStorage.setItem(NOTIFIED_KEY, JSON.stringify(Object.fromEntries(entries))); } catch (_) {}
    }
  }

  window.addEventListener('geb:planner-updated', () => {
    void checkExamReminders();
  });

  window.__gebPwa = {
    canInstall: () => !!deferred,
    isInstalled: isStandalone,
    isIOS: () => ios,
    isOnline: () => navigator.onLine,
    promptInstall: promptInstall
  };

  window.__gebPush = {
    isSupported: isPushSupported,
    getState: getPushState,
    subscribe: subscribePush,
    unsubscribe: unsubscribePush,
    setTopics: updatePushTopics,
    sendTest: sendTestPush,
    checkExamReminders: checkExamReminders
  };
})();
