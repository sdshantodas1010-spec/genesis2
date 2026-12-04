export type CoverType = 'Lab Report' | 'Assignment' | 'Project Report';
export type ThemePaletteId = 'default' | 'emerald' | 'navy' | 'burgundy' | 'bw';
export type FontPairId = 'serif' | 'sans' | 'editorial' | 'oxford' | 'tech';
export type DensityId = 'compact' | 'balanced' | 'spacious';
export type CustomLogoMode = 'beside' | 'replace';

export interface CoverData {
  customBatchMode: boolean;
  session: string;
  studentSession: string;
  semester: string;
  department: string;
  universityName: string;
  courseCode: string;
  courseName: string;
  coverType: CoverType;
  studentName: string;
  registrationNo: string;
  group: string;
  teacherName: string;
  teacherDesignation: string;
  teacherDepartment: string;
  hasCoTeacher: boolean;
  coTeacherName: string;
  coTeacherDesignation: string;
  coTeacherDepartment: string;
  experimentNo: string;
  experimentName: string;
  experimentDate: string;
  reportSubmissionDate: string;
  assignmentName: string;
  assignmentDate: string;
  assignmentSubmissionDate: string;
  designId: string;
  themePalette: ThemePaletteId;
  fontPair: FontPairId;
  density: DensityId;
  bindingShift: boolean;
  showGuides: boolean;
  customLogoDataUrl: string;
  customLogoMode: CustomLogoMode;
}

export interface ComboOption {
  value: string;
  primary: string;
  secondary?: string;
  searchText?: string;
}

export interface DesignMeta {
  id: string;
  title: string;
  subtitle: string;
}

export interface CoverPalette {
  primary: string;
  secondary: string;
  accentWarm: string;
  pageBg: string;
  pageBgGradEnd: string;
  cardBg: string;
  cardBorder: string;
  titleColor: string;
  subtitleColor: string;
  textMain: string;
  textMuted: string;
  onPrimary: string;
  divider: string;
  motif: string;
  isDarkCard: boolean;
}

export interface LayoutMetrics {
  fontScale: number;
  spaceScale: number;
  padTop: number;
  padBottom: number;
  padLeft: number;
  padRight: number;
  frameInsetLeft: number;
  uniFs: number;
  deptFs: number;
  courseFs: number;
  titleFs: number;
  bodyFs: number;
  detailsFs: number;
  crestSize: number;
}

export const STORAGE_KEY = 'genesis_studio_form_v3';

export const FIXED_META = {
  session: '2025-2026',
  studentSession: '2025-2026',
  semester: '1st Year, 2nd Semester',
  department: 'Genetic Engineering and Biotechnology',
  universityName: 'Shahjalal University of Science and Technology',
};

export const DEFAULT_DATA: CoverData = {
  customBatchMode: false,
  ...FIXED_META,
  courseCode: '',
  courseName: '',
  coverType: 'Lab Report',
  studentName: '',
  registrationNo: '',
  group: '',
  teacherName: '',
  teacherDesignation: 'Professor',
  teacherDepartment: 'Department of Genetic Engineering and Biotechnology',
  hasCoTeacher: false,
  coTeacherName: '',
  coTeacherDesignation: 'Lab Instructor',
  coTeacherDepartment: 'Department of Genetic Engineering and Biotechnology',
  experimentNo: '',
  experimentName: '',
  experimentDate: '',
  reportSubmissionDate: '',
  assignmentName: '',
  assignmentDate: '',
  assignmentSubmissionDate: '',
  designId: 'classic-clean',
  themePalette: 'default',
  fontPair: 'serif',
  density: 'balanced',
  bindingShift: false,
  showGuides: false,
  customLogoDataUrl: '',
  customLogoMode: 'beside',
};

export const COURSES = [
  { code: 'GEB 0512 1231', title: 'Basic Biochemistry' },
  { code: 'GEB 0512 1232', title: 'Basic Biochemistry Lab' },
  { code: 'GEB 0512 1233', title: 'Cytology' },
  { code: 'GEB 0512 1234', title: 'Cytology Lab' },
  { code: 'GEB 0512 1235', title: 'Principles of Genetics' },
  { code: 'CSE 0613 1206J', title: 'Python Programming Lab' },
  { code: 'ENG 0231 1201J', title: 'Effective Communication in English' },
  { code: 'ENG 0231 1202J', title: 'English Language Lab' },
  { code: 'SCW 0417 1201J', title: 'Industrial Relations and Human Resource Management' },
  { code: 'GEB 0512 1250', title: 'Viva Voce' },
];

