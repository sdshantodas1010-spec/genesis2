import QRCode from 'qrcode';
import { GEB_STUDENTS } from '../shared/students';

interface FundConfig {
  fundTitle: string;
  semesterLabel: string;
  totalBatchTarget: number;
  targetPerStudent: number;
  bkashNumber: string;
  bkashType: string;
  bkashQrUrl: string;
  nagadNumber: string;
  nagadType: string;
  nagadQrUrl: string;
  paymentNote: string;
}

interface FundContribution {
  id: string;
  regNo: string;
  studentName: string;
  amount: number;
  method: string;
  trxId: string;
  paidDate: string;
  note: string;
}

interface FundExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  spentDate: string;
  spentBy: string;
  note: string;
  receiptUrl?: string;
}

interface FundsPayload {
  config: FundConfig;
  contributions: FundContribution[];
  expenses: FundExpense[];
}

type ModalState =
  | null
  | { type: 'login'; error?: string }
  | { type: 'qr'; gateway: 'bkash' | 'nagad'; number: string; accountType: string; qrUrl: string }
  | { type: 'deposit'; edit?: FundContribution; prefillRegNo?: string }
  | { type: 'expense'; edit?: FundExpense }
  | { type: 'config' }
  | { type: 'student'; regNo: string }
  | { type: 'confirm'; message: string; onConfirm: () => Promise<void> };

const EXPENSE_CATEGORIES = [
  'একাডেমিক ও ল্যাব',
  'ইভেন্ট ও প্রোগ্রাম',
  'প্রিন্টিং ও স্টেশনারি',
  'আপ্যায়ন',
  'চিকিৎসা ও জরুরি',
  'অন্যান্য',
];

const METHODS = ['bKash', 'Nagad', 'Cash', 'Rocket', 'Bank'];

const DEFAULT_CONFIG: FundConfig = {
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
  paymentNote: 'টাকা পাঠানোর সময় রেফারেন্সে আপনার নাম ও রেজিস্ট্রেশন নম্বর লিখুন।',
};

function esc(s: unknown): string {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c] || c));
}

