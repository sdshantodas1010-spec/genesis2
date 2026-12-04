import QRCode from 'qrcode';
import { toPng } from 'html-to-image';
import { GEB_STUDENTS } from '../shared/students';

type AspectId = '1:1' | '1500x500';
type Base = 'A' | 'C' | 'G' | 'T';

interface BioStats {
  displayName: string;
  regNo: string;
  canonicalName: string;
  seq: string;
  n: number;
  counts: Record<Base, number>;
  gcPct: number;
  cardId: string;
  serial: string;
  words: Array<{ word: string; bp: number }>;
  gFragments: number[];
}

interface CardState {
  regNo: string;
  name: string;
  bloodGroup: string;
  homeDistrict: string;
  residence: string;
  residenceCustom: string;
  mobile: string;
  photoDataUrl: string;
  aspect: AspectId;
  flipped: boolean;
}

declare global {
  interface Window {
    GEB_DNA?: {
      encode: (name: string) => string;
      analyze: (name: string, regNo?: string) => BioStats;
    };
  }
}

const BASES: readonly Base[] = ['A', 'C', 'G', 'T'];

const HELIX_COL: Record<Base, string> = {
  A: '#3CF0C8',
  T: '#FF4FD8',
  C: '#38BDF8',
  G: '#FBBF24',
};

const ASPECTS: Record<AspectId, { label: string; short: string; w: number; h: number }> = {
  '1:1': { label: 'Square (1:1)', short: '1:1', w: 460, h: 460 },
  '1500x500': { label: 'Banner (3:1)', short: '3:1', w: 690, h: 230 },
};

const BLOOD_GROUPS = ['', 'A+', 'A−', 'B+', 'B−', 'O+', 'O−', 'AB+', 'AB−'];

interface ResidenceOption {
  value: string;
  label: string;
}

const SYLHET_RESIDENCES: ResidenceOption[] = [
  { value: '', label: 'Select present address (Sylhet)…' },
  { value: 'Ambarkhana', label: 'আম্বরখানা · Ambarkhana' },
  { value: 'Subidbazar', label: 'সুবিদবাজার · Subidbazar' },
  { value: 'Modina Market', label: 'মদিনা মার্কেট · Modina Market' },
  { value: 'Rikabibazar', label: 'রিকাবীবাজার · Rikabibazar' },
  { value: 'Chouhatta', label: 'চৌহাট্টা · Chouhatta' },
  { value: 'Eidgah', label: 'ঈদগাহ · Eidgah (Shahi Eidgah)' },
  { value: 'Naiorpul', label: 'নাইওরপুল · Naiorpul' },
  { value: 'Kumarpara', label: 'কুমারপাড়া · Kumarpara' },
  { value: 'Shibgonj', label: 'শিবগঞ্জ · Shibgonj' },
  { value: 'Tilagor', label: 'টিলাগড় · Tilagor' },
  { value: 'Baluchor', label: 'বালুচর · Baluchor' },
  { value: 'Lakkatura', label: 'লাক্কাতুরা · Lakkatura' },
  { value: 'Kadamtali', label: 'কদমতলী · Kadamtali' },
  { value: 'Bondor Point', label: 'বন্দর পয়েন্ট · Bondor Point' },
  { value: 'Shahparan Hall (SUST)', label: 'Shahparan Hall (SUST)' },
  { value: 'Syed Mujtaba Ali Hall (SUST)', label: 'Syed Mujtaba Ali Hall (SUST)' },
  { value: 'Begum Sirajunnesa Hall (SUST)', label: 'Begum Sirajunnesa Hall (SUST)' },
  { value: 'Jahanara Imam Hall (SUST)', label: 'Jahanara Imam Hall (SUST)' },
  { value: '__CUSTOM__', label: 'অন্যান্য (নিজে লিখুন)' },
];

const RESIDENCE_ALIAS: Record<string, string> = {
  'Madina Market': 'Modina Market',
  'Subid Bazar': 'Subidbazar',
  'Chowhatta': 'Chouhatta',
  'Bondor': 'Bondor Point',
};