export const TEACHERS = [
  { name: 'Dr Md Abul Kalam Azad', designation: 'Professor' },
  { name: 'Md Shamsul Haque Prodhan, PhD', designation: 'Professor' },
  { name: 'Dr S M Abu Sayem', designation: 'Professor' },
  { name: 'Dr Md Kamrul Islam', designation: 'Professor' },
  { name: 'Dr. Md. Abdullah Al Mamun', designation: 'Professor & Head' },
  { name: 'Dr. Md. Faruque Miah', designation: 'Professor' },
  { name: 'Dr Mohammad Jakir Hosen', designation: 'Professor' },
  { name: 'Dr. Md Jahangir Alam', designation: 'Professor' },
  { name: 'Dr. Mohammad Zahangir Alam', designation: 'Professor' },
  { name: 'Asif Iqbal, Ph.D.', designation: 'Professor' },
  { name: 'Md Asraful Jahan, PhD', designation: 'Professor' },
  { name: 'Md Shakhinur Islam Mondal, PhD', designation: 'Professor' },
  { name: 'Dr. Md Ashrafuzzaman', designation: 'Professor' },
  { name: 'Anindita Chakraborty, PhD', designation: 'Professor' },
  { name: 'Dr. Gokul Chandra Biswas', designation: 'Professor' },
  { name: 'Md Jahangir Alam, PhD', designation: 'Professor' },
  { name: 'Zobada Kanak Khan', designation: 'Associate Professor' },
  { name: 'Dr. Md Javed FOYSAL', designation: 'Associate Professor' },
  { name: 'Md Hazrat Ali', designation: 'Associate Professor' },
  { name: 'Ziaul Faruque Joy', designation: 'Associate Professor' },
  { name: 'Md Toasin Hossain Aunkor', designation: 'Assistant Professor' },
  { name: 'Asif Mahmud', designation: 'Assistant Professor' },
  { name: 'G. M. Nurnabi Azad Jewel', designation: 'Assistant Professor' },
  { name: 'Musammat Kulsuma Begum', designation: 'Lecturer' },
];

export const GROUPS = [
  { value: 'No', label: 'No', hint: 'Individual' },
  { value: '1', label: '1', hint: 'Group 1' },
  { value: '2', label: '2', hint: 'Group 2' },
  { value: '3', label: '3', hint: 'Group 3' },
  { value: '4', label: '4', hint: 'Group 4' },
  { value: '5', label: '5', hint: 'Group 5' },
  { value: '6', label: '6', hint: 'Group 6' },
  { value: '7', label: '7', hint: 'Group 7' },
  { value: '8', label: '8', hint: 'Group 8' },
  { value: '9', label: '9', hint: 'Group 9' },
  { value: '10', label: '10', hint: 'Group 10' },
];

export const EXPERIMENT_NOS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];

export const DESIGNATIONS = [
  'Professor',
  'Professor & Head',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Lab Instructor',
  'Teaching Assistant',
  'Adjunct Faculty',
];

export const SEMESTERS = [
  '1st Year, 1st Semester',
  '1st Year, 2nd Semester',
  '2nd Year, 1st Semester',
  '2nd Year, 2nd Semester',
  '3rd Year, 1st Semester',
  '3rd Year, 2nd Semester',
  '4th Year, 1st Semester',
  '4th Year, 2nd Semester',
  'MS 1st Semester',
  'MS 2nd Semester',
];

export const DEPARTMENTS = [
  'Genetic Engineering and Biotechnology',
  'Biochemistry and Molecular Biology',
  'Computer Science and Engineering',
  'Chemical Engineering and Polymer Science',
  'Chemistry',
  'Physics',
  'Mathematics',
  'Statistics',
  'Electrical and Electronic Engineering',
  'Civil and Environmental Engineering',
  'Food Engineering and Tea Technology',
  'Forestry and Environmental Science',
];