function fmtTaka(n: number): string {
  const num = Math.round(Number(n) || 0);
  const abs = Math.abs(num).toLocaleString('en-US');
  return num < 0 ? `-৳ ${abs}` : `৳ ${abs}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function toast(msg: string) {
  const fn = (window as any).__gebToast;
  if (typeof fn === 'function') fn(msg);
}

function readAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(new Error('ফাইল পড়া যায়নি'));
    r.readAsDataURL(file);
  });
}

function initBatchFunds() {
  const mountEl = document.getElementById('fundsMount');
  if (!mountEl) return;
  const mount: HTMLElement = mountEl;

  let activeTab: 'students' | 'expenses' | 'activity' = 'students';
  let statusFilter: 'all' | 'paid' | 'partial' | 'due' | 'none' = 'all';
  let studentQuery = '';
  let studentSort: 'reg' | 'paid_desc' | 'due_desc' | 'name' = 'reg';
  let expenseQuery = '';
  let expenseCatFilter = 'all';
  let modal: ModalState = null;
  let busy = false;

  const qrSvgCache = new Map<string, string>();

  function getAdminBridge() {
    return (window as any).__gebAdmin || null;
  }

  function getAdminToken(): string {
    const bridge = getAdminBridge();
    if (bridge && typeof bridge.getToken === 'function') return bridge.getToken() || '';
    try {
      return sessionStorage.getItem('geb_admin_token_v1') || '';
    } catch {
      return '';
    }
  }

  function isAdmin(): boolean {
    return Boolean(getAdminToken());
  }

  function getFundsData(): FundsPayload {
    const raw = (window as any).GEB_D?.funds || {};
    return {
      config: { ...DEFAULT_CONFIG, ...(raw.config || {}) },
      contributions: Array.isArray(raw.contributions) ? raw.contributions : [],
      expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    };
  }

  function refreshAppData(nextData: any) {
    if (!nextData) return;
    const bridge = getAdminBridge();
    if (bridge && typeof bridge.refreshData === 'function') {
      bridge.refreshData(nextData);
    } else if ((window as any).GEBShell?.refreshData) {
      (window as any).GEBShell.refreshData(nextData);
    }
  }

  async function api(url: string, opts: RequestInit = {}) {
    const tok = getAdminToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((opts.headers as Record<string, string>) || {}),
    };
    if (tok) headers.Authorization = `Bearer ${tok}`;
    const res = await fetch(url, { ...opts, headers });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 && url !== '/api/admin/login') {
        const bridge = getAdminBridge();
        if (bridge?.setSession) bridge.setSession('', '', 'password');
      }
      throw new Error(json.error || 'অনুরোধ সম্পন্ন হয়নি');
    }
    return json;
  }

  async function ensureQrSvg(value: string): Promise<string> {
    const key = value.trim();
    if (!key) return '';
    if (qrSvgCache.has(key)) return qrSvgCache.get(key) || '';
    try {
      const svg = await QRCode.toString(key, {
        type: 'svg',
        margin: 1,
        width: 240,
        errorCorrectionLevel: 'M',
        color: { dark: '#0F172A', light: '#FFFFFF' },
      });
      qrSvgCache.set(key, svg);
      return svg;
    } catch {
      return '';
    }
  }

  function computeSummary(funds: FundsPayload) {
    const perStudentCfg = Math.max(0, Math.round(Number(funds.config.targetPerStudent) || 0));
    const batchTotalCfg = Math.max(0, Math.round(Number(funds.config.totalBatchTarget) || 0));
    const byReg = new Map<string, FundContribution[]>();
    for (const c of funds.contributions) {
      const arr = byReg.get(c.regNo) || [];
      arr.push(c);
      byReg.set(c.regNo, arr);
    }

    const rosterKnown = new Set(GEB_STUDENTS.map((s) => s.regNo));
    const extraStudents: Array<{ regNo: string; name: string }> = [];
    for (const [regNo, list] of byReg.entries()) {
      if (!rosterKnown.has(regNo) && list[0]) {
        extraStudents.push({ regNo, name: list[0].studentName });
      }
    }

    const rosterList = [...GEB_STUDENTS, ...extraStudents];
    const studentCount = rosterList.length || 32;
    const hasTarget = perStudentCfg > 0 || batchTotalCfg > 0;
    const target = hasTarget ? (perStudentCfg > 0 ? perStudentCfg : Math.ceil(batchTotalCfg / studentCount)) : 0;
    const totalTarget = hasTarget ? (batchTotalCfg > 0 ? batchTotalCfg : target * studentCount) : 0;

    const students = rosterList.map((s) => {
      const entries = (byReg.get(s.regNo) || []).slice().sort((a, b) => String(b.paidDate).localeCompare(String(a.paidDate)));
      const paid = entries.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
      const due = hasTarget ? Math.max(0, target - paid) : 0;
      const status: 'paid' | 'partial' | 'due' | 'none' = !hasTarget
        ? paid > 0
          ? 'paid'
          : 'none'
        : paid >= target
          ? 'paid'
          : paid > 0
            ? 'partial'
            : 'due';
      const lastEntry = entries[0] || null;
      return {
        regNo: s.regNo,
        name: s.name,
        paid,
        due,
        status,
        entries,
        lastMethod: lastEntry ? lastEntry.method : '',
        lastDate: lastEntry ? lastEntry.paidDate : '',
      };
    });

    const totalCollected = funds.contributions.reduce((s, c) => s + (Number(c.amount) || 0), 0);
    const totalSpent = funds.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const balance = totalCollected - totalSpent;
    const depositedCount = students.filter((s) => s.paid > 0).length;
    const paidCount = students.filter((s) => s.status === 'paid').length;
    const partialCount = students.filter((s) => s.status === 'partial').length;
    const dueCount = students.filter((s) => s.status === 'due').length;
    const noneCount = students.filter((s) => s.status === 'none').length;
    const totalPendingDue = hasTarget ? students.reduce((s, st) => s + st.due, 0) : 0;
    const pct = hasTarget && totalTarget > 0 ? Math.min(100, Math.round((totalCollected / totalTarget) * 100)) : 0;

    return {
      students,
      totalCollected,
      totalSpent,
      balance,
      depositedCount,
      paidCount,
      partialCount,
      dueCount,
      noneCount,
      totalTarget,
      totalPendingDue,
      pct,
      target,
      hasTarget,
    };
  }

  function renderQrMarkup(label: string, gateway: 'bkash' | 'nagad', num: string, accountType: string, customQrUrl: string, paymentNote: string) {
    const cleanNum = num.trim();
    const hasCustom = Boolean(customQrUrl.trim());
    const hasAutoQr = Boolean(cleanNum);
    const svg = hasAutoQr && !hasCustom ? qrSvgCache.get(cleanNum) || '' : '';

    const qrVisual = hasCustom
      ? `<button type="button" class="fn-qr-box" data-zoom-qr="${gateway}" aria-label="${esc(label)} QR বড় করে দেখুন">
          <img src="${esc(customQrUrl)}" alt="${esc(label)} QR Code">
        </button>`
      : hasAutoQr
        ? `<button type="button" class="fn-qr-box" data-zoom-qr="${gateway}" aria-label="${esc(label)} QR বড় করে দেখুন">
            ${svg || `<span style="font:600 11px var(--f-mono);color:#475569">QR…</span>`}
          </button>`
        : `<div class="fn-qr-empty">নম্বর যোগ করলে স্ক্যানযোগ্য QR তৈরি হবে</div>`;

    return `<div class="fn-pay-card">
      <div class="fn-pay-head">
        <div class="fn-brand">
          <span class="fn-brand-mark ${gateway}">${gateway === 'bkash' ? 'bK' : 'Ng'}</span>
          <div>
            <b>${esc(label)}</b>
            <small>${esc(accountType || 'Personal')} Account</small>
          </div>
        </div>
        ${cleanNum ? `<span class="fn-reg">${esc(accountType || 'Personal')}</span>` : ''}
      </div>
      <div class="fn-pay-body">
        ${qrVisual}
        <div class="fn-pay-info">
          <div class="fn-pay-num">${cleanNum ? esc(cleanNum) : '<span style="color:var(--muted);font-size:14px">অ্যাডমিন নম্বর এখনো সেট করেননি</span>'}</div>
          <p class="fn-pay-note">${esc(paymentNote)}</p>
          <div class="fn-pay-btns">
            ${cleanNum ? `<button type="button" class="btn ghost sm" data-copy-num="${esc(cleanNum)}">নম্বর কপি</button>` : ''}
            ${hasCustom || hasAutoQr ? `<button type="button" class="btn ghost sm" data-zoom-qr="${gateway}">QR বড় করুন</button>` : ''}
          </div>
        </div>
      </div>
    </div>`;
  }

  function renderStudentsTab(_funds: FundsPayload, summary: ReturnType<typeof computeSummary>, admin: boolean) {
    const showDue = summary.hasTarget;
    if (!showDue && (statusFilter === 'partial' || statusFilter === 'due')) statusFilter = 'all';
    if (showDue && statusFilter === 'none') statusFilter = 'all';
    if (!showDue && studentSort === 'due_desc') studentSort = 'reg';

    const q = studentQuery.trim().toLowerCase();
    let list = summary.students.filter((st) => {
      if (statusFilter !== 'all' && st.status !== statusFilter) return false;
      if (!q) return true;
      return st.name.toLowerCase().includes(q) || st.regNo.toLowerCase().includes(q);
    });

    list = list.slice().sort((a, b) => {
      if (studentSort === 'paid_desc') return b.paid - a.paid || a.regNo.localeCompare(b.regNo);
      if (studentSort === 'due_desc' && showDue) return b.due - a.due || a.regNo.localeCompare(b.regNo);
      if (studentSort === 'name') return a.name.localeCompare(b.name);
      return a.regNo.localeCompare(b.regNo);
    });

    const statusBadge = (s: 'paid' | 'partial' | 'due' | 'none') => {
      if (!showDue) {
        return s === 'paid'
          ? `<span class="fn-status paid">জমা হয়েছে · Paid</span>`
          : `<span class="fn-status" style="background:var(--card2);color:var(--muted)">জমা নেই</span>`;
      }
      if (s === 'paid') return `<span class="fn-status paid">পরিশোধিত · Paid</span>`;
      if (s === 'partial') return `<span class="fn-status partial">আংশিক · Partial</span>`;
      return `<span class="fn-status due">বাকি · Due</span>`;
    };

    const filterHtml = showDue
      ? `<button type="button" data-st-filter="all" class="${statusFilter === 'all' ? 'on' : ''}">সবাই (${summary.students.length})</button>
         <button type="button" data-st-filter="paid" class="${statusFilter === 'paid' ? 'on' : ''}">পরিশোধিত (${summary.paidCount})</button>
         <button type="button" data-st-filter="partial" class="${statusFilter === 'partial' ? 'on' : ''}">আংশিক (${summary.partialCount})</button>
         <button type="button" data-st-filter="due" class="${statusFilter === 'due' ? 'on' : ''}">বাকি (${summary.dueCount})</button>`
      : `<button type="button" data-st-filter="all" class="${statusFilter === 'all' ? 'on' : ''}">সবাই (${summary.students.length})</button>
         <button type="button" data-st-filter="paid" class="${statusFilter === 'paid' ? 'on' : ''}">জমা হয়েছে (${summary.depositedCount})</button>
         <button type="button" data-st-filter="none" class="${statusFilter === 'none' ? 'on' : ''}">জমা নেই (${summary.noneCount})</button>`;

    const colSpan = showDue ? 8 : 7;

    return `<div class="fn-toolbar">
        <div class="fn-toolbar-left">
          <input type="search" class="fld fn-search" id="fnStuSearch" value="${esc(studentQuery)}" placeholder="নাম বা রেজি. নম্বর দিয়ে খুঁজুন…">
          <div class="fn-filter-grp" role="group" aria-label="জমার অবস্থা ফিল্টার">
            ${filterHtml}
          </div>
        </div>
        <div class="frow">
          <select class="fld" id="fnStuSort" aria-label="সাজানোর ধরন">
            <option value="reg"${studentSort === 'reg' ? ' selected' : ''}>সাজান: Reg. No.</option>
            <option value="paid_desc"${studentSort === 'paid_desc' ? ' selected' : ''}>সাজান: বেশি জমা</option>
            ${showDue ? `<option value="due_desc"${studentSort === 'due_desc' ? ' selected' : ''}>সাজান: বেশি বাকি</option>` : ''}
            <option value="name"${studentSort === 'name' ? ' selected' : ''}>সাজান: নাম (A–Z)</option>
          </select>
          <button type="button" class="btn ghost sm" id="fnCsvBtn">CSV ডাউনলোড</button>
        </div>
      </div>
      <div class="fn-table-wrap">
        <table class="fn-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Reg. No.</th>
              <th>শিক্ষার্থীর নাম</th>
              <th class="num">জমা (Paid)</th>
              ${showDue ? '<th class="num">বাকি (Due)</th>' : ''}
              <th>মাধ্যম ও তারিখ</th>
              <th>অবস্থা</th>
              <th style="text-align:right">অ্যাকশন</th>
            </tr>
          </thead>
          <tbody>
            ${
              list.length
                ? list
                    .map(
                      (st, i) => `<tr>
                  <td class="fn-reg">${String(i + 1).padStart(2, '0')}</td>
                  <td class="fn-reg">${esc(st.regNo)}</td>
                  <td>
                    <span class="fn-stu-name">${esc(st.name)}</span>
                    ${st.entries.length > 1 ? `<span class="fn-sub-meta">${st.entries.length} কিস্তিতে জমা</span>` : ''}
                  </td>
                  <td class="num"><b>${fmtTaka(st.paid)}</b></td>
                  ${showDue ? `<td class="num">${st.due > 0 ? fmtTaka(st.due) : '৳ 0'}</td>` : ''}
                  <td>${st.lastMethod ? `${esc(st.lastMethod)} · <span class="fn-reg">${esc(st.lastDate)}</span>` : '<span class="fn-reg">—</span>'}</td>
                  <td>${statusBadge(st.status)}</td>
                  <td>
                    <div class="fn-row-acts">
                      <button type="button" class="btn ghost sm" data-view-stu="${esc(st.regNo)}">${st.entries.length ? 'হিসাব' : 'বিস্তারিত'}</button>
                      ${admin ? `<button type="button" class="btn pri sm" data-quick-pay="${esc(st.regNo)}">+ জমা</button>` : ''}
                    </div>
                  </td>
                </tr>`
                    )
                    .join('')
                : `<tr><td colspan="${colSpan}" style="text-align:center;padding:28px;color:var(--muted)">ফিল্টার অনুযায়ী কোনো শিক্ষার্থী পাওয়া যায়নি।</td></tr>`
            }
          </tbody>
        </table>
      </div>`;
  }

  function renderExpensesTab(funds: FundsPayload, summary: ReturnType<typeof computeSummary>, admin: boolean) {
    const q = expenseQuery.trim().toLowerCase();
    const catTotals = new Map<string, number>();
    for (const e of funds.expenses) {
      catTotals.set(e.category || 'অন্যান্য', (catTotals.get(e.category || 'অন্যান্য') || 0) + (Number(e.amount) || 0));
    }

    const filtered = funds.expenses
      .filter((e) => {
        if (expenseCatFilter !== 'all' && e.category !== expenseCatFilter) return false;
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.spentBy.toLowerCase().includes(q) ||
          e.note.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => String(b.spentDate).localeCompare(String(a.spentDate)));

    const catEntries = Array.from(catTotals.entries()).sort((a, b) => b[1] - a[1]);

    return `${
      catEntries.length
        ? `<div class="fn-cat-grid">
            ${catEntries
              .map(([cat, amt]) => {
                const p = summary.totalSpent > 0 ? Math.round((amt / summary.totalSpent) * 100) : 0;
                return `<div class="fn-cat-item">
                  <div class="fn-cat-top"><b>${esc(cat)}</b><span>${fmtTaka(amt)} (${p}%)</span></div>
                  <div class="fn-prog"><div class="fn-prog-fill" style="width:${p}%"></div></div>
                </div>`;
              })
              .join('')}
          </div>`
        : ''
    }
    <div class="fn-toolbar">
      <div class="fn-toolbar-left">
        <input type="search" class="fld fn-search" id="fnExpSearch" value="${esc(expenseQuery)}" placeholder="কোন কাজে খরচ খুঁজুন…">
        <select class="fld" id="fnExpCat" aria-label="খরচের খাত">
          <option value="all"${expenseCatFilter === 'all' ? ' selected' : ''}>সব খাত (${funds.expenses.length})</option>
          ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}"${expenseCatFilter === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </div>
      ${admin ? `<button type="button" class="btn pri sm" id="fnAddExpInline">+ নতুন খরচ যোগ</button>` : ''}
    </div>
    ${
      filtered.length
        ? `<div class="fn-table-wrap">
            <table class="fn-table">
              <thead>
                <tr>
                  <th>তারিখ</th>
                  <th>কোন কাজে খরচ (Purpose)</th>
                  <th>খাত</th>
                  <th>দায়িত্বশীল</th>
                  <th class="num">পরিমাণ</th>
                  <th>ভাউচার</th>
                  ${admin ? '<th style="text-align:right">অ্যাকশন</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (e) => `<tr>
                  <td class="fn-reg">${esc(e.spentDate)}</td>
                  <td>
                    <span class="fn-stu-name">${esc(e.title)}</span>
                    ${e.note ? `<span class="fn-sub-meta">${esc(e.note)}</span>` : ''}
                  </td>
                  <td>${esc(e.category)}</td>
                  <td>${e.spentBy ? esc(e.spentBy) : '<span class="fn-reg">—</span>'}</td>
                  <td class="num"><b>${fmtTaka(e.amount)}</b></td>
                  <td>${e.receiptUrl ? `<a class="btn ghost sm" href="${esc(e.receiptUrl)}" target="_blank" rel="noopener">রসিদ</a>` : '<span class="fn-reg">—</span>'}</td>
                  ${
                    admin
                      ? `<td>
                          <div class="fn-row-acts">
                            <button type="button" class="btn ghost sm" data-edit-exp="${esc(e.id)}">এডিট</button>
                            <button type="button" class="btn ghost sm" data-del-exp="${esc(e.id)}">মুছুন</button>
                          </div>
                        </td>`
                      : ''
                  }
                </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>`
        : `<div class="empty-state">
            <b>এখনো কোনো খরচের হিসাব যোগ করা হয়নি</b>
            <span>ব্যাচ ফান্ড থেকে কোনো খরচ হলে অ্যাডমিন এখানে তারিখ, খাত ও রসিদসহ যুক্ত করবেন।</span>
            ${admin ? `<button type="button" class="btn pri sm" id="fnAddExpEmpty" style="margin-top:8px">+ প্রথম খরচ যোগ করুন</button>` : ''}
          </div>`
    }`;
  }

  function renderActivityTab(funds: FundsPayload) {
    type TimelineItem =
      | { kind: 'in'; id: string; date: string; title: string; meta: string; amount: number }
      | { kind: 'out'; id: string; date: string; title: string; meta: string; amount: number };

    const items: TimelineItem[] = [
      ...funds.contributions.map((c) => ({
        kind: 'in' as const,
        id: c.id,
        date: c.paidDate,
        title: `${c.studentName} (${c.regNo})`,
        meta: `${c.method}${c.trxId ? ` · Trx: ${c.trxId}` : ''}${c.note ? ` · ${c.note}` : ''}`,
        amount: Number(c.amount) || 0,
      })),
      ...funds.expenses.map((e) => ({
        kind: 'out' as const,
        id: e.id,
        date: e.spentDate,
        title: e.title,
        meta: `${e.category}${e.spentBy ? ` · ${e.spentBy}` : ''}${e.note ? ` · ${e.note}` : ''}`,
        amount: Number(e.amount) || 0,
      })),
    ].sort((a, b) => String(b.date).localeCompare(String(a.date)));

    if (!items.length) {
      return `<div class="empty-state">
        <b>এখনো কোনো লেনদেন রেকর্ড হয়নি</b>
        <span>শিক্ষার্থীদের জমা বা খরচের এন্ট্রি যোগ হলে এখানে সময়ানুক্রমিক হিসাব দেখা যাবে।</span>
      </div>`;
    }

    return `<ul class="fn-act-list">
      ${items
        .map(
          (it) => `<li class="fn-act-item">
          <div class="fn-act-main">
            <b>${esc(it.title)}</b>
            <small>${esc(it.date)} · ${it.kind === 'in' ? 'জমা' : 'খরচ'} · ${esc(it.meta)}</small>
          </div>
          <div class="fn-act-amt ${it.kind}">${it.kind === 'in' ? '+' : '−'} ${fmtTaka(it.amount)}</div>
        </li>`
        )
        .join('')}
    </ul>`;
  }

  function renderModal(funds: FundsPayload, summary: ReturnType<typeof computeSummary>, admin: boolean): string {
    if (!modal) return '';

    if (modal.type === 'login') {
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="অ্যাডমিন লগইন">
        <div class="fn-modal sm">
          <div class="fn-modal-hd">
            <h3>অ্যাডমিন লগইন (Batch Funds)</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          <p class="fn-pay-note">ব্যাচ ফান্ডের জমা, খরচ এবং bKash/Nagad QR শুধুমাত্র অনুমোদিত অ্যাডমিন পরিবর্তন করতে পারবেন।</p>
          <form id="fnLoginForm" class="fn-form">
            <label class="fn-field"><span>ইউজারনেম</span><input class="fld" id="fnLoginUser" type="text" placeholder="admin" required></label>
            <label class="fn-field"><span>পাসওয়ার্ড</span><input class="fld" id="fnLoginPass" type="password" placeholder="••••••••" required></label>
            ${modal.error ? `<p class="fn-err">${esc(modal.error)}</p>` : ''}
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'যাচাই হচ্ছে…' : 'লগইন করুন'}</button>
              <button type="button" class="btn ghost" id="fnGoogleLogin"${busy ? ' disabled' : ''}>Google দিয়ে লগইন</button>
            </div>
          </form>
        </div>
      </div>`;
    }

    if (modal.type === 'qr') {
      const svg = modal.qrUrl ? '' : qrSvgCache.get(modal.number.trim()) || '';
      const label = modal.gateway === 'bkash' ? 'bKash' : 'Nagad';
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="${label} QR">
        <div class="fn-modal sm">
          <div class="fn-modal-hd">
            <h3>${label} (${esc(modal.accountType)}) QR কোড</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          <div class="fn-qr-zoom-stage">
            ${modal.qrUrl ? `<img src="${esc(modal.qrUrl)}" alt="${label} QR">` : svg}
          </div>
          <div style="text-align:center">
            <div class="fn-pay-num">${esc(modal.number || '')}</div>
            <p class="fn-pay-note" style="margin-top:4px">${esc(funds.config.paymentNote)}</p>
          </div>
          <div class="frow" style="justify-content:center">
            ${modal.number ? `<button type="button" class="btn pri sm" data-copy-num="${esc(modal.number)}">নম্বর কপি করুন</button>` : ''}
            <button type="button" class="btn ghost sm" data-close-modal>বন্ধ করুন</button>
          </div>
        </div>
      </div>`;
    }

    if (modal.type === 'deposit') {
      const ed = modal.edit;
      const defaultReg = ed?.regNo || modal.prefillRegNo || GEB_STUDENTS[0].regNo;
      const stu = summary.students.find((s) => s.regNo === defaultReg);
      const defaultAmt = ed ? ed.amount : stu && stu.due > 0 ? stu.due : summary.target || 500;
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="জমা এন্ট্রি">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <h3>${ed ? 'জমার তথ্য সংশোধন' : 'নতুন টাকা জমা যোগ করুন'}</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          <form id="fnDepositForm" class="fn-form" data-edit-id="${esc(ed?.id || '')}">
            <label class="fn-field">
              <span>শিক্ষার্থী নির্বাচন করুন *</span>
              <select class="fld" id="fnDepStudent" required>
                ${summary.students
                  .map(
                    (s) =>
                      `<option value="${esc(s.regNo)}::${esc(s.name)}"${s.regNo === defaultReg ? ' selected' : ''}>${esc(s.regNo)} — ${esc(s.name)} (জমা: ৳${s.paid})</option>`
                  )
                  .join('')}
              </select>
            </label>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>জমার পরিমাণ (৳) *</span>
                <input class="fld" id="fnDepAmount" type="number" min="1" step="1" value="${defaultAmt}" required>
              </label>
              <label class="fn-field">
                <span>মাধ্যম (Method)</span>
                <select class="fld" id="fnDepMethod">
                  ${METHODS.map((m) => `<option value="${m}"${(ed?.method || 'bKash') === m ? ' selected' : ''}>${m}</option>`).join('')}
                </select>
              </label>
            </div>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>তারিখ</span>
                <input class="fld" id="fnDepDate" type="date" value="${esc(ed?.paidDate || todayIso())}" required>
              </label>
              <label class="fn-field">
                <span>TrxID / রেফারেন্স (ঐচ্ছিক)</span>
                <input class="fld" id="fnDepTrx" type="text" value="${esc(ed?.trxId || '')}" placeholder="যেমন: BGH7X92K1">
              </label>
            </div>
            <label class="fn-field">
              <span>নোট (ঐচ্ছিক)</span>
              <input class="fld" id="fnDepNote" type="text" value="${esc(ed?.note || '')}" placeholder="যেমন: ১ম কিস্তি বা ল্যাব ফি">
            </label>
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : ed ? 'আপডেট করুন' : 'জমা সেভ করুন'}</button>
              <button type="button" class="btn ghost" data-close-modal>বাতিল</button>
            </div>
          </form>
        </div>
      </div>`;
    }

    if (modal.type === 'expense') {
      const ed = modal.edit;
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="খরচ এন্ট্রি">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <h3>${ed ? 'খরচের তথ্য সংশোধন' : 'নতুন খরচ যোগ করুন'}</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          <form id="fnExpenseForm" class="fn-form" data-edit-id="${esc(ed?.id || '')}">
            <label class="fn-field">
              <span>কোন কাজে খরচ হয়েছে *</span>
              <input class="fld" id="fnExpTitle" type="text" value="${esc(ed?.title || '')}" placeholder="যেমন: Biochemistry Lab Manual Print (32 copies)" required>
            </label>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>খাত (Category)</span>
                <select class="fld" id="fnExpCatInput">
                  ${EXPENSE_CATEGORIES.map((c) => `<option value="${esc(c)}"${(ed?.category || EXPENSE_CATEGORIES[0]) === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
              </label>
              <label class="fn-field">
                <span>খরচের পরিমাণ (৳) *</span>
                <input class="fld" id="fnExpAmt" type="number" min="1" step="1" value="${ed?.amount || ''}" placeholder="500" required>
              </label>
            </div>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>তারিখ</span>
                <input class="fld" id="fnExpDate" type="date" value="${esc(ed?.spentDate || todayIso())}" required>
              </label>
              <label class="fn-field">
                <span>খরচ করেছেন (ঐচ্ছিক)</span>
                <input class="fld" id="fnExpBy" type="text" value="${esc(ed?.spentBy || '')}" placeholder="যেমন: CR / কোষাধ্যক্ষ">
              </label>
            </div>
            <label class="fn-field">
              <span>বিস্তারিত নোট (ঐচ্ছিক)</span>
              <input class="fld" id="fnExpNote" type="text" value="${esc(ed?.note || '')}" placeholder="দোকান বা প্রিন্ট সংখ্যা">
            </label>
            <label class="fn-field">
              <span>ভাউচার / রসিদের ছবি বা PDF আপলোড (ঐচ্ছিক)</span>
              <input class="fld" id="fnExpFile" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf">
              ${ed?.receiptUrl ? `<small class="fn-sub-meta">বর্তমান রসিদ: <a href="${esc(ed.receiptUrl)}" target="_blank" rel="noopener">দেখুন</a></small>` : ''}
            </label>
            <input type="hidden" id="fnExpExistingUrl" value="${esc(ed?.receiptUrl || '')}">
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : ed ? 'আপডেট করুন' : 'খরচ সেভ করুন'}</button>
              <button type="button" class="btn ghost" data-close-modal>বাতিল</button>
            </div>
          </form>
        </div>
      </div>`;
    }

    if (modal.type === 'config') {
      const c = funds.config;
      const stuCount = summary.students.length || 32;
      const curBatchTotal = c.totalBatchTarget > 0 ? c.totalBatchTarget : c.targetPerStudent > 0 ? c.targetPerStudent * stuCount : 0;
      const curPerStu = c.targetPerStudent > 0 ? c.targetPerStudent : curBatchTotal > 0 ? Math.ceil(curBatchTotal / stuCount) : 0;
      const calcMsg =
        curPerStu > 0 || curBatchTotal > 0
          ? `পুরো ব্যাচ (${stuCount} জন) থেকে মোট ${fmtTaka(curBatchTotal || curPerStu * stuCount)} তোলা হবে — ভাগে জনপ্রতি পড়ে ${fmtTaka(curPerStu)}`
          : 'লক্ষ্যমাত্রা ০ থাকলে বকেয়া (Due) দেখাবে না — শুধু কে কত টাকা জমা দিয়েছে তা দেখাবে।';
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="ফান্ড ও QR সেটিংস">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <h3>ব্যাচ ফান্ড লক্ষ্যমাত্রা, bKash ও Nagad QR</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          <form id="fnConfigForm" class="fn-form">
            <div class="fn-grid2">
              <label class="fn-field">
                <span>ফান্ডের শিরোনাম</span>
                <input class="fld" id="fnCfgTitle" type="text" value="${esc(c.fundTitle)}" required>
              </label>
              <label class="fn-field">
                <span>সেমিস্টার / সেশন লেবেল</span>
                <input class="fld" id="fnCfgSem" type="text" value="${esc(c.semesterLabel)}">
              </label>
            </div>
            <div class="fn-calc-box">
              <div class="fn-calc-top">
                <b>ব্যাচ কালেকশন লক্ষ্যমাত্রা (${stuCount} জন শিক্ষার্থী)</b>
                <button type="button" class="btn ghost sm" id="fnClearTargetBtn">লক্ষ্যমাত্রা বন্ধ (০)</button>
              </div>
              <div class="fn-grid2">
                <label class="fn-field">
                  <span>পুরো ব্যাচ থেকে মোট তুলবো (৳)</span>
                  <input class="fld" id="fnCfgBatchTotal" type="number" min="0" step="1" value="${curBatchTotal}" placeholder="যেমন: 16000">
                </label>
                <label class="fn-field">
                  <span>জনপ্রতি ভাগে পড়ে (৳)</span>
                  <input class="fld" id="fnCfgTarget" type="number" min="0" step="1" value="${curPerStu}" placeholder="যেমন: 500">
                </label>
              </div>
              <div class="fn-calc-hint" id="fnCfgCalcSummary">${esc(calcMsg)}</div>
            </div>
            <div class="fn-grid2">
              <label class="fn-field">
                <span>bKash নম্বর</span>
                <input class="fld" id="fnCfgBkash" type="tel" value="${esc(c.bkashNumber)}" placeholder="01XXXXXXXXX">
              </label>
              <label class="fn-field">
                <span>bKash ধরন</span>
                <select class="fld" id="fnCfgBkashType">
                  ${['Personal', 'Merchant', 'Agent'].map((t) => `<option value="${t}"${c.bkashType === t ? ' selected' : ''}>${t}</option>`).join('')}
                </select>
              </label>
            </div>
            <label class="fn-field">
              <span>অফিশিয়াল bKash QR ছবি আপলোড (ঐচ্ছিক — না দিলে অটো QR হবে)</span>
              <input class="fld" id="fnCfgBkashFile" type="file" accept=".png,.jpg,.jpeg,.webp">
              ${c.bkashQrUrl ? `<div class="frow" style="margin-top:4px"><a class="btn ghost sm" href="${esc(c.bkashQrUrl)}" target="_blank" rel="noopener">বর্তমান QR</a><button type="button" class="btn ghost sm" id="fnClearBkashQr">কাস্টম QR সরান</button></div>` : ''}
            </label>
            <input type="hidden" id="fnCfgBkashUrl" value="${esc(c.bkashQrUrl)}">

            <div class="fn-grid2">
              <label class="fn-field">
                <span>Nagad নম্বর</span>
                <input class="fld" id="fnCfgNagad" type="tel" value="${esc(c.nagadNumber)}" placeholder="01XXXXXXXXX">
              </label>
              <label class="fn-field">
                <span>Nagad ধরন</span>
                <select class="fld" id="fnCfgNagadType">
                  ${['Personal', 'Merchant', 'Agent'].map((t) => `<option value="${t}"${c.nagadType === t ? ' selected' : ''}>${t}</option>`).join('')}
                </select>
              </label>
            </div>
            <label class="fn-field">
              <span>অফিশিয়াল Nagad QR ছবি আপলোড (ঐচ্ছিক — না দিলে অটো QR হবে)</span>
              <input class="fld" id="fnCfgNagadFile" type="file" accept=".png,.jpg,.jpeg,.webp">
              ${c.nagadQrUrl ? `<div class="frow" style="margin-top:4px"><a class="btn ghost sm" href="${esc(c.nagadQrUrl)}" target="_blank" rel="noopener">বর্তমান QR</a><button type="button" class="btn ghost sm" id="fnClearNagadQr">কাস্টম QR সরান</button></div>` : ''}
            </label>
            <input type="hidden" id="fnCfgNagadUrl" value="${esc(c.nagadQrUrl)}">

            <label class="fn-field">
              <span>পেমেন্ট নির্দেশনা (Note)</span>
              <textarea class="fld" id="fnCfgNote" rows="2">${esc(c.paymentNote)}</textarea>
            </label>
            <div class="frow">
              <button type="submit" class="btn pri"${busy ? ' disabled' : ''}>${busy ? 'সেভ হচ্ছে…' : 'সেটিংস সেভ করুন'}</button>
              <button type="button" class="btn ghost" data-close-modal>বাতিল</button>
            </div>
          </form>
        </div>
      </div>`;
    }

    if (modal.type === 'student') {
      const stuRegNo = modal.regNo;
      const stu = summary.students.find((s) => s.regNo === stuRegNo);
      if (!stu) return '';
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="শিক্ষার্থীর জমার হিসাব">
        <div class="fn-modal">
          <div class="fn-modal-hd">
            <div>
              <h3>${esc(stu.name)}</h3>
              <span class="fn-reg">Reg. No: ${esc(stu.regNo)}</span>
            </div>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          ${
            summary.hasTarget
              ? `<div class="fn-grid2">
                  <div class="fn-kpi" style="padding:12px 14px">
                    <span class="fn-kpi-lbl">মোট জমা</span>
                    <div class="fn-kpi-val pos" style="font-size:20px">${fmtTaka(stu.paid)}</div>
                  </div>
                  <div class="fn-kpi" style="padding:12px 14px">
                    <span class="fn-kpi-lbl">বাকি (Due)</span>
                    <div class="fn-kpi-val ${stu.due > 0 ? 'warn' : ''}" style="font-size:20px">${fmtTaka(stu.due)}</div>
                  </div>
                </div>`
              : `<div class="fn-kpi" style="padding:12px 14px">
                  <span class="fn-kpi-lbl">মোট জমা</span>
                  <div class="fn-kpi-val pos" style="font-size:20px">${fmtTaka(stu.paid)}</div>
                </div>`
          }
          ${
            stu.entries.length
              ? `<ul class="fn-stmt-list">
                  ${stu.entries
                    .map(
                      (c) => `<li>
                    <div>
                      <b>${fmtTaka(c.amount)} · ${esc(c.method)}</b>
                      <small class="fn-sub-meta">${esc(c.paidDate)}${c.trxId ? ` · Trx: ${esc(c.trxId)}` : ''}${c.note ? ` · ${esc(c.note)}` : ''}</small>
                    </div>
                    ${
                      admin
                        ? `<div class="frow">
                            <button type="button" class="btn ghost sm" data-edit-dep="${esc(c.id)}">এডিট</button>
                            <button type="button" class="btn ghost sm" data-del-dep="${esc(c.id)}">মুছুন</button>
                          </div>`
                        : ''
                    }
                  </li>`
                    )
                    .join('')}
                </ul>`
              : `<p class="fn-pay-note" style="padding:12px 0">এই শিক্ষার্থীর কোনো জমা এখনো এন্ট্রি করা হয়নি।</p>`
          }
          <div class="frow">
            ${admin ? `<button type="button" class="btn pri sm" data-quick-pay="${esc(stu.regNo)}">+ নতুন জমা যোগ</button>` : ''}
            <button type="button" class="btn ghost sm" data-close-modal>বন্ধ করুন</button>
          </div>
        </div>
      </div>`;
    }

    if (modal.type === 'confirm') {
      return `<div class="fn-backdrop" role="dialog" aria-modal="true" aria-label="নিশ্চিত করুন">
        <div class="fn-modal sm">
          <div class="fn-modal-hd">
            <h3>নিশ্চিত করুন</h3>
            <button type="button" class="fn-x" data-close-modal aria-label="বন্ধ করুন">×</button>
          </div>
          <p class="fn-pay-note" style="font-size:14px;color:var(--ink)">${esc(modal.message)}</p>
          <div class="frow">
            <button type="button" class="btn pri sm" id="fnConfirmYes"${busy ? ' disabled' : ''}>${busy ? 'মুছা হচ্ছে…' : 'হ্যাঁ, মুছে ফেলুন'}</button>
            <button type="button" class="btn ghost sm" data-close-modal>বাতিল</button>
          </div>
        </div>
      </div>`;
    }

    return '';
  }

  async function syncQrCodes(funds: FundsPayload) {
    const tasks: Promise<void>[] = [];
    const bk = funds.config.bkashNumber.trim();
    const ng = funds.config.nagadNumber.trim();
    if (bk && !funds.config.bkashQrUrl && !qrSvgCache.has(bk)) {
      tasks.push(ensureQrSvg(bk).then(() => void 0));
    }
    if (ng && !funds.config.nagadQrUrl && !qrSvgCache.has(ng)) {
      tasks.push(ensureQrSvg(ng).then(() => void 0));
    }
    if (tasks.length) {
      await Promise.all(tasks);
      render();
    }
  }

  function exportCsv(funds: FundsPayload, summary: ReturnType<typeof computeSummary>) {
    const header = summary.hasTarget
      ? ['Reg No', 'Student Name', 'Paid (BDT)', 'Due (BDT)', 'Status', 'Last Method', 'Last Paid Date']
      : ['Reg No', 'Student Name', 'Paid (BDT)', 'Status', 'Last Method', 'Last Paid Date'];
    const rows = [
      header,
      ...summary.students.map((s) =>
        summary.hasTarget
          ? [s.regNo, s.name, String(s.paid), String(s.due), s.status.toUpperCase(), s.lastMethod || '', s.lastDate || '']
          : [s.regNo, s.name, String(s.paid), s.paid > 0 ? 'DEPOSITED' : 'NO DEPOSIT', s.lastMethod || '', s.lastDate || '']
      ),
      [],
      ['Expense Date', 'Purpose', 'Category', 'Amount (BDT)', 'Spent By', 'Note'],
      ...funds.expenses.map((e) => [e.spentDate, e.title, e.category, String(e.amount), e.spentBy, e.note]),
    ];
    const csv = rows
      .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GENESIS22-Batch-Funds-${todayIso()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('CSV ফান্ড স্টেটমেন্ট ডাউনলোড হয়েছে');
  }

  function render() {
    const funds = getFundsData();
    const summary = computeSummary(funds);
    const admin = isAdmin();
    const bridge = getAdminBridge();
    const adminName = bridge?.getUser?.() || 'Admin';

    const balanceState =
      summary.balance > 0
        ? { cls: 'pos', label: 'উদ্বৃত্ত · Available Balance' }
        : summary.balance === 0
          ? { cls: '', label: 'শূন্য ব্যালেন্স · Balanced' }
          : { cls: 'neg', label: 'ঘাটতি · Deficit' };

    const activeBody =
      activeTab === 'students'
        ? renderStudentsTab(funds, summary, admin)
        : activeTab === 'expenses'
          ? renderExpensesTab(funds, summary, admin)
          : renderActivityTab(funds);

    const subtitleText = summary.hasTarget
      ? `${esc(funds.config.semesterLabel)} · পুরো ব্যাচ লক্ষ্য ${fmtTaka(summary.totalTarget)} · ভাগে জনপ্রতি ${fmtTaka(summary.target)} (${summary.students.length} জন)`
      : `${esc(funds.config.semesterLabel)} · মোট শিক্ষার্থী ${summary.students.length} জন`;

    mount.innerHTML = `<div class="fn-root">
      <div class="fn-header">
        <div>
          <div class="fn-kick">SUST 36TH BATCH · GEB 22ND BATCH TREASURY</div>
          <h2>${esc(funds.config.fundTitle || 'Batch Funds')}</h2>
          <p class="fn-sub">${subtitleText}</p>
        </div>
        <div class="fn-actions">
          ${
            admin
              ? `<span class="fn-admin-tag">অ্যাডমিন: ${esc(adminName)}</span>
                 <button type="button" class="btn pri sm" id="fnBtnAddDep">+ জমা যোগ</button>
                 <button type="button" class="btn ghost sm" id="fnBtnAddExp">+ খরচ যোগ</button>
                 <button type="button" class="btn ghost sm" id="fnBtnCfg">লক্ষ্যমাত্রা ও QR</button>
                 <button type="button" class="btn ghost sm" id="fnBtnLogout">লগআউট</button>`
              : `<button type="button" class="btn pri sm" id="fnBtnLogin">অ্যাডমিন এডিট</button>`
          }
          <button type="button" class="btn ghost sm" id="fnBtnPrint">প্রিন্ট রিপোর্ট</button>
        </div>
      </div>

      <div class="fn-kpi-grid${summary.hasTarget ? '' : ' cols-3'}">
        <div class="fn-kpi">
          <div class="fn-kpi-lbl"><span>মোট জমা · Total Collected</span></div>
          <div class="fn-kpi-val pos">${fmtTaka(summary.totalCollected)}</div>
          ${
            summary.hasTarget
              ? `<div class="fn-prog"><div class="fn-prog-fill" style="width:${summary.pct}%"></div></div>
                 <div class="fn-kpi-meta">${summary.paidCount}/${summary.students.length} জন পূর্ণ পরিশোধ (${summary.pct}%)</div>`
              : `<div class="fn-kpi-meta">${summary.depositedCount}/${summary.students.length} জন জমা দিয়েছেন</div>`
          }
        </div>
        <div class="fn-kpi">
          <div class="fn-kpi-lbl"><span>মোট খরচ · Total Spent</span></div>
          <div class="fn-kpi-val">${fmtTaka(summary.totalSpent)}</div>
          <div class="fn-kpi-meta">${funds.expenses.length}টি খরচের এন্ট্রি</div>
        </div>
        <div class="fn-kpi">
          <div class="fn-kpi-lbl"><span>বর্তমান ব্যালেন্স · Remaining</span></div>
          <div class="fn-kpi-val ${balanceState.cls}">${fmtTaka(summary.balance)}</div>
          <div class="fn-kpi-meta">${balanceState.label}</div>
        </div>
        ${
          summary.hasTarget
            ? `<div class="fn-kpi">
                <div class="fn-kpi-lbl"><span>বকেয়া ও লক্ষ্যমাত্রা · Pending Due</span></div>
                <div class="fn-kpi-val ${summary.totalPendingDue > 0 ? 'warn' : ''}">${fmtTaka(summary.totalPendingDue)}</div>
                <div class="fn-kpi-meta">লক্ষ্য ${fmtTaka(summary.totalTarget)} · ভাগে জনপ্রতি ${fmtTaka(summary.target)} · বাকি ${summary.dueCount + summary.partialCount} জন</div>
              </div>`
            : ''
        }
      </div>

      <div class="fn-pay-grid">
        ${renderQrMarkup('bKash', 'bkash', funds.config.bkashNumber, funds.config.bkashType, funds.config.bkashQrUrl, funds.config.paymentNote)}
        ${renderQrMarkup('Nagad', 'nagad', funds.config.nagadNumber, funds.config.nagadType, funds.config.nagadQrUrl, funds.config.paymentNote)}
      </div>

      <div class="fn-panel">
        <div class="fn-panel-top">
          <div class="fn-seg" role="tablist" aria-label="ব্যাচ ফান্ডস ভিউ">
            <button type="button" role="tab" data-fn-tab="students" class="${activeTab === 'students' ? 'on' : ''}" aria-selected="${activeTab === 'students'}">স্টুডেন্ট জমা (${summary.students.length})</button>
            <button type="button" role="tab" data-fn-tab="expenses" class="${activeTab === 'expenses' ? 'on' : ''}" aria-selected="${activeTab === 'expenses'}">খরচের হিসাব (${funds.expenses.length})</button>
            <button type="button" role="tab" data-fn-tab="activity" class="${activeTab === 'activity' ? 'on' : ''}" aria-selected="${activeTab === 'activity'}">সব লেনদেন (${funds.contributions.length + funds.expenses.length})</button>
          </div>
          ${admin ? `<span class="fn-reg">যেকোনো শিক্ষার্থীর পাশে "+ জমা" চেপে দ্রুত এন্ট্রি দিন</span>` : `<span class="fn-reg">শুধুমাত্র অ্যাডমিন এডিট করতে পারবেন</span>`}
        </div>
        ${activeBody}
      </div>

      ${renderModal(funds, summary, admin)}
    </div>`;

    void syncQrCodes(funds);
  }

  function bindEvents() {
    if (mount.dataset.bound) return;
    mount.dataset.bound = '1';

    mount.addEventListener('input', (e) => {
      const target = e.target as HTMLInputElement;
      if (target.id === 'fnStuSearch') {
        studentQuery = target.value;
        const pos = target.selectionStart || studentQuery.length;
        render();
        const next = document.getElementById('fnStuSearch') as HTMLInputElement | null;
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      } else if (target.id === 'fnExpSearch') {
        expenseQuery = target.value;
        const pos = target.selectionStart || expenseQuery.length;
        render();
        const next = document.getElementById('fnExpSearch') as HTMLInputElement | null;
        if (next) {
          next.focus();
          next.setSelectionRange(pos, pos);
        }
      } else if (target.id === 'fnCfgBatchTotal' || target.id === 'fnCfgTarget') {
        const batchInp = document.getElementById('fnCfgBatchTotal') as HTMLInputElement | null;
        const perInp = document.getElementById('fnCfgTarget') as HTMLInputElement | null;
        const hintEl = document.getElementById('fnCfgCalcSummary');
        const stuCount = GEB_STUDENTS.length || 32;
        if (batchInp && perInp) {
          if (target.id === 'fnCfgBatchTotal') {
            const tot = Math.max(0, Math.round(Number(batchInp.value) || 0));
            const share = tot > 0 ? Math.ceil(tot / stuCount) : 0;
            perInp.value = String(share);
          } else {
            const share = Math.max(0, Math.round(Number(perInp.value) || 0));
            batchInp.value = String(share * stuCount);
          }
          if (hintEl) {
            const bVal = Math.max(0, Math.round(Number(batchInp.value) || 0));
            const pVal = Math.max(0, Math.round(Number(perInp.value) || 0));
            hintEl.textContent =
              bVal > 0 || pVal > 0
                ? `পুরো ব্যাচ (${stuCount} জন) থেকে মোট ${fmtTaka(bVal)} তোলা হবে — ভাগে জনপ্রতি পড়ে ${fmtTaka(pVal)}`
                : 'লক্ষ্যমাত্রা ০ থাকলে বকেয়া (Due) দেখাবে না — শুধু কে কত টাকা জমা দিয়েছে তা দেখাবে।';
          }
        }
      }
    });

    mount.addEventListener('change', (e) => {
      const target = e.target as HTMLSelectElement;
      if (target.id === 'fnStuSort') {
        studentSort = (target.value as any) || 'reg';
        render();
      } else if (target.id === 'fnExpCat') {
        expenseCatFilter = target.value || 'all';
        render();
      }
    });

    mount.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const form = e.target as HTMLFormElement;

      if (form.id === 'fnLoginForm') {
        const u = (document.getElementById('fnLoginUser') as HTMLInputElement).value.trim();
        const p = (document.getElementById('fnLoginPass') as HTMLInputElement).value;
        busy = true;
        render();
        try {
          const res = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ username: u, password: p }) });
          const bridge = getAdminBridge();
          if (bridge?.setSession) bridge.setSession(res.token, res.username, 'password');
          else sessionStorage.setItem('geb_admin_token_v1', res.token);
          modal = null;
          toast('অ্যাডমিন মোড চালু হয়েছে');
        } catch (err: any) {
          modal = { type: 'login', error: err.message || 'লগইন ব্যর্থ হয়েছে' };
        } finally {
          busy = false;
          render();
        }
        return;
      }

      if (form.id === 'fnDepositForm') {
        const editId = form.dataset.editId || '';
        const [regNo, studentName] = (document.getElementById('fnDepStudent') as HTMLSelectElement).value.split('::');
        const amount = Number((document.getElementById('fnDepAmount') as HTMLInputElement).value);
        const method = (document.getElementById('fnDepMethod') as HTMLSelectElement).value;
        const paidDate = (document.getElementById('fnDepDate') as HTMLInputElement).value;
        const trxId = (document.getElementById('fnDepTrx') as HTMLInputElement).value.trim();
        const note = (document.getElementById('fnDepNote') as HTMLInputElement).value.trim();
        busy = true;
        render();
        try {
          const res = editId
            ? await api(`/api/admin/funds/contributions/${encodeURIComponent(editId)}`, {
                method: 'PUT',
                body: JSON.stringify({ regNo, studentName, amount, method, paidDate, trxId, note }),
              })
            : await api('/api/admin/funds/contributions', {
                method: 'POST',
                body: JSON.stringify({ regNo, studentName, amount, method, paidDate, trxId, note }),
              });
          refreshAppData(res.data);
          modal = null;
          toast(editId ? 'জমার তথ্য আপডেট হয়েছে' : 'জমা সফলভাবে যোগ হয়েছে');
        } catch (err: any) {
          toast(err.message || 'সেভ করা যায়নি');
        } finally {
          busy = false;
          render();
        }
        return;
      }

      if (form.id === 'fnExpenseForm') {
        const editId = form.dataset.editId || '';
        const title = (document.getElementById('fnExpTitle') as HTMLInputElement).value.trim();
        const category = (document.getElementById('fnExpCatInput') as HTMLSelectElement).value;
        const amount = Number((document.getElementById('fnExpAmt') as HTMLInputElement).value);
        const spentDate = (document.getElementById('fnExpDate') as HTMLInputElement).value;
        const spentBy = (document.getElementById('fnExpBy') as HTMLInputElement).value.trim();
        const note = (document.getElementById('fnExpNote') as HTMLInputElement).value.trim();
        const fileInp = document.getElementById('fnExpFile') as HTMLInputElement | null;
        let receiptUrl = (document.getElementById('fnExpExistingUrl') as HTMLInputElement)?.value || '';
        const file = fileInp?.files?.[0];

        busy = true;
        render();
        try {
          if (file) {
            if (file.size > 25 * 1024 * 1024) throw new Error('ফাইলের আকার ২৫ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(file);
            const up = await api('/api/admin/upload', {
              method: 'POST',
              body: JSON.stringify({ filename: file.name, dataBase64: b64 }),
            });
            receiptUrl = up.url;
          }
          const res = editId
            ? await api(`/api/admin/funds/expenses/${encodeURIComponent(editId)}`, {
                method: 'PUT',
                body: JSON.stringify({ title, category, amount, spentDate, spentBy, note, receiptUrl: receiptUrl || null }),
              })
            : await api('/api/admin/funds/expenses', {
                method: 'POST',
                body: JSON.stringify({ title, category, amount, spentDate, spentBy, note, receiptUrl }),
              });
          refreshAppData(res.data);
          modal = null;
          toast(editId ? 'খরচের তথ্য আপডেট হয়েছে' : 'খরচ সফলভাবে যোগ হয়েছে');
        } catch (err: any) {
          toast(err.message || 'খরচ সেভ হয়নি');
        } finally {
          busy = false;
          render();
        }
        return;
      }

      if (form.id === 'fnConfigForm') {
        const fundTitle = (document.getElementById('fnCfgTitle') as HTMLInputElement).value.trim();
        const totalBatchTarget = Math.max(0, Math.round(Number((document.getElementById('fnCfgBatchTotal') as HTMLInputElement).value) || 0));
        const targetPerStudent = Math.max(0, Math.round(Number((document.getElementById('fnCfgTarget') as HTMLInputElement).value) || 0));
        const semesterLabel = (document.getElementById('fnCfgSem') as HTMLInputElement).value.trim();
        const bkashNumber = (document.getElementById('fnCfgBkash') as HTMLInputElement).value.trim();
        const bkashType = (document.getElementById('fnCfgBkashType') as HTMLSelectElement).value;
        let bkashQrUrl = (document.getElementById('fnCfgBkashUrl') as HTMLInputElement).value.trim();
        const bkFile = (document.getElementById('fnCfgBkashFile') as HTMLInputElement | null)?.files?.[0];

        const nagadNumber = (document.getElementById('fnCfgNagad') as HTMLInputElement).value.trim();
        const nagadType = (document.getElementById('fnCfgNagadType') as HTMLSelectElement).value;
        let nagadQrUrl = (document.getElementById('fnCfgNagadUrl') as HTMLInputElement).value.trim();
        const ngFile = (document.getElementById('fnCfgNagadFile') as HTMLInputElement | null)?.files?.[0];
        const paymentNote = (document.getElementById('fnCfgNote') as HTMLTextAreaElement).value.trim();

        busy = true;
        render();
        try {
          if (bkFile) {
            if (bkFile.size > 10 * 1024 * 1024) throw new Error('QR ছবির আকার ১০ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(bkFile);
            const up = await api('/api/admin/upload', {
              method: 'POST',
              body: JSON.stringify({ filename: bkFile.name, dataBase64: b64 }),
            });
            bkashQrUrl = up.url;
          }
          if (ngFile) {
            if (ngFile.size > 10 * 1024 * 1024) throw new Error('QR ছবির আকার ১০ MB-এর কম হতে হবে');
            const b64 = await readAsBase64(ngFile);
            const up = await api('/api/admin/upload', {
              method: 'POST',
              body: JSON.stringify({ filename: ngFile.name, dataBase64: b64 }),
            });
            nagadQrUrl = up.url;
          }
          const res = await api('/api/admin/funds/config', {
            method: 'PUT',
            body: JSON.stringify({
              fundTitle,
              semesterLabel,
              totalBatchTarget,
              targetPerStudent,
              bkashNumber,
              bkashType,
              bkashQrUrl,
              nagadNumber,
              nagadType,
              nagadQrUrl,
              paymentNote,
            }),
          });
          refreshAppData(res.data);
          modal = null;
          toast('লক্ষ্যমাত্রা, QR ও ফান্ড সেটিংস সেভ হয়েছে');
        } catch (err: any) {
          toast(err.message || 'সেটিংস সেভ হয়নি');
        } finally {
          busy = false;
          render();
        }
      }
    });

    mount.addEventListener('click', async (e) => {
      const target = e.target as HTMLElement;

      if (target.classList.contains('fn-backdrop') || target.closest('[data-close-modal]')) {
        modal = null;
        render();
        return;
      }

      if (target.closest('#fnConfirmYes') && modal?.type === 'confirm' && !busy) {
        const fn = modal.onConfirm;
        busy = true;
        render();
        try {
          await fn();
        } finally {
          busy = false;
          render();
        }
        return;
      }

      const tabBtn = target.closest<HTMLElement>('[data-fn-tab]');
      if (tabBtn?.dataset.fnTab) {
        activeTab = tabBtn.dataset.fnTab as any;
        render();
        return;
      }

      const stFilter = target.closest<HTMLElement>('[data-st-filter]');
      if (stFilter?.dataset.stFilter) {
        statusFilter = stFilter.dataset.stFilter as any;
        render();
        return;
      }

      const copyBtn = target.closest<HTMLElement>('[data-copy-num]');
      if (copyBtn?.dataset.copyNum) {
        const num = copyBtn.dataset.copyNum;
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(num).then(() => toast(`${num} কপি করা হয়েছে`)).catch(() => toast(num));
        } else {
          toast(num);
        }
        return;
      }

      const zoomBtn = target.closest<HTMLElement>('[data-zoom-qr]');
      if (zoomBtn?.dataset.zoomQr) {
        const funds = getFundsData();
        const gw = zoomBtn.dataset.zoomQr === 'nagad' ? 'nagad' : 'bkash';
        modal = {
          type: 'qr',
          gateway: gw,
          number: gw === 'bkash' ? funds.config.bkashNumber : funds.config.nagadNumber,
          accountType: gw === 'bkash' ? funds.config.bkashType : funds.config.nagadType,
          qrUrl: gw === 'bkash' ? funds.config.bkashQrUrl : funds.config.nagadQrUrl,
        };
        render();
        return;
      }

      if (target.closest('#fnBtnLogin')) {
        modal = { type: 'login' };
        render();
        return;
      }

      if (target.closest('#fnGoogleLogin') && !busy) {
        const gAuth = (window as any).GEBAuth;
        if (!gAuth?.signInWithGoogle) {
          modal = { type: 'login', error: 'Google Auth এখনো প্রস্তুত নয়' };
          render();
          return;
        }
        busy = true;
        render();
        try {
          const { token: idToken } = await gAuth.signInWithGoogle();
          const sessRes = await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
          }).then((r) => r.json());
          if (!sessRes.ok) throw new Error(sessRes.error || 'Google লগইন ব্যর্থ');
          if (!sessRes.isAdmin) throw new Error('এই Google অ্যাকাউন্টে অ্যাডমিন অ্যাক্সেস নেই');
          const bridge = getAdminBridge();
          if (bridge?.setSession) bridge.setSession(idToken, sessRes.user.email, 'firebase');
          modal = null;
          toast('Google অ্যাডমিন লগইন সফল হয়েছে');
        } catch (err: any) {
          modal = { type: 'login', error: err.message || 'Google লগইন ব্যর্থ' };
        } finally {
          busy = false;
          render();
        }
        return;
      }

      if (target.closest('#fnBtnLogout')) {
        const bridge = getAdminBridge();
        if (bridge?.logout) await bridge.logout();
        else sessionStorage.removeItem('geb_admin_token_v1');
        toast('অ্যাডমিন লগআউট হয়েছে');
        render();
        return;
      }

      if (target.closest('#fnBtnPrint')) {
        document.body.classList.add('fn-printing');
        window.print();
        setTimeout(() => document.body.classList.remove('fn-printing'), 800);
        return;
      }

      if (target.closest('#fnCsvBtn')) {
        const funds = getFundsData();
        exportCsv(funds, computeSummary(funds));
        return;
      }

      if (target.closest('#fnBtnAddDep')) {
        modal = { type: 'deposit' };
        render();
        return;
      }

      if (target.closest('#fnBtnAddExp') || target.closest('#fnAddExpInline') || target.closest('#fnAddExpEmpty')) {
        modal = { type: 'expense' };
        render();
        return;
      }

      if (target.closest('#fnBtnCfg')) {
        modal = { type: 'config' };
        render();
        return;
      }

      if (target.closest('#fnClearTargetBtn')) {
        const batchInp = document.getElementById('fnCfgBatchTotal') as HTMLInputElement | null;
        const perInp = document.getElementById('fnCfgTarget') as HTMLInputElement | null;
        const hintEl = document.getElementById('fnCfgCalcSummary');
        if (batchInp) batchInp.value = '0';
        if (perInp) perInp.value = '0';
        if (hintEl) hintEl.textContent = 'লক্ষ্যমাত্রা ০ থাকলে বকেয়া (Due) দেখাবে না — শুধু কে কত টাকা জমা দিয়েছে তা দেখাবে।';
        return;
      }

      if (target.closest('#fnClearBkashQr')) {
        const inp = document.getElementById('fnCfgBkashUrl') as HTMLInputElement | null;
        if (inp) inp.value = '';
        toast('বিকাশ কাস্টম QR সরানো হয়েছে — সেভ করুন');
        return;
      }

      if (target.closest('#fnClearNagadQr')) {
        const inp = document.getElementById('fnCfgNagadUrl') as HTMLInputElement | null;
        if (inp) inp.value = '';
        toast('নগদ কাস্টম QR সরানো হয়েছে — সেভ করুন');
        return;
      }

      const quickPay = target.closest<HTMLElement>('[data-quick-pay]');
      if (quickPay?.dataset.quickPay) {
        modal = { type: 'deposit', prefillRegNo: quickPay.dataset.quickPay };
        render();
        return;
      }

      const viewStu = target.closest<HTMLElement>('[data-view-stu]');
      if (viewStu?.dataset.viewStu) {
        modal = { type: 'student', regNo: viewStu.dataset.viewStu };
        render();
        return;
      }

      const editDep = target.closest<HTMLElement>('[data-edit-dep]');
      if (editDep?.dataset.editDep) {
        const funds = getFundsData();
        const found = funds.contributions.find((c) => c.id === editDep.dataset.editDep);
        if (found) {
          modal = { type: 'deposit', edit: found };
          render();
        }
        return;
      }

      const delDep = target.closest<HTMLElement>('[data-del-dep]');
      if (delDep?.dataset.delDep) {
        const depId = delDep.dataset.delDep;
        modal = {
          type: 'confirm',
          message: 'এই শিক্ষার্থীর জমার এন্ট্রি স্থায়ীভাবে মুছে ফেলবেন?',
          onConfirm: async () => {
            const res = await api(`/api/admin/funds/contributions/${encodeURIComponent(depId)}`, { method: 'DELETE' });
            refreshAppData(res.data);
            modal = null;
            toast('জমার এন্ট্রি মুছে ফেলা হয়েছে');
          },
        };
        render();
        return;
      }

      const editExp = target.closest<HTMLElement>('[data-edit-exp]');
      if (editExp?.dataset.editExp) {
        const funds = getFundsData();
        const found = funds.expenses.find((x) => x.id === editExp.dataset.editExp);
        if (found) {
          modal = { type: 'expense', edit: found };
          render();
        }
        return;
      }

      const delExp = target.closest<HTMLElement>('[data-del-exp]');
      if (delExp?.dataset.delExp) {
        const expId = delExp.dataset.delExp;
        modal = {
          type: 'confirm',
          message: 'এই খরচের এন্ট্রি স্থায়ীভাবে মুছে ফেলবেন?',
          onConfirm: async () => {
            const res = await api(`/api/admin/funds/expenses/${encodeURIComponent(expId)}`, { method: 'DELETE' });
            refreshAppData(res.data);
            modal = null;
            toast('খরচের এন্ট্রি মুছে ফেলা হয়েছে');
          },
        };
        render();
      }
    });

    window.addEventListener('geb:admin-auth', () => {
      render();
    });
  }

  bindEvents();
  render();
}

const w = window as any;
w.GEBReady = w.GEBReady || [];
w.GEBReady.push(() => {
  initBatchFunds();
});