const BD_DISTRICTS = [
  'Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria', 'Chandpur',
  'Chapainawabganj', 'Chattogram', 'Chuadanga', 'Comilla', "Cox's Bazar", 'Dhaka', 'Dinajpur',
  'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj', 'Habiganj', 'Jamalpur', 'Jashore',
  'Jhalokathi', 'Jhenaidah', 'Joypurhat', 'Khagrachhari', 'Khulna', 'Kishoreganj', 'Kurigram',
  'Kushtia', 'Lakshmipur', 'Lalmonirhat', 'Madaripur', 'Magura', 'Manikganj', 'Meherpur',
  'Moulvibazar', 'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail', 'Narayanganj', 'Narsingdi',
  'Natore', 'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna', 'Panchagarh', 'Patuakhali',
  'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati', 'Rangpur', 'Satkhira', 'Shariatpur',
  'Sherpur', 'Sirajganj', 'Sunamganj', 'Sylhet', 'Tangail', 'Thakurgaon',
];

const STORAGE_KEY = 'genesis22_student_id_v2';

function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
}

function encodeName(rawName: string): string {
  const clean = rawName.normalize('NFC').replace(/\s+/g, ' ').trim().toUpperCase() || 'GEB 22';
  const bytes = new TextEncoder().encode(clean);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    out += BASES[(b >> 6) & 3] + BASES[(b >> 4) & 3] + BASES[(b >> 2) & 3] + BASES[b & 3];
  }
  return out;
}

function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function analyzeDna(rawName: string, regNo = ''): BioStats {
  const display = rawName.normalize('NFC').replace(/\s+/g, ' ').trim() || GEB_STUDENTS[0]?.name || 'SHANTO DAS';
  const canonical = display.toUpperCase();
  const seq = encodeName(display);
  const counts: Record<Base, number> = { A: 0, C: 0, G: 0, T: 0 };
  for (let i = 0; i < seq.length; i++) {
    const ch = seq[i] as Base;
    if (counts[ch] !== undefined) counts[ch]++;
  }
  const n = seq.length || 1;
  const gcPct = ((counts.G + counts.C) / n) * 100;
  const hash = fnv1a(`${canonical}:${regNo}`);
  const hexId = (hash & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  const cardId = `GEB-22-${hexId}`;
  const serial = `SUST 36 · #${String(100 + (hash % 900)).padStart(3, '0')}`;

  const wordTokens = canonical.split(/\s+/).filter(Boolean);
  const words = wordTokens.map((w) => ({
    word: w,
    bp: new TextEncoder().encode(w).length * 4,
  }));

  const gSplits = seq.split('G').map((f) => Math.max(1, f.length));
  const gFragments = gSplits.filter((v, idx) => !(v === 1 && idx === gSplits.length - 1 && seq.endsWith('G'))).slice(0, 8);

  return {
    displayName: display,
    regNo: regNo || '',
    canonicalName: canonical,
    seq,
    n,
    counts,
    gcPct,
    cardId,
    serial,
    words,
    gFragments: gFragments.length ? gFragments : [n],
  };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'G22';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function buildQrSvg(text: string, darkColor = '#0B1120', lightColor = '#FFFFFF', pad = 2): string {
  try {
    const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
    const modules = qr.modules;
    const size = modules.size;
    const total = size + pad * 2;
    let d = '';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules.get(r, c)) {
          d += `M${c + pad},${r + pad}h1v1h-1z`;
        }
      }
    }
    return `<svg viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Student ID QR"><rect width="${total}" height="${total}" rx="2" fill="${lightColor}"/><path d="${d}" fill="${darkColor}"/></svg>`;
  } catch {
    return '';
  }
}

function buildShareUrl(regNo: string, name: string): string {
  const origin = typeof location !== 'undefined' && location.origin && location.origin !== 'null' ? location.origin : 'https://genesis22.ai.studio';
  const param = regNo ? `reg=${encodeURIComponent(regNo)}` : `dna=${encodeURIComponent(name.trim())}`;
  return `${origin}/?${param}#dnacard`;
}

function processStudentPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return reject(new Error('Invalid file'));
      const img = new Image();
      img.onload = () => {
        try {
          const size = 360;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(reader.result as string);
          const minSide = Math.min(img.naturalWidth || size, img.naturalHeight || size);
          const sx = ((img.naturalWidth || size) - minSide) / 2;
          const sy = ((img.naturalHeight || size) - minSide) / 2;
          ctx.fillStyle = '#0F0720';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL('image/jpeg', 0.88));
        } catch {
          resolve(reader.result as string);
        }
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Read failed'));
    reader.readAsDataURL(file);
  });
}

function renderMiniGelStripe(bio: BioStats, uid: string): string {
  const W = 380;
  const H = 28;
  const laneCount = 24;
  let bands = '';
  for (let i = 0; i < laneCount; i++) {
    const base = bio.seq[(i * 2) % bio.seq.length] as Base;
    const x = 8 + i * 15.2;
    const y = base === 'A' ? 5 : base === 'T' ? 11 : base === 'C' ? 16 : 21;
    const col = base === 'A' ? '#E879F9' : base === 'T' ? '#C084FC' : base === 'C' ? '#38BDF8' : '#F3E8FF';
    bands += `<rect x="${x.toFixed(1)}" y="${y}" width="10" height="3.2" rx="1.6" fill="${col}" opacity="0.88" filter="url(#${uid}-uv)"/>`;
  }
  return `<svg class="dnac-gel-stripe" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <filter id="${uid}-uv" x="-30%" y="-80%" width="160%" height="260%">
        <feGaussianBlur stdDeviation="1.4" result="g"/>
        <feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="6" fill="rgba(11,5,22,0.85)" stroke="rgba(199,155,255,0.22)"/>
    ${bands}
  </svg>`;
}

function resolveResidenceText(st: CardState): string {
  if (st.residence === '__CUSTOM__') return st.residenceCustom.trim() || 'Sylhet';
  return st.residence.trim() || 'Sylhet';
}

function renderGelStudentIdFront(bio: BioStats, st: CardState, uid: string): string {
  const residenceLabel = resolveResidenceText(st);
  const districtLabel = st.homeDistrict.trim() || '—';
  const mobileLabel = st.mobile.trim() || '—';
  const bloodLabel = st.bloodGroup || '—';
  const isBanner = st.aspect === '1500x500';

  const portraitMarkup = st.photoDataUrl
    ? `<img src="${esc(st.photoDataUrl)}" alt="${esc(bio.displayName)}">`
    : `<div class="dnac-avatar-fallback"><span>${esc(getInitials(bio.displayName))}</span><small>GEB 22</small></div>`;

  if (isBanner) {
    return `<div class="dnac-face dnac-front dnac-t-gel is-banner">
      <div class="dnac-banner-grid">
        <div class="dnac-banner-left">
          <div class="dnac-portrait is-banner">${portraitMarkup}</div>
        </div>
        <div class="dnac-banner-main">
          <div class="dnac-hd compact">
            <div>
              <div class="dnac-kicker">GENESIS 22 · GEB DNA CARD</div>
              <div class="dnac-dept">Genetic Engineering &amp; Biotechnology · SUST</div>
            </div>
            <span class="dnac-blood-tag${st.bloodGroup ? ' has-bg' : ''}">Blood: ${esc(bloodLabel)}</span>
          </div>

          <div class="dnac-identity-row">
            <h3 class="dnac-name">${esc(bio.displayName)}</h3>
            <span class="dnac-reg-code">${esc(st.regNo)}</span>
          </div>

          <div class="dnac-id-grid banner">
            <div class="dnac-id-cell"><span>HOME DISTRICT</span><b>${esc(districtLabel)}</b></div>
            <div class="dnac-id-cell"><span>PRESENT ADDRESS</span><b>${esc(residenceLabel)}</b></div>
            <div class="dnac-id-cell"><span>MOBILE</span><b class="mono">${esc(mobileLabel)}</b></div>
            <div class="dnac-id-cell"><span>DNA BARCODE</span><b class="mono">${esc(bio.cardId)}</b></div>
          </div>

          <div class="dnac-stripe-wrap">
            ${renderMiniGelStripe(bio, uid)}
          </div>
        </div>
      </div>
    </div>`;
  }

  return `<div class="dnac-face dnac-front dnac-t-gel">
    <div class="dnac-hd">
      <div>
        <div class="dnac-kicker">GENESIS 22 · GEB DNA CARD</div>
        <div class="dnac-dept">Genetic Engineering &amp; Biotechnology · SUST</div>
      </div>
      <span class="dnac-uv-stamp">GEL LAB</span>
    </div>

    <div class="dnac-hero-id">
      <div class="dnac-portrait">${portraitMarkup}</div>
      <div class="dnac-hero-info">
        <h3 class="dnac-name">${esc(bio.displayName)}</h3>
        <div class="dnac-reg-line">
          <span>REG NO</span>
          <b>${esc(st.regNo)}</b>
        </div>
        <div class="dnac-badge-row">
          <span class="dnac-batch-tag">GEB 22 · SUST 36</span>
          <span class="dnac-blood-tag${st.bloodGroup ? ' has-bg' : ''}">Blood: ${esc(bloodLabel)}</span>
        </div>
      </div>
    </div>

    <div class="dnac-id-grid">
      <div class="dnac-id-cell">
        <span>HOME DISTRICT</span>
        <b>${esc(districtLabel)}</b>
      </div>
      <div class="dnac-id-cell">
        <span>PRESENT ADDRESS</span>
        <b>${esc(residenceLabel)}</b>
      </div>
      <div class="dnac-id-cell">
        <span>MOBILE NO.</span>
        <b class="mono">${esc(mobileLabel)}</b>
      </div>
      <div class="dnac-id-cell">
        <span>DNA PROFILE ID</span>
        <b class="mono">${esc(bio.cardId)} · ${bio.gcPct.toFixed(0)}% GC</b>
      </div>
    </div>

    <div class="dnac-gel-footer">
      <div class="dnac-gel-foot-lbl">
        <span>5'→3' UV GEL BANDPRINT</span>
        <code>${bio.n} bp</code>
      </div>
      ${renderMiniGelStripe(bio, uid)}
    </div>
  </div>`;
}