export const FONT_PAIR_OPTIONS: { id: FontPairId; label: string }[] = [
  { id: 'serif', label: 'Academic Serif' },
  { id: 'sans', label: 'Modern Sans' },
  { id: 'editorial', label: 'Editorial Display' },
  { id: 'oxford', label: 'Oxford Classic' },
  { id: 'tech', label: 'Technical Mono' },
];

export const PALETTE_OPTIONS: { id: ThemePaletteId; label: string; swatch: string }[] = [
  { id: 'default', label: 'Default', swatch: '#0F4C5C' },
  { id: 'emerald', label: 'Emerald', swatch: '#047857' },
  { id: 'navy', label: 'Royal Navy', swatch: '#1E40AF' },
  { id: 'burgundy', label: 'Burgundy', swatch: '#7F1D1D' },
  { id: 'bw', label: 'Classic B&W', swatch: '#0F172A' },
];

export const DESIGNS: DesignMeta[] = [
  {
    id: 'classic-clean',
    title: 'Design 1 · Classic Academic',
    subtitle: 'Pure white formal layout with clean rounded course box & serif heading',
  },
  {
    id: 'bio-helix',
    title: 'Design 2 · Bio Helix Editorial',
    subtitle: 'Clean DNA double-helix accent with subtle molecular hexagons',
  },
  {
    id: 'tech-circuit',
    title: 'Design 3 · Tech Circuit Studio',
    subtitle: 'Modern slate-washed backdrop with precision circuit corner traces',
  },
  {
    id: 'ornamental-bioscience',
    title: 'Design 4 · Royal Teal & Gold Plaque',
    subtitle: 'Ornamental navy-gold framed plaques with sleek watermark geometry',
  },
  {
    id: 'emerald-crest-banner',
    title: 'Design 5 · Emerald Institutional Header',
    subtitle: 'Full-width deep emerald masthead with gold trim & structured submission grid',
  },
  {
    id: 'genomic-double-strand',
    title: 'Design 6 · Genomic Ribbon Editorial',
    subtitle: 'Vertical DNA sequencing margin bar with modern editorial course layout',
  },
  {
    id: 'swiss-minimal-grid',
    title: 'Design 7 · Swiss Double-Frame Minimal',
    subtitle: 'Razor-sharp architectural monochrome grid ideal for formal black & white print',
  },
  {
    id: 'sapphire-modern-card',
    title: 'Design 8 · Sapphire Cellular Studio',
    subtitle: 'Royal sapphire accents with subtle hexagonal geometry & framed metadata',
  },
  {
    id: 'botanical-crimson-seal',
    title: 'Design 9 · Heritage Crimson & Ivory',
    subtitle: 'Warm ivory paper with burgundy-gold corner brackets & centered crest seal',
  },
  {
    id: 'molecular-hexagon-lab',
    title: 'Design 10 · Molecular Hexagon Lattice',
    subtitle: 'Teal-indigo molecular lattice header with circular institutional seal',
  },
];

export const esc = (s: unknown): string =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string)
  );

export function fmtDate(val: string): string {
  if (!val) return '';
  const parts = val.split('-');
  return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : val;
}

export function formatDepartment(dept: string, customBatchMode = false): string {
  const clean = (dept || '').trim();
  if (!clean) return customBatchMode ? '' : 'Department of Genetic Engineering and Biotechnology';
  return /^department\s+of\s+/i.test(clean) ? clean : `Department of ${clean}`;
}

export function getEffectiveMeta(d: CoverData) {
  if (!d.customBatchMode) return { ...FIXED_META };
  return {
    session: (d.session || '').trim(),
    studentSession: (d.studentSession || d.session || '').trim(),
    semester: (d.semester || '').trim(),
    department: (d.department || '').trim(),
    universityName: (d.universityName || '').trim(),
  };
}

export function buildFilename(d: CoverData, ext: string): string {
  const code = (d.courseCode || 'GENESIS').replace(/[^a-zA-Z0-9]+/g, '') || 'GENESIS';
  let part = '';
  if (d.coverType === 'Assignment') {
    part = 'Assignment';
  } else {
    const expRaw = (d.experimentNo || '').trim().replace(/[^a-zA-Z0-9]+/g, '');
    if (expRaw) {
      part = `Exp${/^\d+$/.test(expRaw) ? expRaw.padStart(2, '0') : expRaw}`;
    } else {
      part = d.coverType === 'Project Report' ? 'Project' : 'LabReport';
    }
  }
  const reg = (d.registrationNo || '').trim().replace(/[^a-zA-Z0-9]+/g, '');
  return `${code}_${part}${reg ? `_${reg}` : ''}.${ext}`;
}

