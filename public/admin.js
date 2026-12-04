/* GENESIS 22: Admin Panel (#adminMount) — Cloud SQL & Persistent Storage Management */
(function () {
  'use strict';
  const TOKEN_KEY = 'geb_admin_token_v1';
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার'];
  const CAT_LABELS = {
    lectures: 'লেকচার নোট',
    slides: 'স্লাইড',
    books: 'বই ও রেফারেন্স',
    notes: 'হ্যান্ডনোট / PDF'
  };
  const GAL_CATS = ['ব্যাচ', 'ক্লাস ও ল্যাব', 'ফিল্ড ট্রিপ', 'ফুটবল'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const toast = m => (window.__gebToast ? window.__gebToast(m) : null);

  let currentD = null;
  let token = '';
  try { token = sessionStorage.getItem(TOKEN_KEY) || ''; } catch (_) {}
  let adminUser = '';
  let authType = 'password';
  let activeTab = 'library';
  let draftRoutine = null;
  let userList = [];
  let submissionsList = [];
  let busLiveData = { notice: { active: false, mode: 'normal', bannerTitle: '', bannerText: '', specialTripNote: '' }, lostFound: [] };
  let inboxFilter = 'all';
  let pendingConfirm = null; // { message, onConfirm }
  let pushSubscriberCount = 0;
  let busy = false;

  function notifyAuth() {
    try {
      window.dispatchEvent(new CustomEvent('geb:admin-auth', {
        detail: { token: token, username: adminUser, authType: authType }
      }));
    } catch (_) {}
  }

  function setToken(t, u, type) {
    token = t || '';
    adminUser = u || '';
    authType = type || 'password';
    try {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
    notifyAuth();
  }

  async function api(url, opts) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {});
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(url, Object.assign({}, opts, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && url !== '/api/admin/login' && url !== '/api/admin/password') {
        setToken('', '');
        render();
      }
      throw new Error(data.error || 'অনুরোধ সম্পন্ন হয়নি');
    }
    return data;
  }

  function readAsBase64(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ''));
      r.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
      r.readAsDataURL(file);
    });
  }

  function allCourses() {
    const out = [];
    const cur = (currentD && currentD.curriculum) || [];
    const sem12 = cur.find(s => s.y === 1 && s.s === 2);
    if (sem12) (sem12.courses || []).forEach(c => out.push({ ...c, id: c.id || c.code.replace(/\s+/g, ''), sem: sem12.name }));
    cur.forEach(s => {
      if (s === sem12) return;
      (s.courses || []).forEach(c => out.push({ ...c, id: c.id || c.code.replace(/\s+/g, ''), sem: s.name }));
    });
    return out;
  }

  function ensureDraftRoutine() {
    const rt = (currentD && currentD.routine) || { title: 'ক্লাস রুটিন', period: '', note: '', slots: [] };
    draftRoutine = {
      title: rt.title || 'ক্লাস রুটিন',
      period: rt.period || '',
      note: rt.note || '',
      slots: Array.isArray(rt.slots) ? rt.slots.map(s => [...s]) : []
    };
  }

  function applyUpdatedData(newData) {
    if (!newData) return;
    currentD = newData;
    ensureDraftRoutine();
    if (window.GEBShell && typeof window.GEBShell.refreshData === 'function') {
      window.GEBShell.refreshData(newData);
    }
  }

  function askConfirm(message, onConfirm) {
    pendingConfirm = { message, onConfirm };
    render();
  }

  async function refreshUsers() {
    try {
      const res = await api('/api/admin/users', { method: 'GET' });
      userList = Array.isArray(res.users) ? res.users : [];
    } catch (_) {
      userList = [];
    }
  }

  async function refreshSubmissions() {
    if (!token) return;
    try {
      const res = await api('/api/admin/submissions', { method: 'GET' });
      submissionsList = Array.isArray(res.submissions) ? res.submissions : [];
    } catch (_) {
      submissionsList = [];
    }
  }

  async function refreshBusLive() {
    try {
      const res = await fetch('/api/bus/live', { cache: 'no-store' }).then(r => r.json());
      if (res && res.ok) {
        busLiveData = {
          notice: res.notice || { active: false, mode: 'normal', bannerTitle: '', bannerText: '', specialTripNote: '' },
          lostFound: Array.isArray(res.lostFound) ? res.lostFound : []
        };
      }
    } catch (_) {}
  }

  async function refreshPushStats() {
    try {
      const res = await fetch('/api/push/vapid-key', { cache: 'no-store' }).then(r => r.json());
      if (res && res.ok) {
        pushSubscriberCount = Number(res.subscriberCount) || 0;
      }
    } catch (_) {}
  }

  function renderLogin(mount) {
    mount.innerHTML = `<div class="adm-login panel">
      <h3>অ্যাডমিন লগইন</h3>
      <p class="count" style="margin:0 0 14px">স্থায়ী Cloud SQL ডেটাবেস ও স্টোরেজে রুটিন, নোট, স্লাইড, প্রশ্নব্যাংক, গ্যালারি, ভার্চুয়াল ল্যাব ও নোটিস পরিচালনা করতে লগইন করুন।</p>
      <form id="admLoginForm" class="adm-form">
        <label class="adm-f"><span>ইউজারনেম (Username)</span><input class="fld" id="admUser" type="text" autocomplete="username" placeholder="admin" required></label>
        <label class="adm-f"><span>পাসওয়ার্ড (Password)</span><input class="fld" id="admPass" type="password" autocomplete="current-password" placeholder="••••••••" required></label>
        <p class="adm-err" id="admErr" hidden></p>
        <div class="frow">
          <button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'যাচাই হচ্ছে…' : 'পাসওয়ার্ড দিয়ে লগইন'}</button>
          <button type="button" class="btn ghost" id="admGoogleBtn"${busy ? ' disabled' : ''}>Google দিয়ে লগইন</button>
        </div>
      </form>
    </div>`;
  }

  function renderLibraryTab() {
    const courses = allCourses();
    const lib = (currentD && currentD.library) || {};
    const rows = [];
    Object.keys(lib).forEach(code => {
      const entry = lib[code] || {};
      ['lectures', 'slides', 'books', 'notes'].forEach(cat => {
        (entry[cat] || []).forEach((item, idx) => rows.push({ code, cat, idx, item }));
      });
    });

    return `<div class="adm-grid">
      <div class="panel">
        <h3>ফাইল / PDF / স্লাইড / বই আপলোড</h3>
        <form id="admLibForm" class="adm-form">
          <label class="adm-f"><span>কোর্স</span>
            <select class="fld" id="admLibCourse" required>
              ${courses.map(c => `<option value="${esc(c.code)}">${esc(c.code)} — ${esc(c.title)} (${esc(c.sem)})</option>`).join('')}
            </select>
          </label>
          <label class="adm-f"><span>ক্যাটাগরি</span>
            <select class="fld" id="admLibCat" required>
              <option value="lectures">লেকচার নোট (Lecture Note)</option>
              <option value="slides">স্লাইড (Slide / PPTX / PDF)</option>
              <option value="books">বই ও রেফারেন্স (Book)</option>
              <option value="notes">হ্যান্ডনোট / PDF (Handnote / PDF)</option>
            </select>
          </label>
          <label class="adm-f"><span>শিরোনাম (Title)</span><input class="fld" id="admLibTitle" type="text" placeholder="যেমন: Lecture 03 — Enzymes Slide" required></label>
          <label class="adm-f"><span>শিক্ষক / প্রেরক (ঐচ্ছিক)</span><input class="fld" id="admLibBy" type="text" placeholder="যেমন: Prof. X / শর্ট নোট"></label>
          <label class="adm-f"><span>ফাইল আপলোড করুন (সর্বোচ্চ ২৫ MB: PDF, PPTX, DOCX, ছবি)</span>
            <input class="fld" id="admLibFile" type="file" accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.png,.jpg,.jpeg,.webp">
          </label>
          <label class="adm-f"><span>অথবা সরাসরি লিংক দিন (Google Drive / URL)</span>
            <input class="fld" id="admLibUrl" type="url" placeholder="https://...">
          </label>
          <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'আপলোড হচ্ছে…' : 'আপলোড ও সেভ করুন'}</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>আপলোড করা ফাইলসমূহ (${bn(rows.length)}টি)</h3>
        ${rows.length
          ? `<ul class="adm-list">${rows.map(r => `<li class="adm-item">
              <div>
                <b>${esc(r.item.title || 'ফাইল')}</b>
                <small>${esc(r.code)} · ${esc(CAT_LABELS[r.cat] || r.cat)}${r.item.by ? ' · ' + esc(r.item.by) : ''}</small>
              </div>
              <div class="frow">
                <a class="btn ghost sm" href="${esc(r.item.url)}" target="_blank" rel="noopener">দেখুন</a>
                <button type="button" class="btn ghost sm" data-lib-del data-course="${esc(r.code)}" data-cat="${esc(r.cat)}" data-idx="${r.idx}" data-id="${esc(r.item.id || '')}">মুছুন</button>
              </div>
            </li>`).join('')}</ul>`
          : '<p class="count">এখনো কোনো ফাইল আপলোড করা হয়নি।</p>'}
      </div>
    </div>`;
  }

  function renderRoutineTab() {
    if (!draftRoutine) ensureDraftRoutine();
    const courses = allCourses();
    const slots = draftRoutine.slots || [];
    return `<div class="adm-grid">
      <div class="panel">
        <h3>রুটিন তথ্য ও নতুন ক্লাস যোগ</h3>
        <div class="adm-form">
          <label class="adm-f"><span>রুটিনের শিরোনাম</span><input class="fld" id="admRtTitle" type="text" value="${esc(draftRoutine.title)}"></label>
          <label class="adm-f"><span>সময়কাল / সেমিস্টার</span><input class="fld" id="admRtPeriod" type="text" value="${esc(draftRoutine.period)}"></label>
          <label class="adm-f"><span>নোট (ঐচ্ছিক)</span><textarea class="fld" id="admRtNote" rows="2">${esc(draftRoutine.note)}</textarea></label>
        </div>
        <hr class="adm-hr">
        <form id="admRtSlotForm" class="adm-form">
          <div class="adm-row2">
            <label class="adm-f"><span>বার</span>
              <select class="fld" id="admSlotDay">${DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('')}</select>
            </label>
            <label class="adm-f"><span>ধরন</span>
              <select class="fld" id="admSlotKind"><option value="T">থিওরি (T)</option><option value="L">ল্যাব (L)</option></select>
            </label>
          </div>
          <div class="adm-row2">
            <label class="adm-f"><span>শুরু</span><input class="fld" id="admSlotStart" type="text" value="09:00" placeholder="09:00" required></label>
            <label class="adm-f"><span>শেষ</span><input class="fld" id="admSlotEnd" type="text" value="09:50" placeholder="09:50" required></label>
          </div>
          <label class="adm-f"><span>কোর্স কোড</span>
            <input class="fld" id="admSlotCode" list="admCourseList" placeholder="GEB 0512 1231" required>
            <datalist id="admCourseList">${courses.map(c => `<option value="${esc(c.code)}">${esc(c.title)}</option>`).join('')}</datalist>
          </label>
          <div class="frow">
            <button type="submit" class="btn ghost sm">+ ক্লাস স্লট যোগ করুন</button>
            <button type="button" class="btn pri sm" id="admRtSave"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : 'রুটিন সেভ করুন'}</button>
          </div>
        </form>
      </div>
      <div class="panel">
        <h3>স্লট তালিকা (${bn(slots.length)}টি)</h3>
        <ul class="adm-list">
          ${slots.length
            ? slots.map((s, i) => `<li class="adm-item">
                <div><b>${DAYS[s[0]] || 'রবিবার'} · ${bn(s[1])} – ${bn(s[2])}</b><small>${esc(s[3])} · ${s[4] === 'L' ? 'ল্যাব' : 'থিওরি'}</small></div>
                <button type="button" class="btn ghost sm" data-slot-del="${i}">মুছুন</button>
              </li>`).join('')
            : '<li class="count">কোনো স্লট নেই।</li>'}
        </ul>
      </div>
    </div>`;
  }

  function renderNoticesTab() {
    const notices = (currentD && currentD.notices) || [];
    return `<div class="adm-grid">
      <div class="panel">
        <h3>নতুন নোটিস প্রকাশ</h3>
        <form id="admNoticeForm" class="adm-form">
          <label class="adm-f"><span>শিরোনাম</span><input class="fld" id="admNtTitle" type="text" placeholder="যেমন: আগামীকাল ক্লাস রুম পরিবর্তন"></label>
          <label class="adm-f"><span>বিবরণ *</span><textarea class="fld" id="admNtText" rows="3" placeholder="বিস্তারিত নোটিস লিখুন…" required></textarea></label>
          <div class="adm-row2">
            <label class="adm-f"><span>ক্যাটাগরি</span>
              <select class="fld" id="admNtCat"><option value="সাধারণ">সাধারণ</option><option value="ক্লাস">ক্লাস</option><option value="পরীক্ষা">পরীক্ষা</option><option value="ল্যাব">ল্যাব</option><option value="ইভেন্ট">ইভেন্ট</option></select>
            </label>
            <label class="adm-f"><span>ধরন</span>
              <select class="fld" id="admNtType"><option value="info">সাধারণ (Info)</option><option value="new">নতুন (New)</option><option value="warn">জরুরি (Urgent)</option></select>
            </label>
          </div>
          <label class="adm-f"><span>লিংক (ঐচ্ছিক, যেমন #schedule বা https://...)</span><input class="fld" id="admNtLink" type="text" placeholder="#schedule"></label>
          <label class="chk"><input type="checkbox" id="admNtPin"> উপরে পিন করে রাখুন</label>
          <label class="chk"><input type="checkbox" id="admNtPush" checked> সব সাবস্ক্রাইবারকে পুশ নোটিফিকেশন পাঠান (${bn(pushSubscriberCount)} জন সক্রিয়)</label>
          <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'প্রকাশ হচ্ছে…' : 'নোটিস প্রকাশ করুন'}</button></div>
        </form>
        <hr class="adm-hr">
        <h3>সরাসরি পুশ ব্রডকাস্ট</h3>
        <p class="count" style="margin:0 0 10px">নোটিস যোগ না করেই সরাসরি ব্রাউজার/মোবাইলে জরুরি পুশ অ্যালার্ট পাঠান (সক্রিয় ডিভাইস: ${bn(pushSubscriberCount)}টি)।</p>
        <form id="admPushBroadcastForm" class="adm-form">
          <label class="adm-f"><span>পুশ শিরোনাম *</span><input class="fld" id="admPushTitle" type="text" placeholder="যেমন: জরুরি ক্লাস আপডেট" required></label>
          <label class="adm-f"><span>বার্তা *</span><textarea class="fld" id="admPushBody" rows="2" placeholder="আজ ১০:৩০-এর ক্লাস রুম ১০২-এ হবে।" required></textarea></label>
          <div class="adm-row2">
            <label class="adm-f"><span>টপিক</span>
              <select class="fld" id="admPushTopic"><option value="notices">নোটিস ও ক্লাস</option><option value="exams">পরীক্ষা ও CT</option><option value="bus">SUST বাস</option></select>
            </label>
            <label class="adm-f"><span>খোলার লিংক</span>
              <select class="fld" id="admPushUrl"><option value="/#board">নোটিস বোর্ড</option><option value="/#schedule">ক্লাস শিডিউল</option><option value="/#bus">SUST বাস</option><option value="/#planner">আমার প্ল্যানার</option></select>
            </label>
          </div>
          <div class="frow"><button type="submit" class="btn ghost sm"${busy ? ' disabled' : ''}>পুশ নোটিফিকেশন পাঠান</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>প্রকাশিত নোটিস (${bn(notices.length)}টি)</h3>
        <ul class="adm-list">
          ${notices.length
            ? notices.map(n => `<li class="adm-item">
                <div><b>${esc(n.title || n.text.slice(0, 50))}</b><small>${esc(n.date || '')} · ${esc(n.cat || 'সাধারণ')}${n.pinned ? ' · পিন করা' : ''}</small></div>
                <button type="button" class="btn ghost sm" data-nt-del="${n.id}">মুছুন</button>
              </li>`).join('')
            : '<li class="count">কোনো নোটিস নেই।</li>'}
        </ul>
      </div>
    </div>`;
  }

  function renderPapersTab() {
    const courses = allCourses();
    const papers = (currentD && currentD.papers) || [];
    return `<div class="adm-grid">
      <div class="panel">
        <h3>প্রশ্নব্যাংক পেপার যোগ করুন</h3>
        <form id="admPaperForm" class="adm-form">
          <label class="adm-f"><span>কোর্স</span>
            <select class="fld" id="admQpCourse" required>
              ${courses.map(c => `<option value="${esc(c.code)}::${esc(c.id)}">${esc(c.code)} — ${esc(c.title)}</option>`).join('')}
            </select>
          </label>
          <div class="adm-row2">
            <label class="adm-f"><span>সাল (Year)</span><input class="fld" id="admQpYear" type="number" min="2015" max="2035" value="${new Date().getFullYear()}" required></label>
            <label class="adm-f"><span>পরীক্ষার ধরন</span>
              <select class="fld" id="admQpType"><option value="F">ফাইনাল (Final)</option><option value="T">টার্ম টেস্ট / কুইজ</option></select>
            </label>
          </div>
          <div class="adm-row2">
            <label class="adm-f"><span>লেবেল (ঐচ্ছিক)</span><input class="fld" id="admQpLabel" type="text" placeholder="Final 2026 / TT-1"></label>
            <label class="adm-f"><span>মোট নম্বর</span><input class="fld" id="admQpMarks" type="number" min="0" value="70"></label>
          </div>
          <label class="adm-f"><span>প্রশ্নসমূহ (প্রতি লাইনে একটি প্রশ্ন; পার্ট থাকলে " | " দিয়ে আলাদা করুন)</span>
            <textarea class="fld" id="admQpQuestions" rows="4" placeholder="Define enzyme kinetics [5] | Derive Michaelis-Menten equation [10]&#10;Write short notes on allosteric inhibition [5]"></textarea>
          </label>
          <label class="adm-f"><span>প্রশ্নপত্র PDF / ছবি আপলোড (ঐচ্ছিক, সর্বোচ্চ ২৫ MB)</span>
            <input class="fld" id="admQpFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp">
          </label>
          <label class="adm-f"><span>নোট (ঐচ্ছিক)</span><input class="fld" id="admQpNote" type="text" placeholder="যেমন: 3rd Semester Batch 22"></label>
          <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : 'প্রশ্নপত্র যোগ করুন'}</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>প্রশ্নব্যাংক তালিকা (${bn(papers.length)}টি)</h3>
        ${papers.length
          ? `<ul class="adm-list">${papers.map(p => `<li class="adm-item">
              <div>
                <b>${esc(p.code)} · ${esc(p.l || (p.t === 'F' ? 'Final ' + p.y : 'Term Test'))}</b>
                <small>${bn(p.y)} · ${(p.q || []).length}টি প্রশ্ন${p.url ? ' · PDF সংযুক্ত' : ''}</small>
              </div>
              <div class="frow">
                ${p.url ? `<a class="btn ghost sm" href="${esc(p.url)}" target="_blank" rel="noopener">PDF</a>` : ''}
                <button type="button" class="btn ghost sm" data-qp-del="${esc(p.id)}">মুছুন</button>
              </div>
            </li>`).join('')}</ul>`
          : '<p class="count">প্রশ্নব্যাংক এখনো খালি। বাম পাশ থেকে প্রশ্ন বা PDF যোগ করুন।</p>'}
      </div>
    </div>`;
  }

  function renderGalleryTab() {
    const photos = (currentD && currentD.gallery) || [];
    return `<div class="adm-grid">
      <div class="panel">
        <h3>গ্যালারিতে নতুন ছবি যোগ করুন</h3>
        <form id="admGalForm" class="adm-form">
          <label class="adm-f"><span>ক্যাপশন *</span><input class="fld" id="admGalCap" type="text" placeholder="যেমন: Genetics Lab Day 2026" required></label>
          <label class="adm-f"><span>ক্যাটাগরি</span>
            <select class="fld" id="admGalCat">${GAL_CATS.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
          </label>
          <label class="adm-f"><span>ছবি আপলোড করুন (JPG / PNG / WebP)</span>
            <input class="fld" id="admGalFile" type="file" accept=".png,.jpg,.jpeg,.webp">
          </label>
          <label class="adm-f"><span>অথবা ছবির লিংক দিন (URL)</span><input class="fld" id="admGalUrl" type="url" placeholder="https://..."></label>
          <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'আপলোড হচ্ছে…' : 'গ্যালারিতে যোগ করুন'}</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>আপলোড করা গ্যালারি ছবি (${bn(photos.length)}টি)</h3>
        ${photos.length
          ? `<ul class="adm-list">${photos.map(g => `<li class="adm-item">
              <div style="display:flex;align-items:center;gap:10px">
                <img src="${esc(g.url)}" width="48" height="36" alt="" loading="lazy" decoding="async" style="object-fit:cover;border-radius:4px;border:1px solid var(--line)">
                <div><b>${esc(g.t)}</b><small>${esc(g.k)}</small></div>
              </div>
              <button type="button" class="btn ghost sm" data-gal-del="${esc(g.id)}">মুছুন</button>
            </li>`).join('')}</ul>`
          : '<p class="count">এখনো কোনো অতিরিক্ত ছবি আপলোড করা হয়নি (বিল্ট-ইন ১১টি ব্যাচ ছবি গ্যালারিতে আছে)।</p>'}
      </div>
    </div>`;
  }

  function renderVlabTab() {
    const courses = allCourses();
    const labs = (currentD && currentD.virtualLabs) || [];
    return `<div class="adm-grid">
      <div class="panel">
        <h3>ভার্চুয়াল ল্যাব এক্সপেরিমেন্ট যোগ করুন</h3>
        <form id="admVlabForm" class="adm-form">
          <label class="adm-f"><span>এক্সপেরিমেন্টের শিরোনাম *</span><input class="fld" id="admVlTitle" type="text" placeholder="যেমন: Plasmid DNA Isolation (Alkaline Lysis)" required></label>
          <label class="adm-f"><span>সংশ্লিষ্ট কোর্স (ঐচ্ছিক)</span>
            <select class="fld" id="admVlCourse"><option value="">সাধারণ ল্যাব</option>${courses.map(c => `<option value="${esc(c.code)}">${esc(c.code)} — ${esc(c.title)}</option>`).join('')}</select>
          </label>
          <label class="adm-f"><span>সারসংক্ষেপ *</span><textarea class="fld" id="admVlSummary" rows="2" placeholder="ল্যাব এক্সপেরিমেন্টটির মূল উদ্দেশ্য ও বিবরণ…" required></textarea></label>
          <label class="adm-f"><span>উদ্দেশ্যসমূহ (প্রতি লাইনে একটি)</span><textarea class="fld" id="admVlObj" rows="2" placeholder="Isolate pure plasmid DNA&#10;Verify band size via electrophoresis"></textarea></label>
          <label class="adm-f"><span>উপকরণ (প্রতি লাইনে একটি)</span><textarea class="fld" id="admVlMat" rows="2" placeholder="Solution I, II, III&#10;Microcentrifuge"></textarea></label>
          <label class="adm-f"><span>ধাপে ধাপে প্রোটোকল</span><textarea class="fld" id="admVlProto" rows="3" placeholder="Step 1: Resuspend cell pellet in Solution I..."></textarea></label>
          <label class="adm-f"><span>ল্যাব ম্যানুয়াল PDF (ঐচ্ছিক)</span><input class="fld" id="admVlFile" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp"></label>
          <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : 'এক্সপেরিমেন্ট যোগ করুন'}</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>ভার্চুয়াল ল্যাব তালিকা (${bn(labs.length)}টি)</h3>
        ${labs.length
          ? `<ul class="adm-list">${labs.map(v => `<li class="adm-item">
              <div><b>${esc(v.title)}</b><small>${esc(v.courseCode || 'General Lab')}</small></div>
              <button type="button" class="btn ghost sm" data-vl-del="${esc(v.id)}">মুছুন</button>
            </li>`).join('')}</ul>`
          : '<p class="count">এখনো কোনো ভার্চুয়াল ল্যাব এক্সপেরিমেন্ট যোগ হয়নি।</p>'}
      </div>
    </div>`;
  }

  function renderCommunityTab() {
    const links = (currentD && Array.isArray(currentD.communityLinks) && currentD.communityLinks.length)
      ? currentD.communityLinks
      : [
          { id: 'fb_geb_group', section: 'groups', title: 'GEB, SUST (Official Group)', description: 'সকল ব্যাচের শিক্ষক-শিক্ষার্থী, আলোচনা ও বিভাগীয় আপডেটের অফিসিয়াল ফেসবুক গ্রুপ।', url: 'https://www.facebook.com/share/g/14zVSv7qHMq/', buttonLabel: 'গ্রুপে যোগ দিন' },
          { id: 'fb_adv_group', section: 'groups', title: 'Advanced and Droppers of GEB, SUST', description: 'অ্যাডভান্সড ও ড্রপার্স শিক্ষার্থীদের সমন্বিত একাডেমিক ও ব্যাচ সহায়তা গ্রুপ।', url: 'https://www.facebook.com/share/g/1KN3o64z6V/', buttonLabel: 'গ্রুপে যোগ দিন' },
          { id: 'fb_geb_page', section: 'groups', title: 'GEB, SUST (Facebook Page)', description: 'ডিপার্টমেন্ট অব জেনেটিক ইঞ্জিনিয়ারিং অ্যান্ড বায়োটেকনোলজি-র অফিসিয়াল ফেসবুক পেজ।', url: 'https://www.facebook.com/profile.php?id=61566167251143', buttonLabel: 'পেজ ভিজিট করুন' },
          { id: 'fb_gen22_page', section: 'batch_pages', title: 'GENESIS 22 · GEB 22nd Batch', description: 'আমাদের GEB ২২তম ব্যাচ (SUST ৩৬তম ব্যাচ)-এর অফিসিয়াল ফেসবুক পেজ ও কার্যক্রম।', url: 'https://www.facebook.com/profile.php?id=61596481988164', buttonLabel: 'ব্যাচ পেজ দেখুন' }
        ];
    return `<div class="panel" style="max-width:760px">
      <h3>অফিশিয়াল Facebook গ্রুপ ও পেজ লিংক</h3>
      <p class="count" style="margin:0 0 14px">এখানে যেকোনো অফিশিয়াল Facebook গ্রুপ বা পেজ URL আপডেট করে সেভ করলে সাথে সাথে কমিউনিটি সেকশনে কার্যকর হবে।</p>
      <form id="admCommForm" class="adm-form">
        ${links.map(l => `<div class="adm-comm-row" data-comm-id="${esc(l.id)}" data-comm-sec="${esc(l.section)}">
          <label class="adm-f">
            <span>${esc(l.title)} — লিংক URL</span>
            <input class="fld" data-comm-url type="url" value="${esc(l.url || '')}" placeholder="https://www.facebook.com/...">
          </label>
          <input type="hidden" data-comm-title value="${esc(l.title)}">
          <input type="hidden" data-comm-desc value="${esc(l.description)}">
          <input type="hidden" data-comm-btn value="${esc(l.buttonLabel)}">
        </div>`).join('')}
        <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : 'সব Facebook লিংক সেভ করুন'}</button></div>
      </form>
    </div>`;
  }

  function renderInboxTab() {
    const kindLabels = {
      notes: 'নোট / প্রশ্ন',
      lost_found: 'হারানো-প্রাপ্তি',
      feedback: 'মতামত ও পরামর্শ'
    };
    const filtered = inboxFilter === 'all'
      ? submissionsList
      : submissionsList.filter(s => s.kind === inboxFilter);
    const pendingCount = submissionsList.filter(s => s.status !== 'resolved').length;
    return `<div class="panel" style="max-width:920px">
      <div class="frow" style="justify-content:space-between;align-items:center;margin-bottom:12px">
        <div>
          <h3 style="margin:0">শিক্ষার্থী ইনবক্স ও জমা (${bn(submissionsList.length)}টি · অপেক্ষমান ${bn(pendingCount)}টি)</h3>
          <p class="count" style="margin:4px 0 0">কমিউনিটি ফর্ম থেকে পাঠানো মতামত, হারানো-প্রাপ্তি ও নোট/PDF এখানে জমা হয়।</p>
        </div>
        <button type="button" class="btn ghost sm" id="admInboxRefresh">রিফ্রেশ</button>
      </div>
      <div class="fchips" style="margin-bottom:14px">
        ${[['all', 'সবগুলো'], ['notes', 'নোট / প্রশ্ন'], ['lost_found', 'হারানো-প্রাপ্তি'], ['feedback', 'মতামত ও পরামর্শ']].map(f =>
          `<button type="button" class="chip" data-inbox-filter="${f[0]}" aria-pressed="${inboxFilter === f[0]}">${f[1]}</button>`
        ).join('')}
      </div>
      ${filtered.length
        ? `<ul class="adm-list">${filtered.map(s => {
            const kLabel = kindLabels[s.kind] || s.kind;
            const isResolved = s.status === 'resolved';
            const dt = s.createdAt ? new Date(s.createdAt).toLocaleString() : '';
            const metaParts = [
              s.senderName ? `প্রেরক: ${s.senderName}` : '',
              s.regNo ? `রেজি.: ${s.regNo}` : '',
              s.mobile ? `মোবাইল: ${s.mobile}` : '',
              s.course ? `কোর্স: ${s.course}` : '',
              s.location ? `স্থান: ${s.location}` : '',
              s.eventDate ? `সময়: ${s.eventDate}` : '',
              dt
            ].filter(Boolean);
            return `<li class="adm-item" style="align-items:flex-start;gap:12px;flex-wrap:wrap">
              <div style="flex:1;min-width:240px">
                <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px">
                  <span style="font:700 11.5px var(--f-mono);padding:2px 7px;border-radius:4px;background:var(--accent-soft);color:var(--accent-ink)">${esc(kLabel)}</span>
                  <span style="font:700 11.5px var(--f-mono);padding:2px 7px;border-radius:4px;background:${isResolved ? 'rgba(22,163,74,.14)' : 'rgba(217,119,6,.16)'};color:${isResolved ? '#15803d' : '#b45309'}">${isResolved ? 'সমাধান হয়েছে' : 'অপেক্ষমান'}</span>
                  ${s.title ? `<b>${esc(s.title)}</b>` : ''}
                </div>
                <p style="margin:4px 0 6px;white-space:pre-wrap;line-height:1.5">${esc(s.message)}</p>
                ${metaParts.length ? `<small style="display:block;color:var(--muted)">${esc(metaParts.join(' · '))}</small>` : ''}
                ${s.attachmentUrl ? `<div style="margin-top:6px"><a class="btn ghost sm" href="${esc(s.attachmentUrl)}" target="_blank" rel="noopener">সংযুক্ত ফাইল দেখুন ↗</a></div>` : ''}
              </div>
              <div class="frow" style="gap:6px">
                <button type="button" class="btn ghost sm" data-sub-status="${esc(s.id)}" data-next-status="${isResolved ? 'pending' : 'resolved'}">${isResolved ? 'পুনরায় খুলুন' : 'সমাধান হয়েছে'}</button>
                <button type="button" class="btn ghost sm" data-sub-del="${esc(s.id)}">মুছুন</button>
              </div>
            </li>`;
          }).join('')}</ul>`
        : '<p class="count">এই বিভাগে এখনো কোনো জমা পাওয়া যায়নি।</p>'}
    </div>`;
  }

  function renderFundsTab() {
    const funds = (currentD && currentD.funds) || {};
    const cfg = funds.config || {};
    const contribs = Array.isArray(funds.contributions) ? funds.contributions : [];
    const exps = Array.isArray(funds.expenses) ? funds.expenses : [];
    const collected = contribs.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const spent = exps.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const balance = collected - spent;
    return `<div class="panel" style="max-width:780px">
      <h3>ব্যাচ ফান্ডস ম্যানেজমেন্ট (Batch Funds)</h3>
      <p class="count" style="margin:0 0 16px">আপনি ইতিমধ্যেই অ্যাডমিন হিসেবে লগইন আছেন। ব্যাচ ফান্ডস সেকশনে গিয়ে প্রতিটি শিক্ষার্থীর জমা এন্ট্রি, খরচের হিসাব, bKash ও Nagad QR নম্বর সেটআপ এবং রসিদ/ভাউচার সরাসরি এডিট করতে পারবেন।</p>
      <div class="adm-row2" style="margin-bottom:16px">
        <div class="panel" style="background:var(--card2)">
          <small class="count">মোট জমা · ${bn(contribs.length)}টি এন্ট্রি</small>
          <div style="font:700 22px/1.2 var(--f-mono);margin-top:4px">৳ ${collected.toLocaleString('en-US')}</div>
        </div>
        <div class="panel" style="background:var(--card2)">
          <small class="count">মোট খরচ (${bn(exps.length)}টি) · বাকি ব্যালেন্স</small>
          <div style="font:700 22px/1.2 var(--f-mono);margin-top:4px">৳ ${spent.toLocaleString('en-US')} / ৳ ${balance.toLocaleString('en-US')}</div>
        </div>
      </div>
      <p class="count" style="margin:0 0 14px">bKash: <b>${esc(cfg.bkashNumber || 'সেট করা নেই')}</b> · Nagad: <b>${esc(cfg.nagadNumber || 'সেট করা নেই')}</b> · জনপ্রতি টার্গেট: <b>৳ ${Number(cfg.targetPerStudent || 0)}</b></p>
      <div class="frow">
        <a class="btn pri sm" href="#funds">ব্যাচ ফান্ডস ওয়ার্কবেঞ্চে যান →</a>
      </div>
    </div>`;
  }

  function renderPasswordTab() {
    return `<div class="adm-grid">
      <div class="panel">
        <h3>অ্যাডমিন পাসওয়ার্ড পরিবর্তন</h3>
        <form id="admPwdForm" class="adm-form">
          <label class="adm-f"><span>বর্তমান পাসওয়ার্ড</span><input class="fld" id="admCurPass" type="password" required></label>
          <label class="adm-f"><span>নতুন ইউজারনেম (না বদলাতে চাইলে ফাঁকা রাখুন)</span><input class="fld" id="admNewUser" type="text" placeholder="${esc(adminUser || 'admin')}"></label>
          <label class="adm-f"><span>নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)</span><input class="fld" id="admNewPass" type="password" minlength="6" required></label>
          <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>পাসওয়ার্ড আপডেট করুন</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>Google লগইনকৃত ব্যবহারকারী ও CR অ্যাক্সেস (${bn(userList.length)})</h3>
        <p class="count" style="margin:0 0 10px">যারা Google দিয়ে সাইন-ইন করেছেন, তাদের মধ্যে CR-দের Co-Admin রোল দিতে পারবেন।</p>
        ${userList.length
          ? `<ul class="adm-list">${userList.map(u => `<li class="adm-item">
              <div><b>${esc(u.displayName || u.email)}</b><small>${esc(u.email)} · ${esc(u.role)}</small></div>
              <button type="button" class="btn ghost sm" data-user-role="${esc(u.uid)}" data-next-role="${u.role === 'admin' ? 'student' : 'admin'}">${u.role === 'admin' ? 'অ্যাডমিন সরান' : 'Co-Admin বানান'}</button>
            </li>`).join('')}</ul>`
          : '<p class="count">এখনো কেউ Google দিয়ে সাইন-ইন করেনি।</p>'}
      </div>
    </div>`;
  }

  function renderBusTab() {
    const n = busLiveData.notice || {};
    return `<div class="panel" style="max-width:680px">
      <h3>SUST বাস জরুরি নোটিস / ছুটির দিন ব্যানার</h3>
      <p class="count" style="margin:0 0 12px">ছুটির দিন (শুক্র/শনি), পরীক্ষা বা হঠাৎ রুট পরিবর্তনের সময় এখান থেকে SUST Bus Schedule-এর উপরে লাইভ ব্যানার চালু করতে পারবেন।</p>
      <div class="frow" style="margin-bottom:12px">
        <button type="button" class="btn ghost sm" data-bus-preset="holiday">ছুটির দিনের ১টি বাস প্রিসেট</button>
        <button type="button" class="btn ghost sm" data-bus-preset="exam">পরীক্ষা স্পেশাল প্রিসেট</button>
        <button type="button" class="btn ghost sm" data-bus-preset="off">স্বাভাবিক শিডিউল (ব্যানার বন্ধ)</button>
      </div>
      <form id="admBusNoticeForm" class="adm-form">
        <label class="adm-f" style="flex-direction:row;align-items:center;gap:8px">
          <input type="checkbox" id="admBusActive"${n.active ? ' checked' : ''}>
          <span>SUST Bus Schedule-এ লাইভ নোটিস ব্যানার দেখান</span>
        </label>
        <label class="adm-f"><span>মোড (Mode)</span>
          <select class="fld" id="admBusMode">
            <option value="normal"${n.mode === 'normal' ? ' selected' : ''}>স্বাভাবিক নোটিস (Info)</option>
            <option value="holiday"${n.mode === 'holiday' ? ' selected' : ''}>সাপ্তাহিক / সরকারি ছুটি (Holiday)</option>
            <option value="exam"${n.mode === 'exam' ? ' selected' : ''}>পরীক্ষা স্পেশাল (Exam)</option>
            <option value="emergency"${n.mode === 'emergency' ? ' selected' : ''}>জরুরি পরিবর্তন (Emergency Alert)</option>
          </select>
        </label>
        <label class="adm-f"><span>ব্যানার শিরোনাম</span>
          <input class="fld" id="admBusTitle" type="text" value="${esc(n.bannerTitle || '')}" placeholder="যেমন: আজ ছুটির দিনে কেবল ১টি বাস চলবে">
        </label>
        <label class="adm-f"><span>বিস্তারিত বার্তা</span>
          <textarea class="fld" id="admBusText" rows="2" placeholder="পরিবহন দপ্তরের ঘোষণা বা বিশেষ সময়সূচি লিখুন">${esc(n.bannerText || '')}</textarea>
        </label>
        <label class="adm-f"><span>স্পেশাল ট্রিপ নোট (ঐচ্ছিক)</span>
          <input class="fld" id="admBusSpecial" type="text" value="${esc(n.specialTripNote || '')}" placeholder="যেমন: সকাল ৮:৩০ ও বিকাল ৪:২০ কেবল চৌহাট্টা-আম্বরখানা রুট">
        </label>
        <label class="chk"><input type="checkbox" id="admBusPush"> ব্যানার চালু হলে সব বাস সাবস্ক্রাইবারকে পুশ নোটিফিকেশন পাঠান</label>
        <div class="frow"><button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : 'বাস ব্যানার সেভ করুন'}</button></div>
      </form>
    </div>`;
  }

  function render() {
    const mount = document.getElementById('adminMount');
    if (!mount) return;
    if (!token) {
      renderLogin(mount);
      return;
    }

    const pendingCount = submissionsList.filter(s => s.status !== 'resolved').length;
    const tabs = [
      ['library', 'নোট · স্লাইড · বই · PDF'],
      ['routine', 'ক্লাস রুটিন'],
      ['notices', 'নোটিস'],
      ['bus', 'বাস কন্ট্রোল'],
      ['gallery', 'গ্যালারি'],
      ['funds', 'ব্যাচ ফান্ডস'],
      ['community', 'কমিউনিটি লিংক'],
      ['inbox', pendingCount ? `ইনবক্স / জমা (${bn(pendingCount)})` : 'ইনবক্স / জমা'],
      ['password', 'অ্যাক্সেস ও পাসওয়ার্ড']
    ];
    let body = '';
    if (activeTab === 'library') body = renderLibraryTab();
    else if (activeTab === 'routine') body = renderRoutineTab();
    else if (activeTab === 'notices') body = renderNoticesTab();
    else if (activeTab === 'bus') body = renderBusTab();
    else if (activeTab === 'gallery') body = renderGalleryTab();
    else if (activeTab === 'funds') body = renderFundsTab();
    else if (activeTab === 'community') body = renderCommunityTab();
    else if (activeTab === 'inbox') body = renderInboxTab();
    else body = renderPasswordTab();

    const confirmHtml = pendingConfirm
      ? `<div class="adm-modal-backdrop" role="dialog" aria-modal="true">
          <div class="adm-modal panel">
            <h3>নিশ্চিত করুন</h3>
            <p style="margin:6px 0 16px;color:var(--muted)">${esc(pendingConfirm.message)}</p>
            <div class="frow">
              <button type="button" class="btn pri sm" id="admConfirmYes">হ্যাঁ, মুছে ফেলুন</button>
              <button type="button" class="btn ghost sm" id="admConfirmNo">বাতিল</button>
            </div>
          </div>
        </div>`
      : '';

    mount.innerHTML = `<div class="adm-top panel">
        <div><b>লগইন করা আছে: ${esc(adminUser || 'admin')}</b><small class="count" style="display:block">সব পরিবর্তন Cloud SQL PostgreSQL-এ স্থায়ীভাবে সেভ হয়।</small></div>
        <button type="button" class="btn ghost sm" id="admLogout">লগআউট</button>
      </div>
      <div class="seg extabs adm-tabs" role="tablist" aria-label="অ্যাডমিন ট্যাব">
        ${tabs.map(t => `<button type="button" role="tab" data-adm-tab="${t[0]}" aria-selected="${activeTab === t[0]}">${t[1]}</button>`).join('')}
      </div>
      ${body}
      ${confirmHtml}`;
  }

  function bindEvents() {
    const mount = document.getElementById('adminMount');
    if (!mount || mount.dataset.bound) return;
    mount.dataset.bound = '1';

    mount.addEventListener('submit', async e => {
      e.preventDefault();
      if (busy) return;

      if (e.target.id === 'admLoginForm') {
        const u = document.getElementById('admUser').value.trim();
        const p = document.getElementById('admPass').value;
        busy = true; render();
        try {
          const res = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username: u, password: p }) });
          setToken(res.token, res.username, 'password');
          toast('অ্যাডমিন লগইন সফল হয়েছে');
          await Promise.all([refreshUsers(), refreshSubmissions()]);
        } catch (err) {
          busy = false; render();
          const el = document.getElementById('admErr');
          if (el) { el.textContent = err.message; el.hidden = false; }
          return;
        }
        busy = false; render();
        return;
      }

      if (e.target.id === 'admLibForm') {
        const course = document.getElementById('admLibCourse').value;
        const category = document.getElementById('admLibCat').value;
        const title = document.getElementById('admLibTitle').value.trim();
        const by = document.getElementById('admLibBy').value.trim();
        const fileInp = document.getElementById('admLibFile');
        let url = document.getElementById('admLibUrl').value.trim();
        const file = fileInp && fileInp.files && fileInp.files[0];
        if (!file && !url) { toast('একটি ফাইল বাছুন অথবা একটি লিংক দিন'); return; }
        busy = true; render();
        try {
          if (file) {
            if (file.size > 25 * 1024 * 1024) throw new Error('ফাইলের আকার ২৫ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(file);
            const up = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ filename: file.name, dataBase64: b64 }) });
            url = up.url;
          }
          const res = await api('/api/admin/library', { method: 'POST', body: JSON.stringify({ course, category, title, by, url }) });
          applyUpdatedData(res.data);
          toast('লাইব্রেরিতে ফাইল স্থায়ীভাবে যোগ হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admRtSlotForm') {
        if (!draftRoutine) ensureDraftRoutine();
        draftRoutine.title = document.getElementById('admRtTitle').value;
        draftRoutine.period = document.getElementById('admRtPeriod').value;
        draftRoutine.note = document.getElementById('admRtNote').value;
        const day = Number(document.getElementById('admSlotDay').value) || 0;
        const kind = document.getElementById('admSlotKind').value === 'L' ? 'L' : 'T';
        const start = document.getElementById('admSlotStart').value.trim();
        const end = document.getElementById('admSlotEnd').value.trim();
        const code = document.getElementById('admSlotCode').value.trim();
        if (!code) return;
        draftRoutine.slots.push([day, start, end, code, kind]);
        render();
        toast('স্লট তালিকায় যোগ হয়েছে (রুটিন সেভ করতে "রুটিন সেভ করুন" চাপুন)');
        return;
      }

      if (e.target.id === 'admNoticeForm') {
        const title = document.getElementById('admNtTitle').value.trim();
        const text = document.getElementById('admNtText').value.trim();
        const cat = document.getElementById('admNtCat').value;
        const type = document.getElementById('admNtType').value;
        const link = document.getElementById('admNtLink').value.trim();
        const pinned = document.getElementById('admNtPin').checked;
        const sendPush = Boolean(document.getElementById('admNtPush')?.checked);
        busy = true; render();
        try {
          const res = await api('/api/admin/notices', { method: 'POST', body: JSON.stringify({ title, text, cat, type, link, pinned, sendPush }) });
          applyUpdatedData(res.data);
          if (window.GEBAuth && typeof window.GEBAuth.publishHubSnapshot === 'function') {
            void window.GEBAuth.publishHubSnapshot({ notices: res.data?.notices, routine: res.data?.routine });
          }
          const pushInfo = res.pushResult ? ` (${bn(res.pushResult.sent)}টি ডিভাইসে পুশ পাঠানো হয়েছে)` : '';
          toast('নোটিস প্রকাশিত হয়েছে' + pushInfo);
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admPushBroadcastForm') {
        const title = document.getElementById('admPushTitle').value.trim();
        const body = document.getElementById('admPushBody').value.trim();
        const topic = document.getElementById('admPushTopic').value;
        const url = document.getElementById('admPushUrl').value;
        busy = true; render();
        try {
          const res = await api('/api/admin/push/send', {
            method: 'POST',
            body: JSON.stringify({ title, body, topic, url })
          });
          pushSubscriberCount = Number(res.subscriberCount) || pushSubscriberCount;
          toast(`পুশ পাঠানো হয়েছে (${bn(res.result?.sent || 0)}টি ডিভাইস)`);
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admPaperForm') {
        const [courseCode, courseId] = document.getElementById('admQpCourse').value.split('::');
        const year = Number(document.getElementById('admQpYear').value) || new Date().getFullYear();
        const examType = document.getElementById('admQpType').value === 'T' ? 'T' : 'F';
        const label = document.getElementById('admQpLabel').value.trim();
        const totalMarks = Number(document.getElementById('admQpMarks').value) || 0;
        const note = document.getElementById('admQpNote').value.trim();
        const questions = document.getElementById('admQpQuestions').value.split('\n').map(x => x.trim()).filter(Boolean);
        const fileInp = document.getElementById('admQpFile');
        const file = fileInp && fileInp.files && fileInp.files[0];
        if (!questions.length && !file) { toast('অন্তত একটি প্রশ্ন লিখুন বা PDF আপলোড করুন'); return; }
        busy = true; render();
        try {
          let attachmentUrl = '';
          if (file) {
            if (file.size > 25 * 1024 * 1024) throw new Error('ফাইলের আকার ২৫ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(file);
            const up = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ filename: file.name, dataBase64: b64 }) });
            attachmentUrl = up.url;
          }
          const res = await api('/api/admin/papers', {
            method: 'POST',
            body: JSON.stringify({ courseCode, courseId, year, examType, label, totalMarks, note, questions, attachmentUrl })
          });
          applyUpdatedData(res.data);
          toast('প্রশ্নপত্র যোগ হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admGalForm') {
        const caption = document.getElementById('admGalCap').value.trim();
        const category = document.getElementById('admGalCat').value;
        const fileInp = document.getElementById('admGalFile');
        let url = document.getElementById('admGalUrl').value.trim();
        const file = fileInp && fileInp.files && fileInp.files[0];
        if (!file && !url) { toast('একটি ছবি বাছুন বা URL দিন'); return; }
        busy = true; render();
        try {
          if (file) {
            if (file.size > 25 * 1024 * 1024) throw new Error('ছবির আকার ২৫ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(file);
            const up = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ filename: file.name, dataBase64: b64 }) });
            url = up.url;
          }
          const res = await api('/api/admin/gallery', { method: 'POST', body: JSON.stringify({ url, category, caption }) });
          applyUpdatedData(res.data);
          toast('গ্যালারিতে ছবি যোগ হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admVlabForm') {
        const title = document.getElementById('admVlTitle').value.trim();
        const courseCode = document.getElementById('admVlCourse').value;
        const summary = document.getElementById('admVlSummary').value.trim();
        const objectives = document.getElementById('admVlObj').value.split('\n').map(x => x.trim()).filter(Boolean);
        const materials = document.getElementById('admVlMat').value.split('\n').map(x => x.trim()).filter(Boolean);
        const protocol = document.getElementById('admVlProto').value.trim();
        const fileInp = document.getElementById('admVlFile');
        const file = fileInp && fileInp.files && fileInp.files[0];
        busy = true; render();
        try {
          let attachmentUrl = '';
          if (file) {
            if (file.size > 25 * 1024 * 1024) throw new Error('ফাইলের আকার ২৫ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(file);
            const up = await api('/api/admin/upload', { method: 'POST', body: JSON.stringify({ filename: file.name, dataBase64: b64 }) });
            attachmentUrl = up.url;
          }
          const res = await api('/api/admin/vlabs', {
            method: 'POST',
            body: JSON.stringify({ title, courseCode, summary, objectives, materials, protocol, attachmentUrl })
          });
          applyUpdatedData(res.data);
          toast('ভার্চুয়াল ল্যাব এক্সপেরিমেন্ট যোগ হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admCommForm') {
        const rows = Array.from(e.target.querySelectorAll('.adm-comm-row'));
        const links = rows.map(r => ({
          id: r.dataset.commId,
          section: r.dataset.commSec,
          title: r.querySelector('[data-comm-title]').value,
          description: r.querySelector('[data-comm-desc]').value,
          url: r.querySelector('[data-comm-url]').value.trim(),
          buttonLabel: r.querySelector('[data-comm-btn]').value
        }));
        busy = true; render();
        try {
          const res = await api('/api/admin/community', { method: 'PUT', body: JSON.stringify({ links }) });
          applyUpdatedData(res.data);
          toast('কমিউনিটি লিংক আপডেট হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admBusNoticeForm') {
        const active = Boolean(document.getElementById('admBusActive')?.checked);
        const mode = document.getElementById('admBusMode')?.value || 'normal';
        const bannerTitle = document.getElementById('admBusTitle')?.value.trim() || '';
        const bannerText = document.getElementById('admBusText')?.value.trim() || '';
        const specialTripNote = document.getElementById('admBusSpecial')?.value.trim() || '';
        const sendPush = Boolean(document.getElementById('admBusPush')?.checked);
        busy = true; render();
        try {
          const res = await api('/api/admin/bus-notice', {
            method: 'PUT',
            body: JSON.stringify({ active, mode, bannerTitle, bannerText, specialTripNote, sendPush })
          });
          busLiveData.notice = res.notice;
          window.dispatchEvent(new CustomEvent('geb:bus-live-updated'));
          const pushInfo = res.pushResult ? ` (${bn(res.pushResult.sent)}টি ডিভাইসে পুশ পাঠানো হয়েছে)` : '';
          toast('SUST বাস নোটিস ব্যানার আপডেট হয়েছে' + pushInfo);
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      if (e.target.id === 'admPwdForm') {
        const currentPassword = document.getElementById('admCurPass').value;
        const newUsername = document.getElementById('admNewUser').value.trim();
        const newPassword = document.getElementById('admNewPass').value;
        busy = true; render();
        try {
          const res = await api('/api/admin/password', { method: 'POST', body: JSON.stringify({ currentPassword, newUsername, newPassword }) });
          adminUser = res.username;
          toast('পাসওয়ার্ড আপডেট হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
      }
    });

    mount.addEventListener('click', async e => {
      if (e.target.closest('#admConfirmYes') && pendingConfirm) {
        const fn = pendingConfirm.onConfirm;
        pendingConfirm = null;
        await fn();
        return;
      }
      if (e.target.closest('#admConfirmNo')) {
        pendingConfirm = null;
        render();
        return;
      }

      if (e.target.closest('#admGoogleBtn')) {
        if (!window.GEBAuth || typeof window.GEBAuth.signInWithGoogle !== 'function') {
          toast('Google Auth এখনো প্রস্তুত নয়');
          return;
        }
        busy = true; render();
        try {
          const { token: idToken } = await window.GEBAuth.signInWithGoogle();
          const sessRes = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + idToken }
          }).then(r => r.json());
          if (!sessRes.ok) throw new Error(sessRes.error || 'Google লগইন ব্যর্থ');
          if (!sessRes.isAdmin) {
            throw new Error('এই Google অ্যাকাউন্টে অ্যাডমিন অ্যাক্সেস নেই (প্রথমে অ্যাডমিন পাসওয়ার্ড দিয়ে লগইন করে "অ্যাক্সেস" ট্যাব থেকে Co-Admin বানান)');
          }
          setToken(idToken, sessRes.user.email, 'firebase');
          toast('Google অ্যাডমিন লগইন সফল হয়েছে');
          await Promise.all([refreshUsers(), refreshSubmissions()]);
        } catch (err) {
          busy = false; render();
          const el = document.getElementById('admErr');
          if (el) { el.textContent = err.message; el.hidden = false; }
          return;
        }
        busy = false; render();
        return;
      }

      const tabBtn = e.target.closest('[data-adm-tab]');
      if (tabBtn) {
        activeTab = tabBtn.dataset.admTab;
        if (activeTab === 'password') await refreshUsers();
        if (activeTab === 'inbox') await refreshSubmissions();
        if (activeTab === 'bus') await refreshBusLive();
        if (activeTab === 'notices') await refreshPushStats();
        render();
        return;
      }

      const busPreset = e.target.closest('[data-bus-preset]');
      if (busPreset) {
        const kind = busPreset.dataset.busPreset;
        if (kind === 'holiday') {
          busLiveData.notice = {
            active: true,
            mode: 'holiday',
            bannerTitle: 'আজ সাপ্তাহিক / সরকারি ছুটির দিনের স্পেশাল বাস চলবে',
            bannerText: 'পরিবহন দপ্তরের নির্দেশ অনুযায়ী ছুটির দিনে সীমিত রুটে কেবল ১টি বাস চলাচল করবে।',
            specialTripNote: 'ক্যাম্পাস ↔ চৌহাট্টা ↔ আম্বরখানা রুট চালু'
          };
        } else if (kind === 'exam') {
          busLiveData.notice = {
            active: true,
            mode: 'exam',
            bannerTitle: 'পরীক্ষা স্পেশাল বাস শিডিউল কার্যকর',
            bannerText: 'পরীক্ষা উপলক্ষে সকাল ও দুপুরের সব ট্রিপ নির্ধারিত সময়ে ছাড়বে; আগেভাগে স্টপেজে উপস্থিত থাকুন।',
            specialTripNote: 'সকল নিয়মিত রুট সচল আছে'
          };
        } else {
          busLiveData.notice = { active: false, mode: 'normal', bannerTitle: '', bannerText: '', specialTripNote: '' };
        }
        render();
        return;
      }

      const inbFilter = e.target.closest('[data-inbox-filter]');
      if (inbFilter) {
        inboxFilter = inbFilter.dataset.inboxFilter;
        render();
        return;
      }

      if (e.target.closest('#admInboxRefresh') && !busy) {
        busy = true; render();
        await refreshSubmissions();
        busy = false; render();
        return;
      }

      const subStatus = e.target.closest('[data-sub-status]');
      if (subStatus && !busy) {
        busy = true; render();
        try {
          await api('/api/admin/submissions/' + encodeURIComponent(subStatus.dataset.subStatus), {
            method: 'PATCH',
            body: JSON.stringify({ status: subStatus.dataset.nextStatus })
          });
          await refreshSubmissions();
          toast('স্ট্যাটাস আপডেট হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      const subDel = e.target.closest('[data-sub-del]');
      if (subDel && !busy) {
        askConfirm('এই ইনবক্স তথ্যটি স্থায়ীভাবে মুছবেন?', async () => {
          busy = true; render();
          try {
            await api('/api/admin/submissions/' + encodeURIComponent(subDel.dataset.subDel), { method: 'DELETE' });
            await refreshSubmissions();
            toast('ইনবক্স থেকে মুছে ফেলা হয়েছে');
          } catch (err) { toast(err.message); }
          finally { busy = false; render(); }
        });
        return;
      }

      if (e.target.closest('#admLogout')) {
        if (authType === 'firebase' && window.GEBAuth) {
          try { await window.GEBAuth.signOut(); } catch (_) {}
        } else {
          try { await api('/api/admin/logout', { method: 'POST' }); } catch (_) {}
        }
        setToken('', '');
        toast('লগআউট হয়েছে');
        render();
        return;
      }

      const libDel = e.target.closest('[data-lib-del]');
      if (libDel && !busy) {
        askConfirm('এই ফাইলটি স্থায়ীভাবে মুছবেন?', async () => {
          busy = true; render();
          try {
            const res = await api('/api/admin/library', {
              method: 'DELETE',
              body: JSON.stringify({ course: libDel.dataset.course, category: libDel.dataset.cat, index: Number(libDel.dataset.idx), id: libDel.dataset.id })
            });
            applyUpdatedData(res.data);
            toast('ফাইল মুছে ফেলা হয়েছে');
          } catch (err) { toast(err.message); }
          finally { busy = false; render(); }
        });
        return;
      }

      const qpDel = e.target.closest('[data-qp-del]');
      if (qpDel && !busy) {
        askConfirm('এই প্রশ্নপত্রটি মুছে ফেলবেন?', async () => {
          busy = true; render();
          try {
            const res = await api('/api/admin/papers/' + encodeURIComponent(qpDel.dataset.qpDel), { method: 'DELETE' });
            applyUpdatedData(res.data);
            toast('প্রশ্নপত্র মুছে ফেলা হয়েছে');
          } catch (err) { toast(err.message); }
          finally { busy = false; render(); }
        });
        return;
      }

      const galDel = e.target.closest('[data-gal-del]');
      if (galDel && !busy) {
        askConfirm('গ্যালারি থেকে এই ছবিটি মুছবেন?', async () => {
          busy = true; render();
          try {
            const res = await api('/api/admin/gallery/' + encodeURIComponent(galDel.dataset.galDel), { method: 'DELETE' });
            applyUpdatedData(res.data);
            toast('ছবি মুছে ফেলা হয়েছে');
          } catch (err) { toast(err.message); }
          finally { busy = false; render(); }
        });
        return;
      }

      const vlDel = e.target.closest('[data-vl-del]');
      if (vlDel && !busy) {
        askConfirm('এই ভার্চুয়াল ল্যাব এক্সপেরিমেন্টটি মুছবেন?', async () => {
          busy = true; render();
          try {
            const res = await api('/api/admin/vlabs/' + encodeURIComponent(vlDel.dataset.vlDel), { method: 'DELETE' });
            applyUpdatedData(res.data);
            toast('এক্সপেরিমেন্ট মুছে ফেলা হয়েছে');
          } catch (err) { toast(err.message); }
          finally { busy = false; render(); }
        });
        return;
      }

      const slotDel = e.target.closest('[data-slot-del]');
      if (slotDel && draftRoutine) {
        draftRoutine.title = document.getElementById('admRtTitle')?.value || draftRoutine.title;
        draftRoutine.period = document.getElementById('admRtPeriod')?.value || draftRoutine.period;
        draftRoutine.note = document.getElementById('admRtNote')?.value || draftRoutine.note;
        draftRoutine.slots.splice(Number(slotDel.dataset.slotDel), 1);
        render();
        return;
      }

      if (e.target.closest('#admRtSave') && draftRoutine && !busy) {
        draftRoutine.title = document.getElementById('admRtTitle')?.value || draftRoutine.title;
        draftRoutine.period = document.getElementById('admRtPeriod')?.value || draftRoutine.period;
        draftRoutine.note = document.getElementById('admRtNote')?.value || draftRoutine.note;
        busy = true; render();
        try {
          const res = await api('/api/admin/routine', { method: 'PUT', body: JSON.stringify(draftRoutine) });
          applyUpdatedData(res.data);
          toast('ক্লাস রুটিন সেভ ও আপডেট হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
        return;
      }

      const ntDel = e.target.closest('[data-nt-del]');
      if (ntDel && !busy) {
        askConfirm('এই নোটিসটি মুছে ফেলবেন?', async () => {
          busy = true; render();
          try {
            const res = await api('/api/admin/notices/' + encodeURIComponent(ntDel.dataset.ntDel), { method: 'DELETE' });
            applyUpdatedData(res.data);
            toast('নোটিস মুছে ফেলা হয়েছে');
          } catch (err) { toast(err.message); }
          finally { busy = false; render(); }
        });
        return;
      }

      const roleBtn = e.target.closest('[data-user-role]');
      if (roleBtn && !busy) {
        busy = true; render();
        try {
          await api('/api/admin/users/' + encodeURIComponent(roleBtn.dataset.userRole) + '/role', {
            method: 'POST',
            body: JSON.stringify({ role: roleBtn.dataset.nextRole })
          });
          await refreshUsers();
          toast('ইউজার অ্যাক্সেস আপডেট হয়েছে');
        } catch (err) { toast(err.message); }
        finally { busy = false; render(); }
      }
    });
  }

  window.__gebAdmin = {
    getToken: () => token,
    getUser: () => adminUser,
    getAuthType: () => authType,
    isLoggedIn: () => Boolean(token),
    setSession(t, u, type) {
      setToken(t, u, type);
      render();
    },
    async logout() {
      if (authType === 'firebase' && window.GEBAuth) {
        try { await window.GEBAuth.signOut(); } catch (_) {}
      } else if (token) {
        try { await api('/api/admin/logout', { method: 'POST' }); } catch (_) {}
      }
      setToken('', '');
      render();
    },
    refreshData: applyUpdatedData
  };

  window.GEBReady = window.GEBReady || [];
  window.GEBReady.push(async function (D) {
    currentD = D;
    if (!draftRoutine) ensureDraftRoutine();
    bindEvents();
    if (token && !adminUser) {
      try {
        const me = await api('/api/admin/me', { method: 'GET' });
        adminUser = me.username;
        authType = me.authType || 'password';
        notifyAuth();
        await Promise.all([refreshUsers(), refreshSubmissions(), refreshPushStats()]);
      } catch (_) {
        setToken('', '');
      }
    } else {
      await refreshPushStats();
    }
    render();
  });
})();