function renderBackFace(bio: BioStats, st: CardState): string {
  const shareUrl = buildShareUrl(st.regNo, bio.displayName);
  const qrSvg = buildQrSvg(shareUrl, '#0B1120', '#FFFFFF', 2);
  const residenceLabel = resolveResidenceText(st);
  const isBanner = st.aspect === '1500x500';
  const seqPreview = bio.seq.slice(0, isBanner ? 24 : 36).match(/.{1,4}/g) || [];

  return `<div class="dnac-face dnac-back${isBanner ? ' is-banner' : ''}">
    <div class="dnac-back-hd">
      <div>
        <div class="dnac-kicker">VERIFICATION · GEB 22ND BATCH</div>
        <h3>${esc(bio.displayName)}</h3>
      </div>
      <code>${esc(st.regNo)}</code>
    </div>

    <div class="dnac-back-meta-grid">
      <div><span>BLOOD GROUP</span><b>${esc(st.bloodGroup || '—')}</b></div>
      <div><span>HOME DISTRICT</span><b>${esc(st.homeDistrict.trim() || '—')}</b></div>
      <div><span>SYLHET AREA</span><b>${esc(residenceLabel)}</b></div>
      <div><span>MOBILE</span><b>${esc(st.mobile.trim() || '—')}</b></div>
    </div>

    <div class="dnac-back-sec">
      <div class="dnac-back-lbl">5' → 3' DNA SIGNATURE (${bio.n} bp)</div>
      <div class="dnac-back-codons">
        ${seqPreview
          .map(
            (grp, idx) =>
              `<span class="dnac-codon4"><small>${idx + 1}</small>${grp
                .split('')
                .map((b) => `<b style="color:${HELIX_COL[b as Base]}">${b}</b>`)
                .join('')}</span>`
          )
          .join('')}
      </div>
    </div>

    <div class="dnac-back-qrrow">
      <div class="dnac-back-qr">${qrSvg}</div>
      <div class="dnac-back-qrinfo">
        <b>Department of GEB · SUST</b>
        <span>${esc(bio.displayName)} (${esc(st.regNo)})</span>
        <code>${esc(bio.cardId)} · ${esc(bio.serial)}</code>
      </div>
    </div>
  </div>`;
}