export function getDesignPalette(designId: string, themePalette: ThemePaletteId): CoverPalette {
  if (themePalette === 'emerald') {
    return {
      primary: '#064E3B',
      secondary: '#047857',
      accentWarm: '#C5A059',
      pageBg: designId === 'botanical-crimson-seal' ? '#FAFDFB' : '#FFFFFF',
      pageBgGradEnd: '#ECFDF5',
      cardBg: designId === 'ornamental-bioscience' ? '#053B2C' : '#F0FDF4',
      cardBorder: '#6EE7B7',
      titleColor: '#064E3B',
      subtitleColor: '#047857',
      textMain: '#0F172A',
      textMuted: '#334155',
      onPrimary: '#FFFFFF',
      divider: '#047857',
      motif: '#047857',
      isDarkCard: designId === 'ornamental-bioscience',
    };
  }
  if (themePalette === 'navy') {
    return {
      primary: '#0F294A',
      secondary: '#1E40AF',
      accentWarm: '#C5A059',
      pageBg: designId === 'botanical-crimson-seal' ? '#F8FAFF' : '#FFFFFF',
      pageBgGradEnd: '#EFF6FF',
      cardBg: designId === 'ornamental-bioscience' ? '#0F294A' : '#F1F5FF',
      cardBorder: '#93C5FD',
      titleColor: '#0F294A',
      subtitleColor: '#1E40AF',
      textMain: '#0F172A',
      textMuted: '#334155',
      onPrimary: '#FFFFFF',
      divider: '#1E40AF',
      motif: '#1D4ED8',
      isDarkCard: designId === 'ornamental-bioscience',
    };
  }
  if (themePalette === 'burgundy') {
    return {
      primary: '#6B1426',
      secondary: '#9F1239',
      accentWarm: '#B48A3E',
      pageBg: designId === 'botanical-crimson-seal' ? '#FCFBF7' : '#FFFFFF',
      pageBgGradEnd: '#FFF1F2',
      cardBg: designId === 'ornamental-bioscience' ? '#581020' : '#FFF5F6',
      cardBorder: '#FDA4AF',
      titleColor: '#6B1426',
      subtitleColor: '#881337',
      textMain: '#1C1917',
      textMuted: '#44403C',
      onPrimary: '#FFFFFF',
      divider: '#7F1D1D',
      motif: '#9F1239',
      isDarkCard: designId === 'ornamental-bioscience',
    };
  }
  if (themePalette === 'bw') {
    return {
      primary: '#0F172A',
      secondary: '#334155',
      accentWarm: '#475569',
      pageBg: '#FFFFFF',
      pageBgGradEnd: '#F8FAFC',
      cardBg: designId === 'ornamental-bioscience' ? '#0F172A' : '#F8FAFC',
      cardBorder: '#94A3B8',
      titleColor: '#0F172A',
      subtitleColor: '#334155',
      textMain: '#0F172A',
      textMuted: '#334155',
      onPrimary: '#FFFFFF',
      divider: '#0F172A',
      motif: '#475569',
      isDarkCard: designId === 'ornamental-bioscience',
    };
  }

  // 'default' native per-design signature palettes
  switch (designId) {
    case 'bio-helix':
      return {
        primary: '#1E4E5F',
        secondary: '#316879',
        accentWarm: '#538D9B',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#EBF4F6',
        cardBg: '#F1F5F9',
        cardBorder: '#94A3B8',
        titleColor: '#1E4352',
        subtitleColor: '#1E293B',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0F172A',
        motif: '#316879',
        isDarkCard: false,
      };
    case 'tech-circuit':
      return {
        primary: '#1E293B',
        secondary: '#475569',
        accentWarm: '#64748B',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#E7EEF3',
        cardBg: '#F1F5F9',
        cardBorder: '#94A3B8',
        titleColor: '#1E293B',
        subtitleColor: '#1E293B',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0F172A',
        motif: '#64748B',
        isDarkCard: false,
      };
    case 'ornamental-bioscience':
      return {
        primary: '#0D2B3E',
        secondary: '#0E5A64',
        accentWarm: '#B69249',
        pageBg: '#F6FCFC',
        pageBgGradEnd: '#E7F3F5',
        cardBg: '#0D2B3E',
        cardBorder: '#B69249',
        titleColor: '#0F172A',
        subtitleColor: '#0F4C5C',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0E5A64',
        motif: '#2D6A73',
        isDarkCard: true,
      };
    case 'emerald-crest-banner':
      return {
        primary: '#063729',
        secondary: '#0B4F3B',
        accentWarm: '#C5A059',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#FFFFFF',
        cardBg: '#F3F8F6',
        cardBorder: '#A7C4B8',
        titleColor: '#063729',
        subtitleColor: '#0B4F3B',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0B4F3B',
        motif: '#0B4F3B',
        isDarkCard: false,
      };
    case 'genomic-double-strand':
      return {
        primary: '#0F3D4C',
        secondary: '#0E6973',
        accentWarm: '#34D399',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#FFFFFF',
        cardBg: '#FFFFFF',
        cardBorder: '#CBD5E1',
        titleColor: '#0F172A',
        subtitleColor: '#0E6973',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0E6973',
        motif: '#A7F3D0',
        isDarkCard: false,
      };
    case 'swiss-minimal-grid':
      return {
        primary: '#0F172A',
        secondary: '#334155',
        accentWarm: '#94A3B8',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#FFFFFF',
        cardBg: '#FFFFFF',
        cardBorder: '#0F172A',
        titleColor: '#0F172A',
        subtitleColor: '#334155',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0F172A',
        motif: '#94A3B8',
        isDarkCard: false,
      };
    case 'sapphire-modern-card':
      return {
        primary: '#1E3A8A',
        secondary: '#1E40AF',
        accentWarm: '#93C5FD',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#EAF1FF',
        cardBg: '#FFFFFF',
        cardBorder: '#93C5FD',
        titleColor: '#1E3A8A',
        subtitleColor: '#1E3A8A',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#1E3A8A',
        motif: '#1E40AF',
        isDarkCard: false,
      };
    case 'botanical-crimson-seal':
      return {
        primary: '#7F1D1D',
        secondary: '#991B1B',
        accentWarm: '#B48A3E',
        pageBg: '#FCFBF7',
        pageBgGradEnd: '#FCFBF7',
        cardBg: '#FFFFFF',
        cardBorder: '#B48A3E',
        titleColor: '#7F1D1D',
        subtitleColor: '#7F1D1D',
        textMain: '#1C1917',
        textMuted: '#44403C',
        onPrimary: '#FFFFFF',
        divider: '#7F1D1D',
        motif: '#7F1D1D',
        isDarkCard: false,
      };
    case 'molecular-hexagon-lab':
      return {
        primary: '#115E59',
        secondary: '#0F766E',
        accentWarm: '#5EEAD4',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#ECFEFF',
        cardBg: '#FFFFFF',
        cardBorder: '#5EEAD4',
        titleColor: '#115E59',
        subtitleColor: '#0F766E',
        textMain: '#0F172A',
        textMuted: '#334155',
        onPrimary: '#FFFFFF',
        divider: '#0F766E',
        motif: '#0F766E',
        isDarkCard: false,
      };
    default:
      return {
        primary: '#0F172A',
        secondary: '#1E293B',
        accentWarm: '#94A3B8',
        pageBg: '#FFFFFF',
        pageBgGradEnd: '#FFFFFF',
        cardBg: '#F1F5F9',
        cardBorder: '#94A3B8',
        titleColor: '#0F172A',
        subtitleColor: '#1E293B',
        textMain: '#0F172A',
        textMuted: '#1E293B',
        onPrimary: '#FFFFFF',
        divider: '#0F172A',
        motif: '#64748B',
        isDarkCard: false,
      };
  }
}

