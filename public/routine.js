/* GENESIS 22: Ultra Pro Max Class Schedule (#scheduleMount & #routineMount) */
(function () {
  'use strict';
  const DAYS = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার'];
  const DAYS_SHORT = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ'];
  const DAYS_ALL = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  const MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const ICS_BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

  const NOTES_KEY = 'geb_schedule_notes_v1';
  const PREFS_KEY = 'geb_schedule_prefs_v1';

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const toMins = hhmm => { const [h, m] = String(hhmm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const pad2 = n => (n < 10 ? '0' : '') + n;
  const toast = m => (window.__gebToast ? window.__gebToast(m) : null);

  function loadNotes() {
    try {
      const n = JSON.parse(localStorage.getItem(NOTES_KEY));
      return (n && typeof n === 'object') ? n : {};
    } catch (_) {
      return {};
    }
  }
  function saveNotes(notes) {
    try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch (_) {}
  }

  function loadPrefs() {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY));
      return {
        view: (p && ['board', 'matrix', 'focus'].includes(p.view)) ? p.view : 'board',
        kind: (p && ['all', 'T', 'L'].includes(p.kind)) ? p.kind : 'all',
        course: (p && typeof p.course === 'string') ? p.course : 'all',
        focusDay: (p && typeof p.focusDay === 'number' && p.focusDay >= 0 && p.focusDay <= 4) ? p.focusDay : null
      };
    } catch (_) {
      return { view: 'board', kind: 'all', course: 'all', focusDay: null };
    }
  }
  function savePrefs(prefs) {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  function fmtDur(mins) {
    if (mins < 60) return bn(mins) + ' মি.';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m ? `${bn(h)} ঘ. ${bn(m)} মি.` : `${bn(h)} ঘ.`;
  }

  function fmtCountdownSecs(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${bn(h)} ঘণ্টা ${bn(pad2(m))} মি. ${bn(pad2(sec))} সে.`;
    if (m > 0) return `${bn(m)} মি. ${bn(pad2(sec))} সে.`;
    return `${bn(sec)} সেকেন্ড`;
  }

  function fmtClock(now) {
    let h = now.getHours();
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${pad2(h)}:${pad2(now.getMinutes())}:${pad2(now.getSeconds())} ${ap}`;
  }

  function toIsoDate(d) {
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function downloadIcs(parsed, notes, rt) {
    const now = new Date();
    const padIcs = n => (n < 10 ? '0' : '') + n;
    const fmtDt = (d, hhmm) => {
      const [hh, mm] = String(hhmm).split(':').map(Number);
      return `${d.getFullYear()}${padIcs(d.getMonth() + 1)}${padIcs(d.getDate())}T${padIcs(hh || 0)}${padIcs(mm || 0)}00`;
    };
    const stamp = `${now.getUTCFullYear()}${padIcs(now.getUTCMonth() + 1)}${padIcs(now.getUTCDate())}T${padIcs(now.getUTCHours())}${padIcs(now.getUTCMinutes())}${padIcs(now.getUTCSeconds())}Z`;
    const escIcs = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//GENESIS 22//GEB Class Schedule//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      `X-WR-CALNAME:${escIcs((rt && rt.title) || 'GENESIS 22 Class Schedule')}`,
      'X-WR-TIMEZONE:Asia/Dhaka',
      'BEGIN:VTIMEZONE',
      'TZID:Asia/Dhaka',
      'BEGIN:STANDARD',
      'DTSTART:19700101T000000',
      'TZOFFSETFROM:+0600',
      'TZOFFSETTO:+0600',
      'TZNAME:+06',
      'END:STANDARD',
      'END:VTIMEZONE'
    ];

    parsed.forEach((s, idx) => {
      const diff = (s.day - now.getDay() + 7) % 7;
      const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
      const roomNote = notes[s.code] ? notes[s.code].trim() : '';
      lines.push(
        'BEGIN:VEVENT',
        `UID:geb22-slot-${idx}-${s.day}-${s.start.replace(':', '')}@genesis22`,
        `DTSTAMP:${stamp}`,
        `DTSTART;TZID=Asia/Dhaka:${fmtDt(startDate, s.start)}`,
        `DTEND;TZID=Asia/Dhaka:${fmtDt(startDate, s.end)}`,
        `RRULE:FREQ=WEEKLY;BYDAY=${ICS_BYDAY[s.day]};COUNT=18`,
        `SUMMARY:${escIcs(`${s.title} (${s.kind})`)}`,
        `LOCATION:${escIcs(roomNote || 'GEB Department, SUST')}`,
        `DESCRIPTION:${escIcs(`${s.code} · ${s.kind}${roomNote ? ' · ' + roomNote : ''}`)}`,
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'genesis22-class-schedule.ics';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 200);
    toast('ক্যালেন্ডার ফাইল (.ics) ডাউনলোড হয়েছে');
  }

  let liveInterval = null;
  let lastD = null;
  let activeModal = null; // { code, slotId }
  let lastModalFocus = null;

  function buildParsed(D) {
    const rt = D.routine;
    if (!rt || !Array.isArray(rt.slots) || !rt.slots.length) return null;
    const courseMap = {};
    (D.curriculum || []).forEach(sem => (sem.courses || []).forEach(c => { courseMap[c.code] = c; }));
    const CM = D.subjects || {};
    const lib = D.library || {};

    const parsed = rt.slots.map((slot, idx) => {
      const [day, start, end, code, kindCode] = slot;
      const c = courseMap[code] || null;
      const sub = (c && c.id && CM[c.id]) || CM[code] || {};
      const sM = toMins(start);
      const eM = toMins(end);
      const libEntry = lib[code] || {};
      const resCount = (libEntry.lectures || []).length + (libEntry.slides || []).length + (libEntry.books || []).length + (libEntry.notes || []).length;
      return {
        id: `${day}_${start}_${code}_${idx}`,
        day: Number(day),
        start,
        end,
        startMins: sM,
        endMins: eM,
        durMins: Math.max(0, eM - sM),
        code,
        kindCode: kindCode === 'L' ? 'L' : 'T',
        kind: kindCode === 'L' ? 'ল্যাব' : 'থিওরি',
        isLab: kindCode === 'L',
        title: c ? c.title : (sub.t || code),
        color: sub.c || 'var(--accent)',
        credits: c ? c.cr : null,
        cat: c ? c.cat : null,
        resCount
      };
    });

    return { rt, parsed, courseMap };
  }

  function findLiveAndNext(parsed, now) {
    const todayIdx = now.getDay();
    const todayIso = toIsoDate(now);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const nowSecsTotal = nowMins * 60 + now.getSeconds();
    const calEv = window.GEBCal && window.GEBCal.evOn ? window.GEBCal.evOn(todayIso) : [];
    const isHolidayToday = calEv.length > 0;
    const isWeekend = todayIdx >= 5;

    const todaySlots = parsed.filter(s => s.day === todayIdx).sort((a, b) => a.startMins - b.startMins);
    const live = (!isHolidayToday && !isWeekend)
      ? todaySlots.find(s => nowMins >= s.startMins && nowMins < s.endMins) || null
      : null;

    let nextToday = null;
    if (!isHolidayToday && !isWeekend) {
      nextToday = todaySlots.find(s => s.startMins > nowMins) || null;
    }

    let upcomingOther = null;
    if (!live && !nextToday) {
      for (let off = 1; off <= 7; off++) {
        const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off);
        const dIdx = dt.getDay();
        if (dIdx >= 5) continue;
        const dIso = toIsoDate(dt);
        const evs = window.GEBCal && window.GEBCal.evOn ? window.GEBCal.evOn(dIso) : [];
        if (evs.length) continue;
        const dayList = parsed.filter(s => s.day === dIdx).sort((a, b) => a.startMins - b.startMins);
        if (dayList.length) {
          upcomingOther = { slot: dayList[0], dayIdx: dIdx, offset: off, dayName: DAYS[dIdx] };
          break;
        }
      }
    }

    return {
      todayIdx,
      todayIso,
      nowMins,
      nowSecsTotal,
      calEv,
      isHolidayToday,
      isWeekend,
      todaySlots,
      live,
      nextToday,
      upcomingOther
    };
  }

  function closeModal() {
    const bd = document.getElementById('rtModalBackdrop');
    if (bd) bd.remove();
    activeModal = null;
    if (lastModalFocus && lastModalFocus.focus) {
      try { lastModalFocus.focus(); } catch (_) {}
    }
    lastModalFocus = null;
  }

  function renderModal(D) {
    if (!activeModal || !D) return;
    const bundle = buildParsed(D);
    if (!bundle) return;
    const { parsed } = bundle;
    const code = activeModal.code;
    const slotId = activeModal.slotId;
    const occs = parsed.filter(s => s.code === code).sort((a, b) => a.day - b.day || a.startMins - b.startMins);
    const sample = occs.find(s => s.id === slotId) || occs[0];
    if (!sample) { closeModal(); return; }

    const notes = loadNotes();
    const curNote = notes[code] || '';

    let bd = document.getElementById('rtModalBackdrop');
    if (!bd) {
      lastModalFocus = document.activeElement;
      bd = document.createElement('div');
      bd.id = 'rtModalBackdrop';
      bd.className = 'rt-modal-backdrop';
      bd.setAttribute('role', 'dialog');
      bd.setAttribute('aria-modal', 'true');
      document.body.appendChild(bd);
    }

    const metaBits = [
      esc(code),
      sample.kind,
      sample.credits != null ? `${bn(sample.credits)} ক্রেডিট` : '',
      sample.cat ? (sample.cat === 'Core' ? 'Core' : 'GED') : ''
    ].filter(Boolean).join(' · ');

    bd.innerHTML = `<div class="rt-modal">
      <div class="rt-modal-hd">
        <div>
          <div class="rt-modal-meta">${metaBits}</div>
          <h3>${esc(sample.title)}</h3>
        </div>
        <button type="button" class="btn ghost sm" data-rt-modal-close aria-label="বন্ধ করুন">বন্ধ করুন</button>
      </div>

      <div class="rt-modal-sec">
        <h4>সাপ্তাহিক ক্লাসের সময়সূচি (${bn(occs.length)}টি সেশন)</h4>
        <ul class="rt-occ-list">
          ${occs.map(o => `<li class="${o.id === slotId ? 'is-cur' : ''}">
            <span>${DAYS[o.day]} · ${o.kind}</span>
            <span>${bn(o.start)} – ${bn(o.end)} (${fmtDur(o.durMins)})</span>
          </li>`).join('')}
        </ul>
      </div>

      <form class="rt-modal-sec" data-rt-note-form="${esc(code)}">
        <h4>ব্যক্তিগত রুম নম্বর / শিক্ষক / নোট</h4>
        <div class="frow">
          <input class="fld" data-rt-note-input type="text" value="${esc(curNote)}" placeholder="যেমন: Room 304 · Lab coat লাগবে" style="flex:1;min-width:180px">
          <button type="submit" class="btn pri sm">সেভ করুন</button>
        </div>
      </form>

      <div class="rt-modal-sec">
        <div class="frow" style="justify-content:space-between">
          <button type="button" class="btn pri sm" data-rt-open-syl="${esc(code)}">পূর্ণ সিলেবাস দেখুন</button>
          <a class="btn ghost sm" href="#library" data-rt-go-lib>লাইব্রেরি (${bn(sample.resCount)}টি ফাইল) →</a>
        </div>
      </div>
    </div>`;

    const closeBtn = bd.querySelector('[data-rt-modal-close]');
    if (closeBtn) closeBtn.focus();
  }

  function bindGlobalModalEvents() {
    if (window.__gebRtModalBound) return;
    window.__gebRtModalBound = true;

    document.addEventListener('click', e => {
      const bd = document.getElementById('rtModalBackdrop');
      if (!bd) return;
      if (e.target === bd || e.target.closest('[data-rt-modal-close]') || e.target.closest('[data-rt-go-lib]')) {
        closeModal();
        return;
      }
      const sylBtn = e.target.closest('[data-rt-open-syl]');
      if (sylBtn && bd.contains(sylBtn)) {
        const code = sylBtn.dataset.rtOpenSyl;
        closeModal();
        if (typeof window.__gebOpenCourse === 'function') {
          window.__gebOpenCourse(code);
        } else {
          location.hash = '#syllabus';
        }
      }
    });

    document.addEventListener('submit', e => {
      const form = e.target.closest('[data-rt-note-form]');
      if (!form) return;
      e.preventDefault();
      const code = form.dataset.rtNoteForm;
      const inp = form.querySelector('[data-rt-note-input]');
      const val = inp ? inp.value.trim() : '';
      const notes = loadNotes();
      if (val) notes[code] = val;
      else delete notes[code];
      saveNotes(notes);
      try { window.dispatchEvent(new CustomEvent('geb:schedule-notes-updated')); } catch (_) {}
      renderAll(lastD);
      renderModal(lastD);
      toast('রুটিন নোট সেভ হয়েছে');
    });

    window.addEventListener('geb:schedule-sync', () => {
      if (lastD) {
        renderAll(lastD);
        renderModal(lastD);
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && document.getElementById('rtModalBackdrop')) {
        closeModal();
      }
    });
  }

  function renderConsoleHtml(info, now) {
    const dateLine = `${DAYS_ALL[now.getDay()]}, ${bn(now.getDate())} ${MONTHS_BN[now.getMonth()]} ${bn(now.getFullYear())}`;
    let stateClass = 'idle';
    let stateLabel = 'আজকের ক্লাস শেষ';
    let title = 'আজ আর কোনো নির্ধারিত ক্লাস বাকি নেই';
    let meta = '';
    let pct = 0;
    let showProgress = false;
    let actSlot = null;

    if (info.live) {
      const s = info.live;
      const totalSecs = Math.max(1, (s.endMins - s.startMins) * 60);
      const elapsedSecs = Math.max(0, info.nowSecsTotal - s.startMins * 60);
      const remSecs = Math.max(0, s.endMins * 60 - info.nowSecsTotal);
      pct = Math.min(100, Math.max(0, Math.round((elapsedSecs / totalSecs) * 100)));
      stateClass = 'live';
      stateLabel = 'এখন ক্লাস চলছে';
      title = s.title;
      meta = `${s.code} · ${s.kind} · শেষ হতে বাকি ${fmtCountdownSecs(remSecs)}`;
      showProgress = true;
      actSlot = s;
    } else if (info.nextToday) {
      const s = info.nextToday;
      const waitSecs = Math.max(0, s.startMins * 60 - info.nowSecsTotal);
      stateClass = 'next';
      stateLabel = 'আজকের পরবর্তী ক্লাস';
      title = s.title;
      meta = `${bn(s.start)} – ${bn(s.end)} · শুরু হতে বাকি ${fmtCountdownSecs(waitSecs)}`;
      actSlot = s;
    } else if (info.isHolidayToday) {
      stateClass = 'idle';
      stateLabel = 'একাডেমিক ছুটি';
      title = info.calEv[0].t;
      meta = info.upcomingOther
        ? `পরবর্তী ক্লাস: ${info.upcomingOther.dayName}, ${bn(info.upcomingOther.slot.start)} — ${info.upcomingOther.slot.title}`
        : 'ক্যালেন্ডার অনুযায়ী আজ নিয়মিত ক্লাস বন্ধ।';
      actSlot = info.upcomingOther ? info.upcomingOther.slot : null;
    } else if (info.isWeekend) {
      stateClass = 'idle';
      stateLabel = 'সাপ্তাহিক ছুটি (শুক্র / শনি)';
      title = info.upcomingOther ? info.upcomingOther.slot.title : 'আজ কোনো নিয়মিত ক্লাস নেই';
      meta = info.upcomingOther
        ? `আগামী ${info.upcomingOther.dayName} · ${bn(info.upcomingOther.slot.start)} – ${bn(info.upcomingOther.slot.end)} (${info.upcomingOther.slot.code})`
        : 'রবিবার থেকে নিয়মিত ক্লাস শুরু হবে।';
      actSlot = info.upcomingOther ? info.upcomingOther.slot : null;
    } else if (info.upcomingOther) {
      stateClass = 'idle';
      stateLabel = 'আজকের সব ক্লাস সম্পন্ন';
      title = `পরবর্তী: ${info.upcomingOther.slot.title}`;
      meta = `${info.upcomingOther.dayName} · ${bn(info.upcomingOther.slot.start)} – ${bn(info.upcomingOther.slot.end)} (${info.upcomingOther.slot.code})`;
      actSlot = info.upcomingOther.slot;
    }

    return `<div class="rt-console">
      <div>
        <div class="rt-console-top">
          <span class="rt-console-kicker">LIVE CLASS CONSOLE</span>
          <span class="rt-console-day">${DAYS_ALL[now.getDay()]}</span>
        </div>
        <div class="rt-console-clock" data-rt-clock>${fmtClock(now)}</div>
        <div class="rt-console-subdate">${esc(dateLine)}</div>
      </div>
      <div class="rt-console-slot">
        <div class="rt-console-state ${stateClass}" data-rt-state>${esc(stateLabel)}</div>
        <div class="rt-console-title" data-rt-title>${esc(title)}</div>
        <div class="rt-console-meta" data-rt-meta>${esc(meta)}</div>
        <div class="rt-progress-track" data-rt-prog-wrap${showProgress ? '' : ' hidden'}>
          <div class="rt-progress-fill" data-rt-prog style="width:${pct}%"></div>
        </div>
        ${actSlot ? `<button type="button" class="rt-console-act" data-rt-inspect="${esc(actSlot.id)}" data-rt-code="${esc(actSlot.code)}">
          <span>ক্লাসের বিস্তারিত, রুম নোট ও সিলেবাস</span><span aria-hidden="true">→</span>
        </button>` : ''}
      </div>
    </div>`;
  }

  function renderTodayQueueHtml(parsed, info, notes) {
    let previewDay = info.todayIdx;
    let heading = 'আজকের ক্লাস টাইমলাইন';
    let subLabel = '';

    if (info.isWeekend || info.isHolidayToday || !info.todaySlots.length) {
      if (info.upcomingOther) {
        previewDay = info.upcomingOther.dayIdx;
        heading = `পরবর্তী কার্যদিবস: ${info.upcomingOther.dayName}`;
        subLabel = info.isHolidayToday ? 'আজ ছুটি' : 'আগাম প্রিভিউ';
      } else {
        previewDay = 0;
        heading = `${DAYS[0]}-এর সময়সূচি`;
      }
    }

    const daySlots = parsed.filter(s => s.day === previewDay).sort((a, b) => a.startMins - b.startMins);
    const isActuallyToday = (previewDay === info.todayIdx) && !info.isWeekend && !info.isHolidayToday;
    if (!subLabel) subLabel = `${bn(daySlots.length)}টি ক্লাস`;

    let rowsHtml = '';
    daySlots.forEach((s, i) => {
      if (i > 0) {
        const gap = s.startMins - daySlots[i - 1].endMins;
        if (gap > 10) {
          rowsHtml += `<div class="rt-qgap"><span>বিরতি · ${fmtDur(gap)}</span></div>`;
        }
      }
      const isLive = isActuallyToday && info.nowMins >= s.startMins && info.nowMins < s.endMins;
      const isDone = isActuallyToday && info.nowMins >= s.endMins;
      const statusLabel = isLive ? 'চলমান' : isDone ? 'সম্পন্ন' : (isActuallyToday ? 'আসন্ন' : DAYS_SHORT[s.day]);
      const note = notes[s.code];

      rowsHtml += `<div class="rt-qitem${isLive ? ' is-live' : ''}${isDone ? ' is-done' : ''}">
        <div class="rt-qmain">
          <span class="rt-swatch" style="--c:${esc(s.color)}"></span>
          <button type="button" class="rt-qbtn" data-rt-inspect="${esc(s.id)}" data-rt-code="${esc(s.code)}">
            <span class="rt-qtime">${bn(s.start)} – ${bn(s.end)} · ${fmtDur(s.durMins)} · ${statusLabel}</span>
            <span class="rt-qtitle">${esc(s.title)}</span>
            <span class="rt-qmeta">${esc(s.code)} · ${s.kind}${note ? ' · ' + esc(note) : ''}</span>
          </button>
        </div>
        <div class="rt-qatt">
          <button type="button" class="rt-att-btn" data-rt-inspect="${esc(s.id)}" data-rt-code="${esc(s.code)}">বিস্তারিত →</button>
        </div>
      </div>`;
    });

    return `<div class="rt-today-panel">
      <div class="rt-panel-hd">
        <h3>${esc(heading)}</h3>
        <span>${esc(subLabel)}</span>
      </div>
      <div class="rt-qlist">
        ${rowsHtml || '<p class="count" style="margin:8px 0">এই দিনের জন্য কোনো ক্লাস নেই।</p>'}
      </div>
    </div>`;
  }

  function renderKpisHtml(parsed) {
    const totalSessions = parsed.length;
    const theorySessions = parsed.filter(s => !s.isLab).length;
    const labSessions = parsed.filter(s => s.isLab).length;
    const totalMins = parsed.reduce((acc, s) => acc + s.durMins, 0);
    const theoryMins = parsed.filter(s => !s.isLab).reduce((acc, s) => acc + s.durMins, 0);
    const labMins = parsed.filter(s => s.isLab).reduce((acc, s) => acc + s.durMins, 0);

    const uniqueCourses = {};
    parsed.forEach(s => { if (!uniqueCourses[s.code]) uniqueCourses[s.code] = s; });
    const courseList = Object.values(uniqueCourses);
    const totalCredits = courseList.reduce((acc, c) => acc + (Number(c.credits) || 0), 0);

    let peakDay = 0, peakCount = 0, peakMins = 0;
    DAYS.forEach((_, di) => {
      const ds = parsed.filter(s => s.day === di);
      const dm = ds.reduce((acc, s) => acc + s.durMins, 0);
      if (ds.length > peakCount || (ds.length === peakCount && dm > peakMins)) {
        peakDay = di; peakCount = ds.length; peakMins = dm;
      }
    });

    return `<div class="rt-kpis">
      <div class="rt-kpi">
        <span class="rt-kpi-k">সাপ্তাহিক সেশন</span>
        <span class="rt-kpi-v">${bn(totalSessions)}টি ক্লাস</span>
        <span class="rt-kpi-s">${bn(theorySessions)} থিওরি · ${bn(labSessions)} ল্যাব</span>
      </div>
      <div class="rt-kpi">
        <span class="rt-kpi-k">সাপ্তাহিক ক্লাস সময়</span>
        <span class="rt-kpi-v">${bn((totalMins / 60).toFixed(1))} ঘণ্টা</span>
        <span class="rt-kpi-s">থিওরি ${bn((theoryMins / 60).toFixed(1))} ঘ. · ল্যাব ${bn((labMins / 60).toFixed(1))} ঘ.</span>
      </div>
      <div class="rt-kpi">
        <span class="rt-kpi-k">অন্তর্ভুক্ত কোর্স</span>
        <span class="rt-kpi-v">${bn(courseList.length)}টি কোর্স</span>
        <span class="rt-kpi-s">${totalCredits ? `${bn(totalCredits)} ক্রেডিট নির্ধারিত` : '১/২ সেমিস্টার'}</span>
      </div>
      <div class="rt-kpi">
        <span class="rt-kpi-k">ব্যস্ততম দিন</span>
        <span class="rt-kpi-v">${DAYS[peakDay]}</span>
        <span class="rt-kpi-s">${bn(peakCount)}টি ক্লাস · ${fmtDur(peakMins)}</span>
      </div>
    </div>`;
  }

  function renderBoardView(filtered, info, notes) {
    const cols = DAYS.map((name, di) => {
      const daySlots = filtered.filter(s => s.day === di).sort((a, b) => a.startMins - b.startMins);
      const isToday = di === info.todayIdx && !info.isHolidayToday;
      const items = daySlots.length
        ? daySlots.map(s => {
            const isLive = isToday && info.nowMins >= s.startMins && info.nowMins < s.endMins;
            const note = notes[s.code];
            return `<li><button type="button" class="rt-slot${isLive ? ' live' : ''}" data-rt-inspect="${esc(s.id)}" data-rt-code="${esc(s.code)}" style="--c:${esc(s.color)}">
              <div class="rt-time"><span>${bn(s.start)} – ${bn(s.end)}</span><span>${fmtDur(s.durMins)}</span></div>
              <div class="rt-name"><span class="rt-swatch" style="--c:${esc(s.color)}"></span><span>${esc(s.title)}</span></div>
              <div class="rt-meta"><span>${esc(s.code)}</span><span class="rt-k${s.isLab ? ' lab' : ''}">${s.kind}</span></div>
              ${note ? `<div class="rt-slot-note">${esc(note)}</div>` : ''}
            </button></li>`;
          }).join('')
        : '<li><div class="rt-slot empty" style="--c:var(--line)"><div class="rt-name" style="color:var(--muted);margin:0">এই ফিল্টারে কোনো ক্লাস নেই</div></div></li>';
      return `<section class="rt-day${isToday ? ' today' : ''}">
        <h3><span>${name}</span>${isToday ? '<em>আজ</em>' : ''}<small>${bn(daySlots.length)}টি ক্লাস</small></h3>
        <ul>${items}</ul>
      </section>`;
    }).join('');
    return `<div class="rt-grid">${cols}</div>`;
  }

  function renderMatrixView(filtered, info) {
    const startBase = 8 * 60 + 45;
    const endBase = 16 * 60 + 15;
    const pxPerMin = 1;
    const totalHeight = endBase - startBase;
    const hours = [9, 10, 11, 12, 13, 14, 15, 16];

    const ticksHtml = hours.map(h => {
      const top = (h * 60 - startBase) * pxPerMin;
      return `<div class="rt-mx-tick" style="top:${top}px">${bn(pad2(h))}:০০</div>`;
    }).join('');

    const headersHtml = DAYS.map((name, di) => {
      const count = filtered.filter(s => s.day === di).length;
      const isToday = di === info.todayIdx && !info.isHolidayToday;
      return `<div class="rt-mx-dh${isToday ? ' today' : ''}"><span>${name}</span><small>${bn(count)}</small></div>`;
    }).join('');

    const colsHtml = DAYS.map((_, di) => {
      const daySlots = filtered.filter(s => s.day === di).sort((a, b) => a.startMins - b.startMins);
      const isToday = di === info.todayIdx && !info.isHolidayToday;
      const showNowLine = isToday && info.nowMins >= startBase && info.nowMins <= endBase;
      const nowTop = (info.nowMins - startBase) * pxPerMin;

      const blocks = daySlots.map(s => {
        const top = Math.max(0, (s.startMins - startBase) * pxPerMin);
        const h = Math.max(38, (s.endMins - s.startMins) * pxPerMin - 2);
        const isLive = isToday && info.nowMins >= s.startMins && info.nowMins < s.endMins;
        return `<button type="button" class="rt-mx-block${isLive ? ' live' : ''}" data-rt-inspect="${esc(s.id)}" data-rt-code="${esc(s.code)}" style="top:${top}px;height:${h}px;--c:${esc(s.color)}">
          <div class="rt-mx-btitle">${esc(s.title)}</div>
          <div class="rt-mx-bmeta">${bn(s.start)}–${bn(s.end)} · ${s.kind}</div>
        </button>`;
      }).join('');

      return `<div class="rt-mx-col${isToday ? ' today' : ''}" style="height:${totalHeight}px">
        ${showNowLine ? `<div class="rt-mx-now" data-rt-now-line style="top:${nowTop}px"></div>` : ''}
        ${blocks}
      </div>`;
    }).join('');

    return `<div class="rt-matrix-wrap">
      <div class="rt-matrix">
        <div class="rt-mx-corner">সময়</div>${headersHtml}
        <div class="rt-mx-times" style="height:${totalHeight}px">${ticksHtml}</div>
        ${colsHtml}
      </div>
    </div>`;
  }

  function renderFocusView(filtered, info, prefs, notes) {
    const activeDay = prefs.focusDay != null
      ? prefs.focusDay
      : (info.todayIdx >= 0 && info.todayIdx <= 4 ? info.todayIdx : 0);

    const dayTabs = DAYS_SHORT.map((name, di) => {
      const n = filtered.filter(s => s.day === di).length;
      return `<button type="button" data-rt-focus-day="${di}" aria-selected="${di === activeDay}">${name} (${bn(n)})</button>`;
    }).join('');

    const daySlots = filtered.filter(s => s.day === activeDay).sort((a, b) => a.startMins - b.startMins);
    const isToday = activeDay === info.todayIdx && !info.isHolidayToday;

    let bodyHtml = '';
    daySlots.forEach((s, i) => {
      if (i > 0) {
        const gap = s.startMins - daySlots[i - 1].endMins;
        if (gap > 10) bodyHtml += `<div class="rt-qgap"><span>বিরতি · ${fmtDur(gap)}</span></div>`;
      }
      const isLive = isToday && info.nowMins >= s.startMins && info.nowMins < s.endMins;
      const note = notes[s.code];

      bodyHtml += `<div class="rt-focus-item${isLive ? ' live' : ''}">
        <div class="rt-qmain">
          <span class="rt-swatch" style="--c:${esc(s.color)}"></span>
          <button type="button" class="rt-qbtn" data-rt-inspect="${esc(s.id)}" data-rt-code="${esc(s.code)}">
            <span class="rt-qtime">${bn(s.start)} – ${bn(s.end)} · ${fmtDur(s.durMins)}${isLive ? ' · এখন চলছে' : ''}</span>
            <span class="rt-qtitle">${esc(s.title)}</span>
            <span class="rt-qmeta">${esc(s.code)} · ${s.kind}${s.credits != null ? ` · ${bn(s.credits)} ক্রেডিট` : ''}${note ? ' · ' + esc(note) : ''}</span>
          </button>
        </div>
        <div class="rt-qatt">
          <button type="button" class="rt-att-btn" data-rt-inspect="${esc(s.id)}" data-rt-code="${esc(s.code)}">বিস্তারিত →</button>
        </div>
      </div>`;
    });

    return `<div class="rt-focus-card">
      <div class="rt-focus-bar">
        <div class="rt-seg" role="tablist" aria-label="দিন নির্বাচন">${dayTabs}</div>
        <span class="count">${DAYS[activeDay]} · ${bn(daySlots.length)}টি ক্লাস</span>
      </div>
      <div>${bodyHtml || '<p class="count" style="margin:8px 0">এই দিনে নির্বাচিত ফিল্টারে কোনো ক্লাস নেই।</p>'}</div>
    </div>`;
  }

  function renderMount(mount, D) {
    const bundle = buildParsed(D);
    if (!bundle) {
      mount.innerHTML = '<div class="empty-state"><b>ক্লাস রুটিন এখনো যোগ হয়নি</b><span>রুটিন যুক্ত হলে এখানে সপ্তাহের সময়সূচি দেখা যাবে।</span></div>';
      return;
    }

    const { rt, parsed } = bundle;
    const now = new Date();
    const info = findLiveAndNext(parsed, now);
    const notes = loadNotes();
    const prefs = loadPrefs();

    const uniqueCourses = [];
    const seen = {};
    parsed.forEach(s => {
      if (!seen[s.code]) {
        seen[s.code] = true;
        uniqueCourses.push({ code: s.code, title: s.title });
      }
    });
    if (prefs.course !== 'all' && !seen[prefs.course]) prefs.course = 'all';

    const filtered = parsed.filter(s => {
      if (prefs.kind !== 'all' && s.kindCode !== prefs.kind) return false;
      if (prefs.course !== 'all' && s.code !== prefs.course) return false;
      return true;
    });

    let viewHtml = '';
    if (prefs.view === 'matrix') viewHtml = renderMatrixView(filtered, info);
    else if (prefs.view === 'focus') viewHtml = renderFocusView(filtered, info, prefs, notes);
    else viewHtml = renderBoardView(filtered, info, notes);

    mount.innerHTML = `<div class="rt-shell">
      <div class="rt-head">
        <div>
          <h3>${esc(rt.title || 'ক্লাস রুটিন')}</h3>
          <p>${esc(rt.period || '')} · যেকোনো ক্লাসে ক্লিক করে রুম নোট, সিলেবাস ও লাইব্রেরি রিসোর্স দেখুন</p>
        </div>
        <div class="frow">
          <button type="button" class="btn ghost sm" data-rt-ics>ক্যালেন্ডার (.ics)</button>
          <button type="button" class="btn ghost sm" data-rt-print>প্রিন্ট</button>
        </div>
      </div>

      <div class="rt-hero">
        ${renderConsoleHtml(info, now)}
        ${renderTodayQueueHtml(parsed, info, notes)}
      </div>

      ${renderKpisHtml(parsed)}

      <div class="rt-toolbar">
        <div class="rt-tb-group">
          <div class="rt-seg" role="tablist" aria-label="রুটিন ভিউ">
            <button type="button" role="tab" data-rt-view="board" aria-selected="${prefs.view === 'board'}">সাপ্তাহিক বোর্ড</button>
            <button type="button" role="tab" data-rt-view="matrix" aria-selected="${prefs.view === 'matrix'}">টাইম-ম্যাট্রিক্স</button>
            <button type="button" role="tab" data-rt-view="focus" aria-selected="${prefs.view === 'focus'}">দিনভিত্তিক</button>
          </div>
          <div class="rt-seg" role="group" aria-label="ক্লাসের ধরন">
            <button type="button" data-rt-kind="all" aria-pressed="${prefs.kind === 'all'}">সব</button>
            <button type="button" data-rt-kind="T" aria-pressed="${prefs.kind === 'T'}">থিওরি</button>
            <button type="button" data-rt-kind="L" aria-pressed="${prefs.kind === 'L'}">ল্যাব</button>
          </div>
        </div>
        <div class="rt-tb-group">
          <select class="fld rt-course-sel" data-rt-course aria-label="কোর্স ফিল্টার">
            <option value="all"${prefs.course === 'all' ? ' selected' : ''}>সব কোর্স (${bn(uniqueCourses.length)})</option>
            ${uniqueCourses.map(c => `<option value="${esc(c.code)}"${prefs.course === c.code ? ' selected' : ''}>${esc(c.code)} — ${esc(c.title)}</option>`).join('')}
          </select>
          ${(prefs.kind !== 'all' || prefs.course !== 'all') ? '<button type="button" class="btn ghost sm" data-rt-reset-filter>রিসেট</button>' : ''}
        </div>
      </div>

      ${viewHtml}
      ${rt.note ? `<p class="rt-note">${esc(rt.note)}</p>` : ''}
    </div>`;
  }

  function bindMountEvents(mount) {
    if (!mount || mount.dataset.rtBound) return;
    mount.dataset.rtBound = '1';

    mount.addEventListener('click', e => {
      const viewBtn = e.target.closest('[data-rt-view]');
      if (viewBtn) {
        const p = loadPrefs();
        p.view = viewBtn.dataset.rtView;
        savePrefs(p);
        renderAll(lastD);
        return;
      }
      const kindBtn = e.target.closest('[data-rt-kind]');
      if (kindBtn) {
        const p = loadPrefs();
        p.kind = kindBtn.dataset.rtKind;
        savePrefs(p);
        renderAll(lastD);
        return;
      }
      const focusBtn = e.target.closest('[data-rt-focus-day]');
      if (focusBtn) {
        const p = loadPrefs();
        p.focusDay = Number(focusBtn.dataset.rtFocusDay);
        savePrefs(p);
        renderAll(lastD);
        return;
      }
      if (e.target.closest('[data-rt-reset-filter]')) {
        const p = loadPrefs();
        p.kind = 'all';
        p.course = 'all';
        savePrefs(p);
        renderAll(lastD);
        return;
      }
      if (e.target.closest('[data-rt-print]')) {
        window.print();
        return;
      }
      if (e.target.closest('[data-rt-ics]') && lastD) {
        const bundle = buildParsed(lastD);
        if (bundle) downloadIcs(bundle.parsed, loadNotes(), bundle.rt);
        return;
      }
      const ins = e.target.closest('[data-rt-inspect]');
      if (ins && lastD) {
        activeModal = { slotId: ins.dataset.rtInspect, code: ins.dataset.rtCode };
        renderModal(lastD);
      }
    });

    mount.addEventListener('change', e => {
      const sel = e.target.closest('[data-rt-course]');
      if (sel) {
        const p = loadPrefs();
        p.course = sel.value;
        savePrefs(p);
        renderAll(lastD);
      }
    });
  }

  function renderAll(D) {
    if (!D) return;
    lastD = D;
    ['routineMount', 'scheduleMount'].forEach(id => {
      const m = document.getElementById(id);
      if (m) {
        bindMountEvents(m);
        renderMount(m, D);
      }
    });
  }

  function startLiveClock() {
    if (liveInterval) clearInterval(liveInterval);
    let lastSig = '';
    const tick = () => {
      if (!lastD) return;
      const bundle = buildParsed(lastD);
      if (!bundle) return;
      const now = new Date();
      const info = findLiveAndNext(bundle.parsed, now);
      const sig = `${now.getDay()}|${info.live ? info.live.id : ''}|${info.nextToday ? info.nextToday.id : ''}`;
      if (lastSig && sig !== lastSig) {
        renderAll(lastD);
      }
      lastSig = sig;

      const clockStr = fmtClock(now);
      document.querySelectorAll('[data-rt-clock]').forEach(el => { el.textContent = clockStr; });

      if (info.live) {
        const s = info.live;
        const totalSecs = Math.max(1, (s.endMins - s.startMins) * 60);
        const elapsedSecs = Math.max(0, info.nowSecsTotal - s.startMins * 60);
        const remSecs = Math.max(0, s.endMins * 60 - info.nowSecsTotal);
        const pct = Math.min(100, Math.max(0, Math.round((elapsedSecs / totalSecs) * 100)));
        const metaStr = `${s.code} · ${s.kind} · শেষ হতে বাকি ${fmtCountdownSecs(remSecs)}`;
        document.querySelectorAll('[data-rt-meta]').forEach(el => { el.textContent = metaStr; });
        document.querySelectorAll('[data-rt-prog]').forEach(el => { el.style.width = pct + '%'; });
      } else if (info.nextToday) {
        const s = info.nextToday;
        const waitSecs = Math.max(0, s.startMins * 60 - info.nowSecsTotal);
        const metaStr = `${bn(s.start)} – ${bn(s.end)} · শুরু হতে বাকি ${fmtCountdownSecs(waitSecs)}`;
        document.querySelectorAll('[data-rt-meta]').forEach(el => { el.textContent = metaStr; });
      }

      const startBase = 8 * 60 + 45;
      const endBase = 16 * 60 + 15;
      if (info.nowMins >= startBase && info.nowMins <= endBase) {
        const top = (info.nowMins - startBase) + 'px';
        document.querySelectorAll('[data-rt-now-line]').forEach(el => { el.style.top = top; });
      }
    };
    liveInterval = setInterval(tick, 1000);
  }

  window.GEBReady = window.GEBReady || [];
  window.GEBReady.push(function (D) {
    bindGlobalModalEvents();
    renderAll(D);
    startLiveClock();
  });
})();