function loadSavedState(): Partial<CardState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveState(st: CardState) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        regNo: st.regNo,
        name: st.name,
        bloodGroup: st.bloodGroup,
        homeDistrict: st.homeDistrict,
        residence: st.residence,
        residenceCustom: st.residenceCustom,
        mobile: st.mobile,
        aspect: st.aspect,
        photoDataUrl: st.photoDataUrl.length < 180000 ? st.photoDataUrl : '',
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

function initDnaCard() {
  const root = document.getElementById('dnaMount');
  if (!root) return;

  const firstStu = GEB_STUDENTS[0] || { name: 'SHANTO DAS', regNo: '2025331001' };
  const saved = loadSavedState();

  const rawResidence = saved.residence ? (RESIDENCE_ALIAS[saved.residence] || saved.residence) : 'Modina Market';
  const validResidence = SYLHET_RESIDENCES.some((r) => r.value === rawResidence) ? rawResidence : 'Modina Market';

  const state: CardState = {
    regNo: saved.regNo || firstStu.regNo,
    name: saved.name || firstStu.name,
    bloodGroup: saved.bloodGroup || 'O+',
    homeDistrict: saved.homeDistrict || '',
    residence: validResidence,
    residenceCustom: saved.residenceCustom || '',
    mobile: saved.mobile || '',
    photoDataUrl: saved.photoDataUrl || '',
    aspect: saved.aspect === '1500x500' ? '1500x500' : '1:1',
    flipped: false,
  };

  // Validate saved student still belongs strictly to GEB 22
  const matchedSaved = GEB_STUDENTS.find((s) => s.regNo === state.regNo || s.name === state.name);
  if (matchedSaved) {
    state.regNo = matchedSaved.regNo;
    state.name = matchedSaved.name;
  } else {
    state.regNo = firstStu.regNo;
    state.name = firstStu.name;
  }

  try {
    const qs = new URLSearchParams(location.search);
    const regParam = qs.get('reg') || '';
    const dnaParam = qs.get('dna') || '';
    const found = GEB_STUDENTS.find(
      (s) =>
        (regParam && s.regNo === regParam.trim()) ||
        (dnaParam && s.name.toLowerCase() === dnaParam.trim().toLowerCase())
    );
    if (found) {
      state.regNo = found.regNo;
      state.name = found.name;
    }
  } catch {
    // ignore query parse errors
  }

  let busy = false;
  const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function activeBio(): BioStats {
    return analyzeDna(state.name, state.regNo);
  }

  function renderCardMarkup(bio: BioStats, uid: string, forceFront = false): string {
    const frontHtml = renderGelStudentIdFront(bio, state, uid);
    const backHtml = forceFront ? '' : renderBackFace(bio, state);
    return `<div class="dnac-card-inner${state.flipped && !forceFront ? ' is-flipped' : ''}">
      ${frontHtml}
      ${backHtml}
    </div>`;
  }

  function buildShellHtml(): string {
    const studentOptions = GEB_STUDENTS.map(
      (s) => `<option value="${esc(s.regNo)}"${s.regNo === state.regNo ? ' selected' : ''}>${esc(s.regNo)} — ${esc(s.name)}</option>`
    ).join('');

    const residenceOptions = SYLHET_RESIDENCES.map(
      (r) => `<option value="${esc(r.value)}"${state.residence === r.value ? ' selected' : ''}>${esc(r.label)}</option>`
    ).join('');

    return `<div class="dnac-studio">
      <div class="dnac-controls">
        <div class="dnac-panel">
          <div class="exrow">
            <label class="exl" for="dBatchPick">GEB 22nd Batch Student</label>
            <select class="fld" id="dBatchPick">${studentOptions}</select>
          </div>

          <div class="dnac-grid2">
            <div class="exrow">
              <label class="exl" for="dRegNo">Registration No.</label>
              <input class="fld mono" id="dRegNo" value="${esc(state.regNo)}" readonly aria-readonly="true">
            </div>
            <div class="exrow">
              <label class="exl" for="dBlood">Blood Group</label>
              <select class="fld" id="dBlood">
                ${BLOOD_GROUPS.map((bg) => `<option value="${esc(bg)}"${bg === state.bloodGroup ? ' selected' : ''}>${bg ? bg : 'Select…'}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="dnac-grid2">
            <div class="exrow">
              <label class="exl" for="dDistrict">Home District</label>
              <input class="fld" id="dDistrict" list="dDistrictList" maxlength="32" value="${esc(state.homeDistrict)}" placeholder="e.g. Sylhet, Dhaka" autocomplete="off">
              <datalist id="dDistrictList">${BD_DISTRICTS.map((d) => `<option value="${esc(d)}"></option>`).join('')}</datalist>
            </div>
            <div class="exrow">
              <label class="exl" for="dMobile">Mobile Number</label>
              <input class="fld mono" id="dMobile" type="tel" maxlength="20" value="${esc(state.mobile)}" placeholder="017XXXXXXXX" autocomplete="off">
            </div>
          </div>

          <div class="exrow">
            <label class="exl" for="dResidence">Present Address (Sylhet)</label>
            <select class="fld" id="dResidence">${residenceOptions}</select>
          </div>

          <div class="exrow" id="dResCustomWrap"${state.residence === '__CUSTOM__' ? '' : ' hidden'}>
            <label class="exl" for="dResidenceCustom">Custom Present Address / Hall</label>
            <input class="fld" id="dResidenceCustom" maxlength="44" value="${esc(state.residenceCustom)}" placeholder="Type area or hall name">
          </div>

          <div class="exrow">
            <span class="exl">Student Photo (Optional)</span>
            <div class="dnac-photo-ctrl">
              <input type="file" id="dPhotoInput" accept="image/*" hidden>
              <button type="button" class="btn ghost sm" id="dPhotoBtn">${state.photoDataUrl ? 'Change Photo' : 'Upload Photo'}</button>
              <button type="button" class="btn ghost sm" id="dPhotoClr"${state.photoDataUrl ? '' : ' hidden'}>Remove</button>
            </div>
          </div>

          <div class="exrow">
            <span class="exl">Card Size</span>
            <div class="dnac-seg" id="dFmt" role="group" aria-label="Card Ratio">
              ${(Object.keys(ASPECTS) as AspectId[])
                .map((k) => `<button type="button" class="fc sm" data-dfm="${k}" aria-pressed="${k === state.aspect}">${ASPECTS[k].label}</button>`)
                .join('')}
            </div>
          </div>

          <div class="dnac-actions">
            <button type="button" class="btn pri" id="dDl">⬇ Download DNA Card PNG</button>
            <button type="button" class="btn ghost" id="dFlipBtn">↻ Flip Card</button>
            <button type="button" class="btn ghost sm" id="dShare">Share</button>
            <button type="button" class="btn ghost sm" id="dCopyLink">Copy Link</button>
          </div>
        </div>
      </div>

      <div class="dnac-stage-col">
        <div class="dnac-stage-mat">
          <div class="dnac-stage-bar">
            <span id="dStageMeta"></span>
            <button type="button" class="btn ghost sm" id="dStageFlip">${state.flipped ? 'Show Front' : 'Show Back & QR'}</button>
          </div>

          <div class="dnac-card-viewport">
            <div class="dnac-card-frame ratio-${state.aspect.replace(/[^a-z0-9]/gi, '')}" id="dCardFrame" tabindex="0" role="button" aria-label="Flip GEB DNA Card"></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  root.innerHTML = buildShellHtml();

  const cardFrame = root.querySelector('#dCardFrame') as HTMLElement;
  const stageMeta = root.querySelector('#dStageMeta') as HTMLElement;
  const stageFlipBtn = root.querySelector('#dStageFlip') as HTMLButtonElement;

  function renderCard() {
    saveState(state);
    const bio = activeBio();
    cardFrame.className = `dnac-card-frame ratio-${state.aspect.replace(/[^a-z0-9]/gi, '')}`;
    cardFrame.innerHTML = renderCardMarkup(bio, 'live', false);
    stageMeta.textContent = `Gel Lab · ${ASPECTS[state.aspect].label} · ${state.regNo}`;
    stageFlipBtn.textContent = state.flipped ? 'Show Front' : 'Show Back & QR';
  }

  cardFrame.addEventListener('pointermove', (e) => {
    if (state.flipped || reduceMotion) return;
    const rect = cardFrame.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = ((px - 0.5) * 8).toFixed(2);
    const rx = ((0.5 - py) * 8).toFixed(2);
    cardFrame.style.setProperty('--tilt-rx', `${rx}deg`);
    cardFrame.style.setProperty('--tilt-ry', `${ry}deg`);
  });

  cardFrame.addEventListener('pointerleave', () => {
    cardFrame.style.setProperty('--tilt-rx', '0deg');
    cardFrame.style.setProperty('--tilt-ry', '0deg');
  });

  async function captureHighResPng(): Promise<string> {
    const bio = activeBio();
    const asp = ASPECTS[state.aspect];
    const host = document.createElement('div');
    host.className = 'dnac-export-host';
    host.style.cssText = `position:fixed;left:-9999px;top:0;width:${asp.w}px;height:${asp.h}px;pointer-events:none;z-index:-1;`;
    host.innerHTML = `<div class="dnac-card-frame dnac-exporting ratio-${state.aspect.replace(/[^a-z0-9]/gi, '')}" style="width:${asp.w}px;height:${asp.h}px;">${renderCardMarkup(bio, 'exp', !state.flipped)}</div>`;
    document.body.appendChild(host);
    const node = host.firstElementChild as HTMLElement;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      return await toPng(node, {
        width: asp.w,
        height: asp.h,
        pixelRatio: 2,
        cacheBust: true,
      });
    } catch {
      return await toPng(node, {
        width: asp.w,
        height: asp.h,
        pixelRatio: 2,
        skipFonts: true,
      });
    } finally {
      host.remove();
    }
  }

  function dataUrlToBlob(dataUrl: string): Blob {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
    const bin = atob(parts[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function copyText(text: string, msg = 'Copied') {
    const fallback = () => {
      const a = document.createElement('textarea');
      a.value = text;
      document.body.appendChild(a);
      a.select();
      try {
        document.execCommand('copy');
        (window as any).GEBX?.toast?.(msg);
      } catch {
        (window as any).GEBX?.toast?.('Copy failed');
      }
      a.remove();
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => (window as any).GEBX?.toast?.(msg), fallback);
    } else {
      fallback();
    }
  }

  root.addEventListener('input', (e) => {
    const t = e.target as HTMLElement;
    if (t.id === 'dDistrict') {
      state.homeDistrict = (t as HTMLInputElement).value;
      renderCard();
    } else if (t.id === 'dMobile') {
      state.mobile = (t as HTMLInputElement).value;
      renderCard();
    } else if (t.id === 'dResidenceCustom') {
      state.residenceCustom = (t as HTMLInputElement).value;
      renderCard();
    }
  });

  root.addEventListener('change', async (e) => {
    const t = e.target as HTMLElement;
    if (t.id === 'dBatchPick') {
      const reg = (t as HTMLSelectElement).value;
      const stu = GEB_STUDENTS.find((s) => s.regNo === reg);
      if (stu) {
        state.regNo = stu.regNo;
        state.name = stu.name;
        const regInp = root.querySelector('#dRegNo') as HTMLInputElement | null;
        if (regInp) regInp.value = stu.regNo;
        renderCard();
      }
    } else if (t.id === 'dBlood') {
      state.bloodGroup = (t as HTMLSelectElement).value;
      renderCard();
    } else if (t.id === 'dResidence') {
      state.residence = (t as HTMLSelectElement).value;
      const wrap = root.querySelector('#dResCustomWrap') as HTMLElement | null;
      if (wrap) wrap.hidden = state.residence !== '__CUSTOM__';
      renderCard();
    } else if (t.id === 'dPhotoInput') {
      const inp = t as HTMLInputElement;
      const file = inp.files?.[0];
      if (!file) return;
      try {
        state.photoDataUrl = await processStudentPhoto(file);
        const btn = root.querySelector('#dPhotoBtn');
        const clr = root.querySelector('#dPhotoClr') as HTMLElement | null;
        if (btn) btn.textContent = 'Change Photo';
        if (clr) clr.hidden = false;
        renderCard();
        (window as any).GEBX?.toast?.('ছবি যোগ হয়েছে');
      } catch {
        (window as any).GEBX?.toast?.('ছবি পড়া যায়নি');
      } finally {
        inp.value = '';
      }
    }
  });

  root.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;

    if (target.closest('#dPhotoBtn')) {
      (root.querySelector('#dPhotoInput') as HTMLInputElement | null)?.click();
      return;
    }

    if (target.closest('#dPhotoClr')) {
      state.photoDataUrl = '';
      const btn = root.querySelector('#dPhotoBtn');
      const clr = root.querySelector('#dPhotoClr') as HTMLElement | null;
      if (btn) btn.textContent = 'Upload Photo';
      if (clr) clr.hidden = true;
      renderCard();
      return;
    }

    const fmtBtn = target.closest('[data-dfm]') as HTMLElement | null;
    if (fmtBtn) {
      state.aspect = fmtBtn.dataset.dfm as AspectId;
      root.querySelectorAll('[data-dfm]').forEach((b) => b.setAttribute('aria-pressed', String(b === fmtBtn)));
      renderCard();
      return;
    }

    if (target.closest('#dFlipBtn') || target.closest('#dStageFlip') || target.closest('#dCardFrame')) {
      state.flipped = !state.flipped;
      renderCard();
      return;
    }

    if (target.closest('#dCopyLink')) {
      const bio = activeBio();
      copyText(buildShareUrl(state.regNo, bio.displayName), 'DNA Card link copied');
      return;
    }

    if (target.closest('#dDl')) {
      if (busy) return;
      busy = true;
      const btn = root.querySelector('#dDl') as HTMLButtonElement | null;
      if (btn) btn.disabled = true;
      try {
        const pngUrl = await captureHighResPng();
        const a = document.createElement('a');
        a.download = `geb22-dna-${state.regNo || 'card'}.png`;
        a.href = pngUrl;
        document.body.appendChild(a);
        a.click();
        a.remove();
        (window as any).GEBX?.toast?.('DNA Card PNG downloaded');
      } catch {
        (window as any).GEBX?.toast?.('Failed to generate PNG');
      } finally {
        busy = false;
        if (btn) btn.disabled = false;
      }
      return;
    }

    if (target.closest('#dShare')) {
      if (busy) return;
      busy = true;
      try {
        const bio = activeBio();
        const pngUrl = await captureHighResPng();
        const blob = dataUrlToBlob(pngUrl);
        const file = new File([blob], `geb22-dna-${state.regNo}.png`, { type: 'image/png' });
        const shareUrl = buildShareUrl(state.regNo, bio.displayName);
        const text = `${bio.displayName} (${state.regNo}) — GEB 22 DNA Card: ${shareUrl}`;
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text, title: 'GEB 22 DNA Card' });
        } else if (navigator.share) {
          await navigator.share({ text, url: shareUrl });
        } else {
          copyText(shareUrl, 'Card link copied');
        }
      } catch {
        // cancelled by user
      } finally {
        busy = false;
      }
    }
  });

  cardFrame.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      state.flipped = !state.flipped;
      renderCard();
    }
  });

  renderCard();
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => renderCard());
  }

  window.GEB_DNA = {
    encode: encodeName,
    analyze: (n: string, regNo?: string) => analyzeDna(n, regNo),
  };
}

if (typeof window !== 'undefined') {
  const win = window as any;
  if (win.GEBX?.register) {
    win.GEBX.register(initDnaCard);
  } else {
    win.GEBReady = win.GEBReady || [];
    win.GEBReady.push(initDnaCard);
  }
}