export function computeLayoutMetrics(data: CoverData): LayoutMetrics {
  const meta = getEffectiveMeta(data);
  const densityFont = data.density === 'compact' ? 0.91 : data.density === 'spacious' ? 1.06 : 1.0;
  const densitySpace = data.density === 'compact' ? 0.80 : data.density === 'spacious' ? 1.12 : 1.0;

  // Auto font-scaling pressure score for very long text or co-instructors
  let pressure = 0;
  if ((data.courseName || '').length > 42) pressure += 1;
  if ((data.courseName || '').length > 72) pressure += 1;
  const topicLen = data.coverType === 'Assignment' ? (data.assignmentName || '').length : (data.experimentName || '').length;
  if (topicLen > 48) pressure += 1;
  if (topicLen > 88) pressure += 1.2;
  if (meta.universityName.length > 46) pressure += 0.6;
  if (meta.department.length > 44) pressure += 0.6;
  if (data.hasCoTeacher && data.coTeacherName.trim()) pressure += 1.6;
  if ((data.teacherName || '').length > 34 || (data.coTeacherName || '').length > 34) pressure += 0.5;

  const autoScale = Math.max(0.77, Math.min(1.0, 1 - pressure * 0.042));
  const rawFont = densityFont * autoScale;
  const fontScale = data.hasCoTeacher && data.coTeacherName.trim() ? Math.min(rawFont, 0.94) : rawFont;
  const spaceScale = Math.max(0.68, densitySpace * autoScale * (data.hasCoTeacher && data.coTeacherName.trim() ? 0.86 : 1));

  const shiftPx = data.bindingShift ? 40 : 0;
  const rightTrim = data.bindingShift ? 12 : 0;

  return {
    fontScale,
    spaceScale,
    padTop: Math.round(46 * Math.min(spaceScale, 1.08)),
    padBottom: Math.round(50 * Math.min(spaceScale, 1.06)),
    padLeft: 56 + shiftPx,
    padRight: 56 - rightTrim,
    frameInsetLeft: 22 + (data.bindingShift ? 34 : 0),
    uniFs: Math.round(24.5 * fontScale * 10) / 10,
    deptFs: Math.round(19.2 * fontScale * 10) / 10,
    courseFs: Math.round(16.8 * fontScale * 10) / 10,
    titleFs: Math.round(40 * Math.min(fontScale, 1.04) * 10) / 10,
    bodyFs: Math.round(15.6 * fontScale * 10) / 10,
    detailsFs: Math.round(15.6 * fontScale * 10) / 10,
    crestSize: Math.round(94 * Math.max(0.84, Math.min(1.04, fontScale))),
  };
}

