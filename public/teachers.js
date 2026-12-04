/* GENESIS 22: SUST GEB Teachers, Officers & Advisors Directory (#tcMount) */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);
  const GEB_WEB = 'https://www.sust.edu/departments/geb';

  const TEACHERS = [
    { name: 'Dr Md Abul Kalam Azad', role: 'Professor', phone: '+8801715160921', email: 'dakazad-btc@sust.edu', web: GEB_WEB },
    { name: 'Md Shamsul Haque Prodhan, PhD', role: 'Professor', phone: '+8801745395995', email: 'shamsulhp-btc@sust.edu', web: GEB_WEB },
    { name: 'Dr S M Abu Sayem', role: 'Professor', phone: '+8801717082520', email: 'asayem08@yahoo.com', web: GEB_WEB },
    { name: 'Dr Md Kamrul Islam', role: 'Professor', phone: '+8801716439353', email: 'kamrul-gen@sust.edu', web: GEB_WEB },
    { name: 'Dr. Md. Abdullah Al Mamun', role: 'Professor & Head', head: true, phone: '+8801714516919', email: 'mamamun-geb@sust.edu', web: GEB_WEB },
    { name: 'Dr. Md. Faruque Miah', role: 'Professor', phone: '+8801712865321', email: 'faruque-btc@sust.edu', web: GEB_WEB },
    { name: 'Dr Mohammad Jakir Hosen', role: 'Professor', phone: '+8801777195857', email: 'jakir-gen@sust.edu', web: GEB_WEB },
    { name: 'Dr. Md Jahangir Alam', role: 'Professor', phone: '+8801911939040', email: 'jahangir-btc@sust.edu', web: GEB_WEB },
    { name: 'Dr. Mohammad Zahangir Alam', role: 'Professor', phone: '+8801712121397', email: 'mzalam-geb@sust.edu', web: GEB_WEB },
    { name: 'Asif Iqbal, Ph.D.', role: 'Professor', phone: '+8801717552542', email: 'asif-gen@sust.edu', web: GEB_WEB },
    { name: 'Md Asraful Jahan, PhD', role: 'Professor', phone: '+8801911825536', email: 'jahan-gen@sust.edu', web: GEB_WEB },
    { name: 'Md Shakhinur Islam Mondal, PhD', role: 'Professor', phone: '+8801787964757', email: 'shakhin200-gen@sust.edu', web: GEB_WEB },
    { name: 'Dr. Md Ashrafuzzaman', role: 'Professor', phone: '+8801304189111', email: 'azamangeb-gen@sust.edu', web: GEB_WEB },
    { name: 'Anindita Chakraborty, PhD', role: 'Professor', phone: '+8801785767517', email: 'anindita-geb@sust.edu', web: GEB_WEB },
    { name: 'Dr. Gokul Chandra Biswas', role: 'Professor', phone: '+8801787114414', email: 'gcbiswas-geb@sust.edu', web: GEB_WEB },
    { name: 'Md Jahangir Alam, PhD', role: 'Professor', phone: '+8801919318542', email: 'jahangir-geb@sust.edu', web: GEB_WEB },
    { name: 'Zobada Kanak Khan', role: 'Associate Professor', phone: '+8801753882274', email: 'zkkhangeb@yahoo.com', web: GEB_WEB },
    { name: 'Dr. Md Javed FOYSAL', role: 'Associate Professor', phone: '+8801792508919', email: 'mjfoysal-geb@sust.edu', web: GEB_WEB },
    { name: 'Md Hazrat Ali', role: 'Associate Professor', phone: '+8801716299245', email: 'hazratali-geb@sust.edu', web: GEB_WEB },
    { name: 'Ziaul Faruque Joy', role: 'Associate Professor', phone: '+8801674951523', email: 'zfjoy-geb@sust.edu', web: GEB_WEB },
    { name: 'Md Toasin Hossain Aunkor', role: 'Assistant Professor', phone: '+8801628752727', email: 'toasin-geb@sust.edu', web: GEB_WEB },
    { name: 'Asif Mahmud', role: 'Assistant Professor', phone: '+8801723154515', email: 'asif-geb@sust.edu', web: GEB_WEB },
    { name: 'G. M. Nurnabi Azad Jewel', role: 'Assistant Professor', phone: '+8801712404214', email: 'najewel-geb@sust.edu', web: GEB_WEB },
    { name: 'Musammat Kulsuma Begum', role: 'Lecturer', phone: '01345779258', email: 'mkulsuma-geb@sust.edu', web: GEB_WEB }
  ];

  const OFFICERS = [
    { name: 'Gulam Rumman Chowdhury', role: 'Administrative Officer', phone: '+8801710495475', email: 'rumelahmed92@yhaoo.com', web: GEB_WEB }
  ];

  const ADVISORS = [
    { name: 'Asif Iqbal, Ph.D.', role: 'Professor · Student Advisor', phone: '+8801717552542', email: 'asif-gen@sust.edu', web: GEB_WEB, hours: 'Every Sunday 02.00pm - 03.00 pm' },
    { name: 'Md Asraful Jahan, PhD', role: 'Professor · Student Advisor', phone: '+8801911825536', email: 'jahan-gen@sust.edu', web: GEB_WEB, hours: 'Every Wednesday 12.00pm - 01.00 pm' }
  ];

  function initials(name) {
    const clean = String(name || '')
      .replace(/,?\s*Ph\.?D\.?/gi, '')
      .replace(/\b(Dr|Md|Prof|G\.|M\.|S\.)\.?/gi, '')
      .trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (!parts.length) return 'GE';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function waNumber(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.startsWith('0')) return '88' + digits;
    return digits;
  }

  const ICO = {
    call: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.1-8.7A2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 2 .7 2.8a2 2 0 01-.5 2.1L8 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.5c.9.3 1.9.6 2.9.7a2 2 0 011.7 2.1z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.4 8.4 0 01-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.4 8.4 0 013.8-.9h.5a8.5 8.5 0 018 8v.5z"/></svg>',
    sms: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/><path d="M8 10h8M8 14h5"/></svg>',
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>'
  };

  function cardHtml(t) {
    const wa = waNumber(t.phone);
    return `<article class="tc${t.head ? ' is-head' : ''}">
      <div class="tc-top">
        <div class="tc-av" aria-hidden="true"><span>${esc(initials(t.name))}</span></div>
        <div class="tc-id">
          <h3>${esc(t.name)}</h3>
          <p>${esc(t.role)}</p>
        </div>
      </div>
      <dl class="tc-meta">
        <div><dt>ফোন</dt><dd><a href="tel:${esc(t.phone)}">${esc(t.phone)}</a></dd></div>
        <div><dt>ইমেইল</dt><dd><a href="mailto:${esc(t.email)}">${esc(t.email)}</a></dd></div>
        <div><dt>ওয়েব</dt><dd><a href="${esc(t.web)}" target="_blank" rel="noopener">sust.edu/departments/geb</a></dd></div>
      </dl>
      ${t.hours ? `<div class="tc-hours"><b>কাউন্সেলিং সময়</b><span>${esc(t.hours)}</span></div>` : ''}
      <div class="tc-act">
        <a href="tel:${esc(t.phone)}" aria-label="Call ${esc(t.name)}">${ICO.call}<span>Call</span></a>
        <a href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(t.name)}">${ICO.wa}<span>WhatsApp</span></a>
        <a href="sms:${esc(t.phone)}" aria-label="SMS ${esc(t.name)}">${ICO.sms}<span>SMS</span></a>
        <a href="mailto:${esc(t.email)}" aria-label="Email ${esc(t.name)}">${ICO.mail}<span>Email</span></a>
      </div>
    </article>`;
  }

  let tab = 'teachers';
  let q = '';

  function render() {
    const mount = document.getElementById('tcMount');
    if (!mount) return;
    const source = tab === 'officers' ? OFFICERS : tab === 'advisors' ? ADVISORS : TEACHERS;
    const term = q.trim().toLowerCase();
    const list = source.filter(t => !term || (t.name + ' ' + t.role + ' ' + t.phone + ' ' + t.email + ' ' + (t.hours || '')).toLowerCase().includes(term));

    const keep = document.activeElement && document.activeElement.id === 'tcQ';
    mount.innerHTML = `<div class="tc-bar">
        <div class="seg tabs" role="tablist" aria-label="বিভাগীয় তালিকা">
          <button type="button" role="tab" data-tc-tab="teachers" aria-selected="${tab === 'teachers'}">শিক্ষকবৃন্দ · Teachers (${bn(TEACHERS.length)})</button>
          <button type="button" role="tab" data-tc-tab="officers" aria-selected="${tab === 'officers'}">কর্মকর্তা · Officers (${bn(OFFICERS.length)})</button>
          <button type="button" role="tab" data-tc-tab="advisors" aria-selected="${tab === 'advisors'}">অ্যাডভাইজার · Advisors (${bn(ADVISORS.length)})</button>
        </div>
        <input class="fld" id="tcQ" type="search" placeholder="নাম, পদবি, ফোন বা ইমেইল দিয়ে খুঁজুন…" value="${esc(q)}" aria-label="শিক্ষক খুঁজুন">
      </div>
      <div class="tc-grid">${list.length ? list.map(cardHtml).join('') : '<div class="empty-state"><b>কোনো তথ্য মেলেনি</b><span>অন্য নাম বা পদবি দিয়ে চেষ্টা করুন।</span></div>'}</div>`;

    if (keep) {
      const inp = document.getElementById('tcQ');
      if (inp) { inp.focus(); inp.setSelectionRange(q.length, q.length); }
    }

    if (!mount.dataset.bound) {
      mount.dataset.bound = '1';
      mount.addEventListener('input', e => {
        if (e.target.id === 'tcQ') { q = e.target.value; render(); }
      });
      mount.addEventListener('click', e => {
        const b = e.target.closest('[data-tc-tab]');
        if (b) { tab = b.dataset.tcTab; render(); }
      });
    }
  }

  window.GEBReady = window.GEBReady || [];
  window.GEBReady.push(function () {
    render();
  });
})();
