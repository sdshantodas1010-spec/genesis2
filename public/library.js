/* GENESIS 22: Course Library (#libMount) */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]);

  let currentD = null;
  let q = '';

  function renderLibrary() {
    const mount = document.getElementById('libMount');
    if (!mount || !currentD) return;
    const lib = currentD.library || {};
    const sem = (currentD.curriculum || []).find(s => s.y === 1 && s.s === 2) || (currentD.curriculum || [])[0];
    const courses = sem ? sem.courses : [];
    const CM = currentD.subjects || {};

    const groupHtml = (title, items) => {
      const list = Array.isArray(items) ? items : [];
      return `<div class="lb-g"><h4><span>${title}</span><em>${bn(list.length)}</em></h4>${
        list.length
          ? `<ul>${list.map(x => `<li class="lb-item"><div class="lb-t"><b>${esc(x.title || x.t || 'ফাইল')}</b>${x.by ? `<small>${esc(x.by)}</small>` : ''}</div>${x.url ? `<a class="lb-open" href="${esc(x.url)}" target="_blank" rel="noopener">খুলুন</a>` : '<span class="lb-tag">শীঘ্রই</span>'}</li>`).join('')}</ul>`
          : '<p class="lb-empty">এখনো কিছু যোগ হয়নি</p>'
      }</div>`;
    };

    const term = q.trim().toLowerCase();
    const filtered = courses.filter(c => !term || (c.code + ' ' + c.title).toLowerCase().includes(term));
    let totalItems = 0;
    courses.forEach(c => {
      const entry = lib[c.code] || {};
      totalItems += (entry.lectures || []).length + (entry.slides || []).length + (entry.books || []).length + (entry.notes || []).length;
    });

    const keep = document.activeElement && document.activeElement.id === 'lbQ';
    mount.innerHTML = `<div class="lb-bar">
        <p class="lb-sum">${bn(courses.length)}টি কোর্স · মোট ${bn(totalItems)}টি রিসোর্স</p>
        <input class="fld" id="lbQ" type="search" placeholder="কোর্স বা কোড খুঁজুন…" value="${esc(q)}" aria-label="লাইব্রেরিতে খুঁজুন">
      </div>` +
      (filtered.length
        ? filtered.map((c, idx) => {
            const entry = lib[c.code] || {};
            const count = (entry.lectures || []).length + (entry.slides || []).length + (entry.books || []).length + (entry.notes || []).length;
            const color = (c.id && CM[c.id] && CM[c.id].c) || 'var(--accent)';
            return `<details class="lb-course"${idx < 2 || term ? ' open' : ''}><summary>
              <span class="lb-dot" style="--c:${esc(color)}"></span>
              <span class="lb-name"><b>${esc(c.title)}</b><small>${esc(c.code)} · ${bn(c.cr)} ক্রেডিট</small></span>
              <span class="lb-count">${bn(count)}টি ফাইল</span>
            </summary><div class="lb-body">
              ${groupHtml('লেকচার নোট', entry.lectures)}
              ${groupHtml('স্লাইড', entry.slides)}
              ${groupHtml('বই ও রেফারেন্স', entry.books)}
              ${groupHtml('হ্যান্ডনোট / PDF', entry.notes)}
            </div></details>`;
          }).join('')
        : '<div class="empty-state"><b>কোনো কোর্স মেলেনি</b><span>অন্য কীওয়ার্ড দিয়ে চেষ্টা করুন।</span></div>') +
      `<div class="lb-add"><div><b>নোট, স্লাইড বা বই আপলোড করবেন?</b><span>অ্যাডমিন প্যানেল থেকে সরাসরি ফাইল/PDF বা লিংক যোগ করা যাবে।</span></div><div class="frow"><a class="btn pri sm" href="#admin">অ্যাডমিন প্যানেল</a><a class="btn ghost sm" href="#community">কমিউনিটি</a></div></div>`;

    if (keep) {
      const inp = document.getElementById('lbQ');
      if (inp) { inp.focus(); inp.setSelectionRange(q.length, q.length); }
    }

    if (!mount.dataset.bound) {
      mount.dataset.bound = '1';
      mount.addEventListener('input', e => {
        if (e.target.id === 'lbQ') { q = e.target.value; renderLibrary(); }
      });
    }
  }

  window.GEBReady = window.GEBReady || [];
  window.GEBReady.push(function (D) {
    currentD = D;
    renderLibrary();
  });
})();