export const SUST_CREST_URL = '/assets/aistudio/WhatsApp_Image_2026-11-25_at_9.20.44_PM_177eac38.jpeg';

let sustCrestDataUrl = '';
let sustCrestCompactJpeg = '';
let crestLoadPromise: Promise<void> | null = null;

export function getSustCrestDataUrl(): string {
  return sustCrestDataUrl;
}

export function getSustCrestCompactJpeg(): string {
  return sustCrestCompactJpeg || sustCrestDataUrl;
}

function downscaleImageToDataUrl(
  src: string,
  maxDim: number,
  mime: 'image/jpeg' | 'image/png',
  quality = 0.86
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || maxDim;
        const h = img.naturalHeight || maxDim;
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        if (mime === 'image/jpeg') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, cw, ch);
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve(canvas.toDataURL(mime, quality));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve('');
    img.src = src;
  });
}

export function ensureCrestLoaded(): Promise<void> {
  if (sustCrestDataUrl && sustCrestCompactJpeg) return Promise.resolve();
  if (crestLoadPromise) return crestLoadPromise;
  crestLoadPromise = fetch(SUST_CREST_URL)
    .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('Crest fetch failed'))))
    .then(
      (blob) =>
        new Promise<void>((resolve) => {
          const reader = new FileReader();
          reader.onload = async () => {
            if (typeof reader.result === 'string') {
              sustCrestDataUrl = reader.result;
              sustCrestCompactJpeg = await downscaleImageToDataUrl(reader.result, 240, 'image/jpeg', 0.85);
            }
            resolve();
          };
          reader.onerror = () => resolve();
          reader.readAsDataURL(blob);
        })
    )
    .catch(() => {});
  return crestLoadPromise;
}

export async function processCustomLogoFile(file: File): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid file')));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
  // Resize max 260px PNG so it looks sharp in HTML & stays light (< 35KB) in localStorage + PDF
  const resized = await downscaleImageToDataUrl(rawDataUrl, 260, 'image/png', 0.9);
  return resized || rawDataUrl;
}
