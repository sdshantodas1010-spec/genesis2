import { toPng } from 'html-to-image';
import { GEB_STUDENTS as STUDENTS } from '../shared/students';
import {
  COURSES,
  ComboOption,
  CoverData,
  CoverType,
  CustomLogoMode,
  DEFAULT_DATA,
  DEPARTMENTS,
  DESIGNATIONS,
  DESIGNS,
  DensityId,
  EXPERIMENT_NOS,
  FIXED_META,
  FONT_PAIR_OPTIONS,
  FontPairId,
  GROUPS,
  PALETTE_OPTIONS,
  SEMESTERS,
  STORAGE_KEY,
  SUST_CREST_URL,
  TEACHERS,
  ThemePaletteId,
  buildFilename,
  computeLayoutMetrics,
  ensureCrestLoaded,
  esc,
  fmtDate,
  formatDepartment,
  getDesignPalette,
  getEffectiveMeta,
  getSustCrestDataUrl,
  processCustomLogoFile,
} from './covermaker-shared';
import { generateVectorPdf } from './covermaker-vector';

interface GuardIssue {
  kind: 'err' | 'warn';
  message: string;
  focusId?: string;
}

function renderCoverSheet(
  data: CoverData,
  overrideDesignId?: string,
  withBindingLine = false,
  withPreviewSafeBox = false
): string {
  const designId = overrideDesignId || data.designId;
  const pal = getDesignPalette(designId, data.themePalette);
  const m = computeLayoutMetrics(data);
  const meta = getEffectiveMeta(data);

  const serifStack = "'Source Serif 4', 'Times New Roman', 'Noto Sans Bengali', Georgia, serif";
  const oxfordStack = "'EB Garamond', 'Source Serif 4', 'Times New Roman', Georgia, serif";
  const sansStack = "'Plus Jakarta Sans', 'Noto Sans Bengali', system-ui, sans-serif";
  const editorialStack = "'Bricolage Grotesque', 'Plus Jakarta Sans', system-ui, sans-serif";
  const techStack = "'JetBrains Mono', 'Plus Jakarta Sans', monospace";

  let bodyFont = serifStack;
  let headFont =
    designId === 'classic-clean' || designId === 'ornamental-bioscience' || designId === 'botanical-crimson-seal'
      ? serifStack
      : sansStack;
  if (data.fontPair === 'sans') {
    bodyFont = sansStack;
    headFont = sansStack;
  } else if (data.fontPair === 'editorial') {
    bodyFont = serifStack;
    headFont = editorialStack;
  } else if (data.fontPair === 'oxford') {
    bodyFont = oxfordStack;
    headFont = oxfordStack;
  } else if (data.fontPair === 'tech') {
    bodyFont = sansStack;
    headFont = techStack;
  }

  const dept = formatDepartment(meta.department, data.customBatchMode);
  const teacherDept = formatDepartment(data.teacherDepartment || meta.department, data.customBatchMode);
  const coTeacherDept = formatDepartment(data.coTeacherDepartment || data.teacherDepartment || meta.department, data.customBatchMode);
  const titleUpper = esc(data.coverType.toUpperCase());
  const semSuffix = meta.semester ? ` (${esc(meta.semester)})` : '';

  const renderCrestCluster = (size = 94, variant: 'classic' | 'ornamental' | 'circle' = 'classic'): string => {
    const sustSrc = getSustCrestDataUrl() || SUST_CREST_URL;
    const customSrc = data.customLogoDataUrl;

    const wrapImg = (src: string, alt: string, s: number, isCustom: boolean) => {
      const h = Math.round(s * 1.1);
      const frameStyle =
        variant === 'ornamental'
          ? `width:${s}px;height:${h}px;border-radius:10px;overflow:hidden;background:#FFFFFF;border:1.5px solid ${pal.accentWarm};padding:3px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`
          : variant === 'circle'
            ? `width:${s}px;height:${h}px;border-radius:999px;overflow:hidden;background:#FFFFFF;border:1.5px solid ${pal.cardBorder};padding:5px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`
            : `width:${s}px;height:${h}px;border-radius:8px;overflow:hidden;background:#FFFFFF;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0`;
      const clip = isCustom ? '' : 'clip-path:inset(3% 3% 0.5% 3% round 6px);';
      return `<div style="${frameStyle}"><img src="${esc(src)}" alt="${esc(alt)}" style="width:100%;height:100%;object-fit:contain;${clip}display:block"></div>`;
    };

    if (customSrc && data.customLogoMode === 'replace') {
      return wrapImg(customSrc, 'Institution or Lab Logo', size, true);
    }
    if (customSrc && data.customLogoMode === 'beside') {
      const s = Math.round(size * 0.9);
      return `<div style="display:inline-flex;align-items:center;justify-content:center;gap:14px">
        ${wrapImg(sustSrc, 'SUST Crest', s, false)}
        <div style="width:1.5px;height:${Math.round(s * 0.85)}px;background:${pal.cardBorder};opacity:0.8"></div>
        ${wrapImg(customSrc, 'Custom Lab or Club Logo', s, true)}
      </div>`;
    }
    return wrapImg(sustSrc, 'Shahjalal University of Science and Technology Crest', size, false);
  };

  const showBindOverlay = withBindingLine && (data.showGuides || data.bindingShift);
  const guideOverlay = showBindOverlay
    ? `<div class="cm-guides-overlay" aria-hidden="true">
        <div class="cm-guides-bind"><span class="cm-guides-bind-lbl">${data.bindingShift ? '13mm Binding Shift Active' : '13mm Binding Zone'}</span></div>
        ${withPreviewSafeBox && data.showGuides ? `<div class="cm-guides-safe${data.bindingShift ? ' shifted' : ''}"></div>` : ''}
      </div>`
    : '';

  const bottomDetails = (textCol = pal.textMain, dateCol = pal.textMuted): string => {
    const lh = data.density === 'compact' ? 1.44 : 1.54;
    if (data.coverType === 'Assignment') {
      return `<div style="font-family:${bodyFont};font-size:${m.detailsFs}px;line-height:${lh};color:${textCol}">
        <div><span style="font-weight:600">Assignment Name : </span><span style="font-weight:500">${esc(data.assignmentName)}</span></div>
        <div style="margin-top:3px"><span style="font-weight:600">Date of Assignment : </span><span style="color:${dateCol}">${esc(fmtDate(data.assignmentDate))}</span></div>
        <div style="margin-top:3px"><span style="font-weight:600">Date of Assignment Submission : </span><span style="color:${dateCol}">${esc(fmtDate(data.assignmentSubmissionDate))}</span></div>
      </div>`;
    }
    return `<div style="font-family:${bodyFont};font-size:${m.detailsFs}px;line-height:${lh};color:${textCol}">
      <div><span style="font-weight:600">Experiment No. : </span><span style="font-weight:500">${esc(data.experimentNo)}</span></div>
      <div style="margin-top:3px"><span style="font-weight:600">Experiment Name : </span><span style="font-weight:500">${esc(data.experimentName)}</span></div>
      <div style="margin-top:3px"><span style="font-weight:600">Date of the Experiment : </span><span style="color:${dateCol}">${esc(fmtDate(data.experimentDate))}</span></div>
      <div style="margin-top:3px"><span style="font-weight:600">Date of Report Submission : </span><span style="color:${dateCol}">${esc(fmtDate(data.reportSubmissionDate))}</span></div>
    </div>`;
  };

  const coInstructorMarkup = (): string => {
    if (!data.hasCoTeacher || !data.coTeacherName.trim()) return '';
    const sameDept = coTeacherDept.toLowerCase() === teacherDept.toLowerCase();
    return `<div style="margin-top:${Math.round(11 * m.spaceScale)}px;padding-top:${Math.round(9 * m.spaceScale)}px;border-top:1px solid ${pal.cardBorder};font-size:${Math.round(m.bodyFs * 0.94 * 10) / 10}px;line-height:1.42">
      <div style="font-weight:600">${esc(data.coTeacherName)}</div>
      ${data.coTeacherDesignation.trim() ? `<div style="color:${pal.textMuted}">${esc(data.coTeacherDesignation)}</div>` : ''}
      ${!sameDept && coTeacherDept ? `<div style="color:${pal.textMuted}">${esc(coTeacherDept)}</div>` : ''}
    </div>`;
  };

  const submittedGrid = (dividerCol = pal.divider): string => {
    const lh = data.density === 'compact' ? 1.42 : 1.5;
    const minH = data.hasCoTeacher && data.coTeacherName.trim() ? 236 : 210;
    return `<div style="display:grid;grid-template-columns:1fr 1.5px 1fr;gap:${Math.round(24 * m.spaceScale)}px;align-items:stretch;font-family:${bodyFont};color:${pal.textMain}">
      <div style="font-size:${m.bodyFs}px;line-height:${lh};padding-right:4px">
        <div style="font-weight:700;font-size:${Math.round(m.bodyFs * 1.09 * 10) / 10}px;margin-bottom:${Math.round(8 * m.spaceScale)}px">Submitted to :</div>
        <div style="font-weight:600;margin-bottom:${Math.round(9 * m.spaceScale)}px">${esc(data.teacherName)}</div>
        <div>${esc(data.teacherDesignation)}</div>
        ${teacherDept ? `<div>${esc(teacherDept)}</div>` : ''}
        ${meta.universityName ? `<div>${esc(meta.universityName)}</div>` : ''}
        ${coInstructorMarkup()}
      </div>
      <div style="background-color:${dividerCol};width:1.5px;min-height:${minH}px"></div>
      <div style="font-size:${m.bodyFs}px;line-height:${lh};padding-left:4px">
        <div style="font-weight:700;font-size:${Math.round(m.bodyFs * 1.09 * 10) / 10}px;margin-bottom:${Math.round(8 * m.spaceScale)}px">Submitted by :</div>
        <div style="margin-bottom:${Math.round(9 * m.spaceScale)}px"><span>Name : </span><span style="font-weight:600">${esc(data.studentName)}</span></div>
        <div>Reg. No. : ${esc(data.registrationNo)}</div>
        <div>Group : ${esc(data.group)}</div>
        ${meta.semester ? `<div>Semester : ${esc(meta.semester)}</div>` : ''}
        ${meta.studentSession || meta.session ? `<div>Session : ${esc(meta.studentSession || meta.session)}</div>` : ''}
        ${meta.department ? `<div>Department : ${esc(meta.department)}</div>` : ''}
      </div>
    </div>`;
  };

  const titleGap = Math.round(30 * m.spaceScale);
  const courseMarginTop = Math.round(24 * m.spaceScale);
  const gridGapBottom = Math.round(28 * m.spaceScale);

  if (designId === 'ornamental-bioscience') {
    const codeLabelCol = pal.isDarkCard ? '#E6C67A' : pal.secondary;
    const codeValCol = pal.isDarkCard ? '#F3E3B3' : pal.textMain;
    return `<div style="width:794px;height:1123px;background:linear-gradient(155deg,${pal.pageBg} 0%,${pal.pageBgGradEnd} 55%,${pal.pageBg} 100%);color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <svg width="794" height="1123" viewBox="0 0 794 1123" fill="none" style="position:absolute;inset:0;pointer-events:none;opacity:0.14">
        <circle cx="85" cy="95" r="56" stroke="${pal.motif}" stroke-width="2.5"/><circle cx="85" cy="95" r="24" fill="${pal.motif}"/>
        <circle cx="195" cy="48" r="26" stroke="${pal.motif}" stroke-width="2"/><circle cx="195" cy="48" r="10" fill="${pal.motif}"/>
        <circle cx="675" cy="110" r="18" fill="${pal.motif}"/>
        <path d="M675 92 L660 40 M690 100 L745 65 M692 118 L752 135 M665 126 L625 180 M678 128 L705 240" stroke="${pal.motif}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M740 310 C705 340 775 375 740 410 C705 445 775 480 740 515" stroke="${pal.motif}" stroke-width="3.5" fill="none"/>
        <circle cx="52" cy="835" r="54" stroke="${pal.motif}" stroke-width="2.5"/><circle cx="52" cy="835" r="20" fill="${pal.motif}"/>
      </svg>
      <div style="position:relative;z-index:1;text-align:center;display:flex;flex-direction:column;align-items:center">
        ${renderCrestCluster(m.crestSize, 'ornamental')}
        <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:10px;line-height:1.2">${esc(meta.universityName)}</div>
        <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:700;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
      </div>
      <div style="position:relative;z-index:1;margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:560px;background:${pal.cardBg};border:2.5px solid ${pal.accentWarm};border-radius:14px;padding:15px 28px;box-shadow:0 8px 20px rgba(13,43,62,0.16);font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;color:#FFFFFF;box-sizing:border-box">
        <div><span style="font-weight:700">Session : </span><span>${esc(meta.session)}${semSuffix}</span></div>
        <div><span style="font-weight:700;color:${codeLabelCol}">Course Code : </span><span style="color:${codeValCol}">${esc(data.courseCode)}</span></div>
        <div><span style="font-weight:700">Course Name : </span><span>${esc(data.courseName)}</span></div>
      </div>
      <div style="position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:16px;margin:${titleGap}px 0 ${Math.round(titleGap * 0.85)}px 0">
        <svg width="72" height="26" viewBox="0 0 72 26" fill="none"><line x1="2" y1="13" x2="54" y2="13" stroke="${pal.primary}" stroke-width="2.5"/><path d="M58 4 C50 9 50 17 58 22" stroke="${pal.primary}" stroke-width="2.5" fill="none"/><path d="M65 2 C55 8 55 18 65 24" stroke="${pal.accentWarm}" stroke-width="2" fill="none"/></svg>
        <h1 style="font-family:${headFont};font-size:${m.titleFs}px;font-weight:700;letter-spacing:0.03em;color:${pal.titleColor};margin:0;line-height:1.1">${titleUpper}</h1>
        <svg width="72" height="26" viewBox="0 0 72 26" fill="none"><line x1="18" y1="13" x2="70" y2="13" stroke="${pal.primary}" stroke-width="2.5"/><path d="M14 4 C22 9 22 17 14 22" stroke="${pal.primary}" stroke-width="2.5" fill="none"/><path d="M7 2 C17 8 17 18 7 24" stroke="${pal.accentWarm}" stroke-width="2" fill="none"/></svg>
      </div>
      <div style="position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:22px;font-family:${bodyFont};color:${pal.textMain}">
        <div style="border:2px solid ${pal.secondary};outline:2px solid ${pal.accentWarm};outline-offset:3px;background:rgba(255,255,255,0.88);padding:18px 20px;font-size:${m.bodyFs}px;line-height:1.48">
          <div style="font-weight:700;font-size:${Math.round(m.bodyFs * 1.09 * 10) / 10}px;margin-bottom:6px">Submitted to :</div>
          <div style="font-weight:700">${esc(data.teacherName)}</div>
          <div>${esc(data.teacherDesignation)}</div>
          ${teacherDept ? `<div>${esc(teacherDept)}</div>` : ''}
          ${meta.universityName ? `<div>${esc(meta.universityName)}</div>` : ''}
          ${coInstructorMarkup()}
        </div>
        <div style="border:2px solid ${pal.secondary};outline:2px solid ${pal.accentWarm};outline-offset:3px;background:rgba(255,255,255,0.88);padding:18px 20px;font-size:${m.bodyFs}px;line-height:1.48">
          <div style="font-weight:700;font-size:${Math.round(m.bodyFs * 1.09 * 10) / 10}px;margin-bottom:6px">Submitted by :</div>
          <div><span style="font-weight:600">Name : </span><span>${esc(data.studentName)}</span></div>
          <div><span style="font-weight:600">Reg. No. : </span><span>${esc(data.registrationNo)}</span></div>
          <div><span style="font-weight:600">Group : </span><span>${esc(data.group)}</span></div>
          ${meta.semester ? `<div><span style="font-weight:600">Semester : </span><span>${esc(meta.semester)}</span></div>` : ''}
          ${meta.studentSession || meta.session ? `<div><span style="font-weight:600">Session : </span><span>${esc(meta.studentSession || meta.session)}</span></div>` : ''}
          ${meta.department ? `<div><span style="font-weight:600">Department : </span><span>${esc(meta.department)}</span></div>` : ''}
        </div>
      </div>
      <div style="position:relative;z-index:1;margin-top:auto;border:2.5px solid ${pal.accentWarm};border-radius:14px;background:linear-gradient(135deg,${pal.primary} 0%,${pal.secondary} 100%);padding:20px 26px;box-shadow:0 8px 20px rgba(13,43,62,0.18)">
        ${bottomDetails('#FFFFFF', '#E2E8F0')}
      </div>
    </div>`;
  }

  if (designId === 'bio-helix') {
    return `<div style="width:794px;height:1123px;background:linear-gradient(145deg,${pal.pageBg} 0%,${pal.pageBgGradEnd} 100%);color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <svg width="794" height="1123" viewBox="0 0 794 1123" fill="none" style="position:absolute;inset:0;pointer-events:none">
        <g opacity="0.2" transform="translate(722,-18) rotate(14) scale(0.74)">
          <path d="M0 0 C40 35 -40 75 0 110 C40 145 -40 185 0 220" stroke="${pal.motif}" stroke-width="7" stroke-linecap="round"/>
          <path d="M44 0 C4 35 84 75 44 110 C4 145 84 185 44 220" stroke="${pal.secondary}" stroke-width="7" stroke-linecap="round"/>
          <line x1="12" y1="22" x2="34" y2="22" stroke="${pal.motif}" stroke-width="3.5"/><line x1="8" y1="55" x2="36" y2="55" stroke="${pal.motif}" stroke-width="3.5"/>
          <line x1="10" y1="92" x2="34" y2="92" stroke="${pal.motif}" stroke-width="3.5"/><line x1="12" y1="130" x2="34" y2="130" stroke="${pal.motif}" stroke-width="3.5"/>
        </g>
        <g opacity="0.16" stroke="${pal.motif}" stroke-width="2.5">
          <polygon points="36,630 56,618 76,630 76,654 56,666 36,654"/>
          <polygon points="76,654 96,642 116,654 116,678 96,690 76,678"/>
          <polygon points="710,500 730,488 750,500 750,524 730,536 710,524"/>
          <polygon points="750,524 770,512 790,524 790,548 770,560 750,548"/>
        </g>
      </svg>
      <div style="position:relative;z-index:1;text-align:center;display:flex;flex-direction:column;align-items:center">
        ${renderCrestCluster(m.crestSize, 'classic')}
        <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:12px;line-height:1.2">${esc(meta.universityName)}</div>
        <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:400;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
      </div>
      <div style="position:relative;z-index:1;margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:600px;background-color:${pal.cardBg};border:1.5px solid ${pal.cardBorder};border-radius:16px;padding:14px 26px;box-shadow:0 6px 14px rgba(15,23,42,0.08);font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;color:${pal.textMain};box-sizing:border-box">
        <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
        <div><strong>Course Code : </strong><span>${esc(data.courseCode)}</span></div>
        <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
      </div>
      <div style="position:relative;z-index:1;text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
        <div style="display:inline-flex;align-items:center;gap:12px;border-bottom:4px solid ${pal.primary};padding-bottom:6px">
          <svg width="34" height="42" viewBox="0 0 38 44" fill="none">
            <path d="M6 4 C26 14 26 30 6 40" stroke="${pal.primary}" stroke-width="4" stroke-linecap="round"/>
            <path d="M32 4 C12 14 12 30 32 40" stroke="${pal.secondary}" stroke-width="4" stroke-linecap="round"/>
            <line x1="10" y1="10" x2="28" y2="10" stroke="${pal.primary}" stroke-width="2.2"/>
            <line x1="13" y1="22" x2="25" y2="22" stroke="${pal.primary}" stroke-width="2.2"/>
            <line x1="10" y1="34" x2="28" y2="34" stroke="${pal.primary}" stroke-width="2.2"/>
          </svg>
          <h1 style="font-family:${headFont};font-size:${m.titleFs}px;font-weight:700;letter-spacing:0.03em;color:${pal.titleColor};margin:0;line-height:1">${titleUpper}</h1>
        </div>
      </div>
      <div style="position:relative;z-index:1;margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
      <div style="position:relative;z-index:1;margin-top:auto">${bottomDetails()}</div>
    </div>`;
  }

  if (designId === 'tech-circuit') {
    return `<div style="width:794px;height:1123px;background:linear-gradient(145deg,${pal.pageBg} 0%,${pal.pageBgGradEnd} 100%);color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <svg width="794" height="1123" viewBox="0 0 794 1123" fill="none" style="position:absolute;inset:0;pointer-events:none">
        <g stroke="${pal.motif}" stroke-width="2" opacity="0.5">
          <path d="M24 0 V95 L56 127 V220"/><circle cx="56" cy="224" r="4" fill="#FFFFFF" stroke="${pal.motif}" stroke-width="2"/>
          <path d="M48 0 V70 L78 100 V185"/><circle cx="78" cy="189" r="4" fill="#FFFFFF" stroke="${pal.motif}" stroke-width="2"/>
          <path d="M0 150 H30 L60 180 H110"/><circle cx="114" cy="180" r="4" fill="#FFFFFF" stroke="${pal.motif}" stroke-width="2"/>
          <path d="M770 0 V105 L736 139 V225"/><circle cx="736" cy="229" r="4" fill="#FFFFFF" stroke="${pal.motif}" stroke-width="2"/>
          <path d="M794 140 H755 L720 175 H670"/><circle cx="666" cy="175" r="4" fill="#FFFFFF" stroke="${pal.motif}" stroke-width="2"/>
        </g>
      </svg>
      <div style="position:relative;z-index:1;text-align:center;display:flex;flex-direction:column;align-items:center">
        ${renderCrestCluster(m.crestSize, 'classic')}
        <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:12px;line-height:1.2">${esc(meta.universityName)}</div>
        <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:400;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
      </div>
      <div style="position:relative;z-index:1;margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:600px;background-color:${pal.cardBg};border:1.5px solid ${pal.cardBorder};border-radius:16px;padding:14px 26px;box-shadow:0 6px 16px rgba(15,23,42,0.08);font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;color:${pal.textMain};box-sizing:border-box">
        <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
        <div><strong>Course Code : </strong><span>${esc(data.courseCode)}</span></div>
        <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
      </div>
      <div style="position:relative;z-index:1;text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
        <h1 style="font-family:${headFont};font-size:${m.titleFs}px;font-weight:700;letter-spacing:0.04em;color:${pal.titleColor};margin:0;line-height:1.1">${titleUpper}</h1>
      </div>
      <div style="position:relative;z-index:1;margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
      <div style="position:relative;z-index:1;margin-top:auto">${bottomDetails()}</div>
    </div>`;
  }

  if (designId === 'emerald-crest-banner') {
    const hdrPadY = Math.round(32 * Math.min(1.06, m.spaceScale + 0.04));
    return `<div style="width:794px;height:1123px;background-color:${pal.pageBg};color:${pal.textMain};position:relative;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <div style="background:linear-gradient(135deg,${pal.primary} 0%,${pal.secondary} 100%);border-bottom:4px solid ${pal.accentWarm};padding:${hdrPadY}px ${m.padRight}px ${Math.round(hdrPadY * 0.85)}px ${m.padLeft}px;display:flex;align-items:center;gap:22px;color:#FFFFFF">
        <div style="background-color:#FFFFFF;border-radius:14px;padding:7px;box-shadow:0 8px 20px rgba(0,0,0,0.25);flex-shrink:0">${renderCrestCluster(Math.round(m.crestSize * 0.85), 'ornamental')}</div>
        <div>
          <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;line-height:1.2">${esc(meta.universityName)}</div>
          <div style="font-family:${bodyFont};font-size:${Math.round(m.deptFs * 0.94 * 10) / 10}px;color:rgba(255,255,255,0.88);margin-top:6px;font-weight:600">${esc(dept)}</div>
        </div>
      </div>
      <div style="flex:1;padding:${Math.round(32 * m.spaceScale)}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;display:flex;flex-direction:column">
        <div style="background-color:${pal.cardBg};border:1.5px solid ${pal.cardBorder};border-top:3.5px solid ${pal.primary};border-radius:12px;padding:16px 24px;font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.5">
          <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
          <div><strong>Course Code : </strong><span style="color:${pal.secondary};font-weight:700">${esc(data.courseCode)}</span></div>
          <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
        </div>
        <div style="text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
          <div style="display:inline-block;border-top:2.5px solid ${pal.primary};border-bottom:2.5px solid ${pal.primary};padding:8px 34px;font-family:${headFont};font-size:${Math.round(m.titleFs * 0.9)}px;font-weight:700;letter-spacing:0.08em;color:${pal.titleColor}">${titleUpper}</div>
        </div>
        <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
        <div style="margin-top:auto;border:1px solid #CBD5E1;border-top:3px solid ${pal.accentWarm};background-color:#F8FAFC;border-radius:10px;padding:16px 22px">${bottomDetails(pal.textMain, pal.textMuted)}</div>
      </div>
    </div>`;
  }

  if (designId === 'genomic-double-strand') {
    const innerPadLeft = 44 + (data.bindingShift ? 34 : 0);
    return `<div style="width:794px;height:1123px;background-color:${pal.pageBg};color:${pal.textMain};position:relative;overflow:hidden;box-sizing:border-box;display:flex">
      ${guideOverlay}
      <div style="width:54px;background:linear-gradient(180deg,${pal.primary} 0%,${pal.secondary} 100%);display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:32px 0;flex-shrink:0">
        <svg width="28" height="440" viewBox="0 0 28 440" fill="none" style="opacity:0.45">
          <path d="M4 10 C24 45 24 85 4 120 C24 155 24 195 4 230 C24 265 24 305 4 340 C24 375 24 415 4 435" stroke="#FFFFFF" stroke-width="2.5"/>
          <path d="M24 10 C4 45 4 85 24 120 C4 155 4 195 24 230 C4 265 4 305 24 340 C4 375 4 415 24 435" stroke="${pal.accentWarm}" stroke-width="2.5"/>
          <line x1="7" y1="30" x2="21" y2="30" stroke="#FFFFFF" stroke-width="1.5"/><line x1="7" y1="140" x2="21" y2="140" stroke="#FFFFFF" stroke-width="1.5"/>
          <line x1="7" y1="250" x2="21" y2="250" stroke="#FFFFFF" stroke-width="1.5"/><line x1="7" y1="360" x2="21" y2="360" stroke="#FFFFFF" stroke-width="1.5"/>
        </svg>
        <div style="width:10px;height:10px;border-radius:999px;background-color:${pal.accentWarm}"></div>
      </div>
      <div style="flex:1;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${innerPadLeft}px;display:flex;flex-direction:column">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:2px solid ${pal.primary};padding-bottom:18px">
          <div>
            <div style="font-family:${bodyFont};font-size:${Math.round(m.uniFs * 0.94 * 10) / 10}px;font-weight:700;color:${pal.textMain};line-height:1.2">${esc(meta.universityName)}</div>
            <div style="font-family:${bodyFont};font-size:${Math.round(m.deptFs * 0.92 * 10) / 10}px;color:${pal.subtitleColor};font-weight:600;margin-top:6px">${esc(dept)}</div>
          </div>
          <div style="flex-shrink:0">${renderCrestCluster(Math.round(m.crestSize * 0.88), 'classic')}</div>
        </div>
        <div style="margin:${Math.round(26 * m.spaceScale)}px 0 ${Math.round(20 * m.spaceScale)}px 0">
          <div style="font-family:${headFont};font-size:13px;font-weight:700;letter-spacing:0.16em;color:${pal.secondary};text-transform:uppercase;margin-bottom:6px">${esc(meta.session)}${meta.semester ? ` · ${esc(meta.semester)}` : ''}</div>
          <h1 style="font-family:${headFont};font-size:${m.titleFs}px;font-weight:700;color:${pal.textMain};margin:0;line-height:1.08">${titleUpper}</h1>
        </div>
        <div style="border-top:1px solid ${pal.cardBorder};border-bottom:1px solid ${pal.cardBorder};padding:14px 0;margin-bottom:${Math.round(30 * m.spaceScale)}px;font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.52">
          <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
          <div><strong>Course Code : </strong><span style="color:${pal.secondary};font-weight:700">${esc(data.courseCode)}</span></div>
        </div>
        <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
        <div style="margin-top:auto;border-top:2px solid ${pal.primary};padding-top:16px">${bottomDetails(pal.textMain, pal.textMuted)}</div>
      </div>
    </div>`;
  }

  if (designId === 'swiss-minimal-grid') {
    return `<div style="width:794px;height:1123px;background-color:${pal.pageBg};color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <div style="position:absolute;top:22px;right:22px;bottom:22px;left:${m.frameInsetLeft}px;border:2px solid ${pal.primary};pointer-events:none"></div>
      <div style="position:absolute;top:28px;right:28px;bottom:28px;left:${m.frameInsetLeft + 6}px;border:1px solid ${pal.accentWarm};pointer-events:none"></div>
      <div style="position:relative;z-index:1;display:flex;flex-direction:column;flex:1">
        <div style="text-align:center;display:flex;flex-direction:column;align-items:center">
          ${renderCrestCluster(Math.round(m.crestSize * 0.96), 'classic')}
          <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;margin-top:12px;letter-spacing:0.01em">${esc(meta.universityName)}</div>
          <div style="font-family:${bodyFont};font-size:${m.deptFs}px;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
        </div>
        <div style="margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:580px;border:1.5px solid ${pal.primary};font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48">
          <div style="padding:9px 18px;border-bottom:1px solid #CBD5E1"><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
          <div style="padding:9px 18px;border-bottom:1px solid #CBD5E1"><strong>Course Code : </strong><span>${esc(data.courseCode)}</span></div>
          <div style="padding:9px 18px"><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
        </div>
        <div style="text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
          <h1 style="font-family:${headFont};font-size:${Math.round(m.titleFs * 0.92)}px;font-weight:700;letter-spacing:0.12em;color:${pal.titleColor};margin:0;padding:10px 0;border-top:2px solid ${pal.primary};border-bottom:2px solid ${pal.primary}">${titleUpper}</h1>
        </div>
        <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
        <div style="margin-top:auto;border-top:1.5px solid ${pal.primary};padding-top:16px">${bottomDetails()}</div>
      </div>
    </div>`;
  }

  if (designId === 'sapphire-modern-card') {
    return `<div style="width:794px;height:1123px;background:linear-gradient(160deg,${pal.pageBg} 0%,${pal.pageBgGradEnd} 100%);color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <svg width="794" height="1123" viewBox="0 0 794 1123" fill="none" style="position:absolute;inset:0;pointer-events:none;opacity:0.14">
        <g stroke="${pal.motif}" stroke-width="2.5">
          <polygon points="30,40 60,22 90,40 90,74 60,92 30,74"/>
          <polygon points="90,40 120,22 150,40 150,74 120,92 90,74"/>
          <polygon points="60,92 90,74 120,92 120,126 90,144 60,126"/>
          <polygon points="660,970 690,952 720,970 720,1004 690,1022 660,1004"/>
          <polygon points="720,970 750,952 780,970 780,1004 750,1022 720,1004"/>
          <polygon points="690,1022 720,1004 750,1022 750,1056 720,1074 690,1056"/>
        </g>
      </svg>
      <div style="position:relative;z-index:1;display:flex;flex-direction:column;flex:1">
        <div style="text-align:center;display:flex;flex-direction:column;align-items:center">
          ${renderCrestCluster(m.crestSize, 'classic')}
          <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:12px;line-height:1.2">${esc(meta.universityName)}</div>
          <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:600;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
        </div>
        <div style="margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:600px;background-color:${pal.cardBg};border:1.5px solid ${pal.cardBorder};border-radius:14px;padding:15px 26px;box-shadow:0 8px 20px rgba(30,58,138,0.08);font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;box-sizing:border-box">
          <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
          <div><strong style="color:${pal.primary}">Course Code : </strong><span style="font-weight:600">${esc(data.courseCode)}</span></div>
          <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
        </div>
        <div style="text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
          <div style="display:inline-block;background-color:${pal.primary};color:#FFFFFF;padding:10px 34px;border-radius:8px;font-family:${headFont};font-size:${Math.round(m.titleFs * 0.76)}px;font-weight:700;letter-spacing:0.08em;box-shadow:0 6px 16px rgba(15,23,42,0.18)">${titleUpper}</div>
        </div>
        <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
        <div style="margin-top:auto;background-color:#FFFFFF;border:1.5px solid ${pal.cardBorder};border-radius:12px;padding:16px 22px">${bottomDetails()}</div>
      </div>
    </div>`;
  }

  if (designId === 'botanical-crimson-seal') {
    const fl = m.frameInsetLeft - 2;
    return `<div style="width:794px;height:1123px;background-color:${pal.pageBg};color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <div style="position:absolute;top:24px;right:24px;bottom:24px;left:${fl + 4}px;border:1px solid #D6D3D1;pointer-events:none"></div>
      <div style="position:absolute;top:20px;left:${fl}px;width:44px;height:44px;border-top:3.5px solid ${pal.primary};border-left:3.5px solid ${pal.primary};pointer-events:none"></div>
      <div style="position:absolute;top:20px;right:20px;width:44px;height:44px;border-top:3.5px solid ${pal.primary};border-right:3.5px solid ${pal.primary};pointer-events:none"></div>
      <div style="position:absolute;bottom:20px;left:${fl}px;width:44px;height:44px;border-bottom:3.5px solid ${pal.primary};border-left:3.5px solid ${pal.primary};pointer-events:none"></div>
      <div style="position:absolute;bottom:20px;right:20px;width:44px;height:44px;border-bottom:3.5px solid ${pal.primary};border-right:3.5px solid ${pal.primary};pointer-events:none"></div>
      <div style="position:relative;z-index:1;display:flex;flex-direction:column;flex:1">
        <div style="text-align:center;display:flex;flex-direction:column;align-items:center">
          ${renderCrestCluster(m.crestSize, 'ornamental')}
          <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:12px;line-height:1.2">${esc(meta.universityName)}</div>
          <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:600;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
        </div>
        <div style="margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:600px;background-color:${pal.cardBg};border:1.5px solid ${pal.accentWarm};border-radius:10px;padding:15px 26px;font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;box-sizing:border-box">
          <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
          <div><strong style="color:${pal.primary}">Course Code : </strong><span style="font-weight:600">${esc(data.courseCode)}</span></div>
          <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
        </div>
        <div style="text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
          <h1 style="display:inline-block;font-family:${headFont};font-size:${m.titleFs}px;font-weight:700;letter-spacing:0.06em;color:${pal.titleColor};margin:0;border-bottom:2.5px solid ${pal.accentWarm};padding-bottom:4px">${titleUpper}</h1>
        </div>
        <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
        <div style="margin-top:auto;border-top:1.5px solid ${pal.accentWarm};padding-top:16px">${bottomDetails(pal.textMain, pal.textMuted)}</div>
      </div>
    </div>`;
  }

  if (designId === 'molecular-hexagon-lab') {
    return `<div style="width:794px;height:1123px;background:linear-gradient(155deg,${pal.pageBg} 0%,${pal.pageBgGradEnd} 100%);color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
      ${guideOverlay}
      <svg width="794" height="1123" viewBox="0 0 794 1123" fill="none" style="position:absolute;inset:0;pointer-events:none">
        <g opacity="0.16" stroke="${pal.motif}" stroke-width="2.4">
          <polygon points="690,30 722,12 754,30 754,66 722,84 690,66"/>
          <polygon points="722,84 754,66 786,84 786,120 754,138 722,120"/>
          <polygon points="658,84 690,66 722,84 722,120 690,138 658,120"/>
          <circle cx="722" cy="48" r="10" fill="${pal.motif}"/>
        </g>
      </svg>
      <div style="position:relative;z-index:1;display:flex;flex-direction:column;flex:1">
        <div style="text-align:center;display:flex;flex-direction:column;align-items:center">
          ${renderCrestCluster(m.crestSize * 0.94, 'circle')}
          <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:12px;line-height:1.2">${esc(meta.universityName)}</div>
          <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:600;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
        </div>
        <div style="margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:600px;background-color:${pal.cardBg};border:1.5px solid ${pal.cardBorder};border-radius:14px;padding:14px 26px;box-shadow:0 6px 16px rgba(15,118,110,0.08);font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;box-sizing:border-box">
          <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
          <div><strong style="color:${pal.secondary}">Course Code : </strong><span style="font-weight:600">${esc(data.courseCode)}</span></div>
          <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
        </div>
        <div style="text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
          <h1 style="display:inline-block;font-family:${headFont};font-size:${Math.round(m.titleFs * 0.94)}px;font-weight:700;letter-spacing:0.07em;color:${pal.titleColor};margin:0;border-top:2.5px solid ${pal.secondary};border-bottom:2.5px solid ${pal.secondary};padding:6px 28px">${titleUpper}</h1>
        </div>
        <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
        <div style="margin-top:auto">${bottomDetails()}</div>
      </div>
    </div>`;
  }

  // Default: Design 1 · classic-clean
  return `<div style="width:794px;height:1123px;background-color:${pal.pageBg};color:${pal.textMain};position:relative;overflow:hidden;padding:${m.padTop}px ${m.padRight}px ${m.padBottom}px ${m.padLeft}px;box-sizing:border-box;display:flex;flex-direction:column">
    ${guideOverlay}
    <div style="text-align:center;display:flex;flex-direction:column;align-items:center">
      ${renderCrestCluster(m.crestSize, 'classic')}
      <div style="font-family:${bodyFont};font-size:${m.uniFs}px;font-weight:700;color:${pal.textMain};margin-top:12px;line-height:1.2">${esc(meta.universityName)}</div>
      <div style="font-family:${bodyFont};font-size:${m.deptFs}px;font-weight:400;color:${pal.subtitleColor};margin-top:4px">${esc(dept)}</div>
    </div>
    <div style="margin:${courseMarginTop}px auto 0 auto;width:100%;max-width:600px;background-color:${pal.cardBg};border:1.5px solid ${pal.cardBorder};border-radius:16px;padding:15px 26px;font-family:${bodyFont};font-size:${m.courseFs}px;line-height:1.48;color:${pal.textMain};box-sizing:border-box">
      <div><strong>Session : </strong><span>${esc(meta.session)}${semSuffix}</span></div>
      <div><strong>Course Code : </strong><span>${esc(data.courseCode)}</span></div>
      <div><strong>Course Name : </strong><span>${esc(data.courseName)}</span></div>
    </div>
    <div style="text-align:center;margin:${titleGap}px 0 ${titleGap}px 0">
      <h1 style="display:inline-block;font-family:${headFont};font-size:${m.titleFs}px;font-weight:700;color:${pal.titleColor};margin:0;line-height:1.15;border-bottom:3px solid ${pal.primary};padding-bottom:2px">${esc(data.coverType)}</h1>
    </div>
    <div style="margin-bottom:${gridGapBottom}px">${submittedGrid(pal.divider)}</div>
    <div style="margin-top:auto">${bottomDetails()}</div>
  </div>`;
}

function loadSavedData(): CoverData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DATA };
    const parsed = JSON.parse(raw);
    const merged: CoverData = { ...DEFAULT_DATA, ...parsed };
    if (!merged.customBatchMode) {
      return { ...merged, ...FIXED_META };
    }
    return merged;
  } catch {
    return { ...DEFAULT_DATA };
  }
}

function saveData(data: CoverData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

function validateCoverForExport(data: CoverData): GuardIssue[] {
  const issues: GuardIssue[] = [];
  if (!data.courseCode.trim()) issues.push({ kind: 'warn', message: 'Course Code is empty.', focusId: 'cm-course-code' });
  if (!data.courseName.trim()) issues.push({ kind: 'warn', message: 'Course Name is empty.', focusId: 'cm-course-name' });
  if (!data.studentName.trim()) issues.push({ kind: 'warn', message: 'Student Name is empty.', focusId: 'cm-student-name' });
  if (!data.registrationNo.trim()) issues.push({ kind: 'warn', message: 'Registration No. is empty.', focusId: 'cm-reg-no' });
  if (!data.teacherName.trim()) issues.push({ kind: 'warn', message: 'Course Teacher Name is empty.', focusId: 'cm-teacher-name' });
  if (data.hasCoTeacher && !data.coTeacherName.trim()) {
    issues.push({ kind: 'warn', message: 'Co-Instructor is enabled, but Co-Instructor Name is empty.', focusId: 'cm-coteacher-name' });
  }

  if (data.coverType === 'Assignment') {
    if (!data.assignmentName.trim()) issues.push({ kind: 'warn', message: 'Assignment Name is empty.', focusId: 'cm-assignment-name' });
    if (!data.assignmentSubmissionDate) issues.push({ kind: 'warn', message: 'Date of Assignment Submission is empty.', focusId: 'cm-assignment-sub-date' });
    if (data.assignmentDate && data.assignmentSubmissionDate && data.assignmentSubmissionDate < data.assignmentDate) {
      issues.push({
        kind: 'err',
        message: 'Date of Assignment Submission cannot be earlier than Date of Assignment.',
        focusId: 'cm-assignment-sub-date',
      });
    }
  } else {
    if (!data.experimentNo.trim()) issues.push({ kind: 'warn', message: 'Experiment No. is empty.', focusId: 'cm-exp-no' });
    if (!data.experimentName.trim()) issues.push({ kind: 'warn', message: 'Experiment Name is empty.', focusId: 'cm-exp-name' });
    if (!data.reportSubmissionDate) issues.push({ kind: 'warn', message: 'Date of Report Submission is empty.', focusId: 'cm-rep-sub-date' });
    if (data.experimentDate && data.reportSubmissionDate && data.reportSubmissionDate < data.experimentDate) {
      issues.push({
        kind: 'err',
        message: 'Date of Report Submission cannot be earlier than Date of Experiment.',
        focusId: 'cm-rep-sub-date',
      });
    }
  }
  return issues;
}

function initCoverMaker() {
  const mount = document.getElementById('coverMount');
  const printRoot = document.getElementById('cmPrintRoot');
  if (!mount) return;

  let data: CoverData = loadSavedData();
  let zoomMode: 'fit' | 0.75 | 0.95 = 'fit';
  let fitWidth = 640;
  let darkMat = true;
  let busy = false;
  let pendingGuardAction: (() => void) | null = null;
  let firstGuardFocusId: string | undefined;

  const lockIcon = `<svg class="cm-lock-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>`;

  function lockedField(id: string, label: string, value: string, mono = false): string {
    return `<div>
      <label class="cm-lbl" for="${id}">${esc(label)}</label>
      <div class="cm-locked-wrap">
        <input id="${id}" type="text" class="cm-locked${mono ? ' mono' : ''}" value="${esc(value)}" title="${esc(value)}" readonly aria-readonly="true">
        ${lockIcon}
      </div>
    </div>`;
  }

  function comboMarkup(id: string, label: string, value: string, placeholder: string, mono = false, alignRight = false): string {
    return `<div class="cm-combo${alignRight ? ' align-r' : ''}${value ? ' has-val' : ''}" data-combo="${id}">
      <label class="cm-lbl" for="${id}">${esc(label)}</label>
      <div class="cm-combo-box">
        <input id="${id}" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" autocomplete="off"
          class="cm-input${mono ? ' mono' : ''}" value="${esc(value)}" placeholder="${esc(placeholder)}">
        <div class="cm-combo-btns">
          <button type="button" class="cm-combo-btn" data-combo-clear="${id}" aria-label="Clear field" tabindex="-1"${value ? '' : ' hidden'}>
            <svg viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>
          </button>
          <button type="button" class="cm-combo-btn" data-combo-toggle="${id}" aria-label="Toggle options" tabindex="-1">
            <svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
          </button>
        </div>
      </div>
      <div class="cm-list" role="listbox" data-combo-list="${id}" hidden></div>
    </div>`;
  }

  function renderSessionField(): string {
    if (!data.customBatchMode) {
      return lockedField('cm-session', 'Session', FIXED_META.session, true);
    }
    return `<div>
      <label class="cm-lbl" for="cm-session-input">Session (Custom)</label>
      <input id="cm-session-input" type="text" class="cm-input mono" value="${esc(data.session)}" placeholder="e.g. 2024-2025">
    </div>`;
  }

  function renderStudentMetaFields(): string {
    if (!data.customBatchMode) {
      return `${lockedField('cm-semester', 'Semester', FIXED_META.semester)}
        ${lockedField('cm-student-session', 'Session', FIXED_META.studentSession, true)}
        <div class="cm-span-2">${lockedField('cm-student-dept', 'Department', FIXED_META.department)}</div>`;
    }
    return `<div>${comboMarkup('cm-semester-input', 'Semester', data.semester, 'Select or type semester')}</div>
      <div>
        <label class="cm-lbl" for="cm-student-session-input">Session</label>
        <input id="cm-student-session-input" type="text" class="cm-input mono" value="${esc(data.studentSession)}" placeholder="e.g. 2024-2025">
      </div>
      <div class="cm-span-2">${comboMarkup('cm-student-dept-input', 'Department', data.department, 'Select or type department')}</div>`;
  }

  function renderUniversityField(): string {
    if (!data.customBatchMode) {
      return lockedField('cm-univ-name', 'University', FIXED_META.universityName);
    }
    return `<div>
      <label class="cm-lbl" for="cm-univ-input">University Name</label>
      <input id="cm-univ-input" type="text" class="cm-input" value="${esc(data.universityName)}" placeholder="Shahjalal University of Science and Technology">
    </div>`;
  }

  function renderTypeFields(): string {
    if (data.coverType === 'Assignment') {
      return `<h4 class="cm-subhead">Assignment Details</h4>
        <div class="cm-row-2">
          <div class="cm-span-2">
            <label class="cm-lbl" for="cm-assignment-name">Assignment Name</label>
            <input id="cm-assignment-name" type="text" class="cm-input" value="${esc(data.assignmentName)}" placeholder="Enter assignment topic or title">
          </div>
          <div>
            <label class="cm-lbl" for="cm-assignment-date">Date of Assignment</label>
            <input id="cm-assignment-date" type="date" class="cm-input mono" value="${esc(data.assignmentDate)}">
          </div>
          <div>
            <label class="cm-lbl" for="cm-assignment-sub-date">Date of Assignment Submission</label>
            <input id="cm-assignment-sub-date" type="date" class="cm-input mono" value="${esc(data.assignmentSubmissionDate)}">
          </div>
        </div>`;
    }
    return `<h4 class="cm-subhead">${esc(data.coverType)} Details</h4>
      <div class="cm-row-4">
        <div>${comboMarkup('cm-exp-no', 'Experiment No.', data.experimentNo, 'Select 01–12', true)}</div>
        <div class="cm-span-3">
          <label class="cm-lbl" for="cm-exp-name">Experiment Name</label>
          <input id="cm-exp-name" type="text" class="cm-input" value="${esc(data.experimentName)}" placeholder="Enter experiment title">
        </div>
        <div class="cm-span-2">
          <label class="cm-lbl" for="cm-exp-date">Date of Experiment</label>
          <input id="cm-exp-date" type="date" class="cm-input mono" value="${esc(data.experimentDate)}">
        </div>
        <div class="cm-span-2">
          <label class="cm-lbl" for="cm-rep-sub-date">Date of Report Submission</label>
          <input id="cm-rep-sub-date" type="date" class="cm-input mono" value="${esc(data.reportSubmissionDate)}">
        </div>
      </div>`;
  }

  mount.innerHTML = `<div class="cm-studio">
    <div class="cm-alert" id="cmAlert" hidden><span id="cmAlertMsg"></span><button type="button" class="btn ghost sm" id="cmAlertDismiss">Dismiss</button></div>

    <div class="cm-topbar" id="cm-top">
      <div>
        <div class="cm-hero-kick">GENESIS STUDIO · SUST 36TH BATCH · GEB 22ND BATCH</div>
        <h2>GENESIS Cover Maker</h2>
      </div>
      <div class="cm-topbar-actions">
        <span class="cm-offline-note" id="cmTopOfflineNote" hidden>Offline mode active — PDF export works locally</span>
        <button type="button" class="btn ghost sm" id="cmPwaInstallBtn" hidden>Install Offline App</button>
      </div>
    </div>

    <section id="cm-step-info" class="cm-workbench">
      <div class="cm-card">
        <div class="cm-card-hd">
          <h3><span class="cm-step-num">01</span> Enter Cover Page Details</h3>
          <div class="cm-card-hd-actions">
            <button type="button" class="cm-switch-btn" id="cmBatchModeToggle" aria-pressed="${data.customBatchMode ? 'true' : 'false'}" title="Unlock Session, Semester, Department, and University for other batches or departments">
              <span class="cm-switch-track"><span class="cm-switch-knob"></span></span>
              <span>Custom Batch / Dept Mode</span>
            </button>
            <button type="button" class="btn ghost sm" id="cmClearBtn">Clear Fields</button>
          </div>
        </div>

        <div>
          <h4 class="cm-subhead">Course &amp; Document Type</h4>
          <div class="cm-course-row">
            <div id="cmSessionSlot">${renderSessionField()}</div>
            ${comboMarkup('cm-course-name', 'Course Name', data.courseName, 'Select or search course name')}
            ${comboMarkup('cm-course-code', 'Course Code', data.courseCode, 'Select or search code', true, true)}
          </div>
          <div style="margin-top:14px">
            <span class="cm-lbl">Document Type</span>
            <div class="cm-seg" id="cmTypeSeg" role="group" aria-label="Document Type">
              ${(['Lab Report', 'Assignment', 'Project Report'] as CoverType[])
                .map((t) => `<button type="button" data-cover-type="${t}" class="${data.coverType === t ? 'on' : ''}">${t}</button>`)
                .join('')}
            </div>
          </div>
        </div>

        <div class="cm-block-sep cm-row-2">
          <div>
            <h4 class="cm-subhead">Submitted By (Student)</h4>
            <div class="cm-row-2">
              <div class="cm-span-2">${comboMarkup('cm-student-name', 'Student Name', data.studentName, data.customBatchMode ? 'Enter student name' : 'Search student name or Reg. No.')}</div>
              <div>${comboMarkup('cm-reg-no', 'Reg. No.', data.registrationNo, data.customBatchMode ? 'Enter Reg. No.' : 'Search Reg. No.', true)}</div>
              <div>${comboMarkup('cm-group', 'Group', data.group, 'Select No or 1–10', false, true)}</div>
            </div>
            <div class="cm-row-2" id="cmStudentMetaSlot" style="margin-top:14px">${renderStudentMetaFields()}</div>
          </div>
          <div>
            <div class="cm-subhead-row">
              <h4 class="cm-subhead">Submitted To (Course Teacher)</h4>
              <button type="button" class="cm-link" id="cmToggleCoTeacher">${data.hasCoTeacher ? '− Remove Co-Instructor' : '+ Add Co-Instructor / Lab Instructor'}</button>
            </div>
            <div class="cm-row-2">
              <div class="cm-span-2">${comboMarkup('cm-teacher-name', 'Teacher Name', data.teacherName, data.customBatchMode ? 'Enter course teacher name' : 'Select or search GEB teacher', false, true)}</div>
              <div class="cm-span-2">${comboMarkup('cm-teacher-designation', 'Designation', data.teacherDesignation, 'Select or type custom designation', false, true)}</div>
              <div class="cm-span-2">
                <label class="cm-lbl" for="cm-teacher-dept">Teacher's Department</label>
                <input id="cm-teacher-dept" type="text" class="cm-input" value="${esc(data.teacherDepartment)}" placeholder="${data.customBatchMode ? 'Enter department name' : 'Department of Genetic Engineering and Biotechnology'}">
              </div>
              <div class="cm-span-2" id="cmUnivSlot">${renderUniversityField()}</div>
            </div>

            <div class="cm-coteacher-box" id="cmCoTeacherBox"${data.hasCoTeacher ? '' : ' hidden'}>
              <div class="cm-row-2">
                <div class="cm-span-2">${comboMarkup('cm-coteacher-name', 'Co-Instructor / Lab Instructor Name', data.coTeacherName, data.customBatchMode ? 'Enter co-instructor name' : 'Select or type co-instructor name', false, true)}</div>
                <div class="cm-span-2">${comboMarkup('cm-coteacher-designation', 'Co-Instructor Designation', data.coTeacherDesignation, 'e.g. Lab Instructor, Lecturer', false, true)}</div>
                <div class="cm-span-2">
                  <label class="cm-lbl" for="cm-coteacher-dept">Co-Instructor Department</label>
                  <input id="cm-coteacher-dept" type="text" class="cm-input" value="${esc(data.coTeacherDepartment)}" placeholder="Leave same as primary or edit">
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="cm-block-sep" id="cmTypeFields">${renderTypeFields()}</div>

        <div class="cm-block-sep">
          <h4 class="cm-subhead">Custom Club, Research Lab or Dept Logo (Optional)</h4>
          <div class="cm-logo-row">
            <div class="cm-logo-ctrl">
              <div class="cm-logo-thumb" id="cmLogoThumb"${data.customLogoDataUrl ? '' : ' hidden'}>
                ${data.customLogoDataUrl ? `<img src="${esc(data.customLogoDataUrl)}" alt="Custom uploaded logo">` : ''}
              </div>
              <input type="file" id="cmLogoInput" accept="image/*" hidden>
              <button type="button" class="btn ghost sm" id="cmLogoUploadBtn">${data.customLogoDataUrl ? 'Change Logo' : 'Upload Logo (PNG / JPG)'}</button>
              <button type="button" class="btn ghost sm" id="cmLogoRemoveBtn"${data.customLogoDataUrl ? '' : ' hidden'}>Remove</button>
            </div>
            <div id="cmLogoModeWrap"${data.customLogoDataUrl ? '' : ' hidden'}>
              <span class="cm-lbl">Crest Placement</span>
              <div class="cm-seg sm" id="cmLogoModeSeg">
                <button type="button" data-logo-mode="beside" class="${data.customLogoMode === 'beside' ? 'on' : ''}">Beside SUST Crest</button>
                <button type="button" data-logo-mode="replace" class="${data.customLogoMode === 'replace' ? 'on' : ''}">Replace SUST Crest</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <aside class="cm-sticky-col">
        <div class="cm-card cm-sticky">
          <div class="cm-sticky-stage cm-stage-grid">
            <div class="cm-sticky-frame"><div class="cm-sticky-scale" id="cmStickySheet"></div></div>
          </div>
          <div class="cm-sticky-body">
            <div class="cm-sticky-hd">
              <div><b>Live Sheet Preview</b><span>Updates automatically as you type · Switch templates D1–D10</span></div>
              <button type="button" class="cm-link" data-cm-scroll="cm-step-export">Full View →</button>
            </div>
            <div class="cm-quick-d" id="cmQuickDesigns">
              ${DESIGNS.map((d, i) => `<button type="button" data-pick-design="${d.id}" title="${esc(d.title)}" class="${data.designId === d.id ? 'on' : ''}">D${i + 1}</button>`).join('')}
            </div>
          </div>
        </div>
      </aside>
    </section>

    <section id="cm-step-designs">
      <div class="cm-section-hd">
        <div>
          <h3><span class="cm-step-num">02</span> Customize Style &amp; Choose Design</h3>
          <p>Switch theme palette, typography pairing, layout density, or 13mm spiral binding guide across all 10 templates.</p>
        </div>
        <button type="button" class="cm-link" data-cm-scroll="cm-step-export">Jump to Print &amp; PDF</button>
      </div>

      <div class="cm-style-bar">
        <div class="cm-style-grid">
          <div>
            <span class="cm-lbl">Theme Color Palette</span>
            <div class="cm-pal-row" id="cmPaletteSeg">
              ${PALETTE_OPTIONS.map(
                (p) => `<button type="button" class="cm-pal-btn${data.themePalette === p.id ? ' on' : ''}" data-palette="${p.id}">
                  <span class="cm-pal-dot" style="background:${p.swatch}"></span>
                  <span>${esc(p.label)}</span>
                </button>`
              ).join('')}
            </div>
          </div>
          <div>
            <span class="cm-lbl">Font Pairing</span>
            <div class="cm-seg sm" id="cmFontSeg">
              ${FONT_PAIR_OPTIONS.map(
                (fp) => `<button type="button" data-font-pair="${fp.id}" class="${data.fontPair === fp.id ? 'on' : ''}">${esc(fp.label)}</button>`
              ).join('')}
            </div>
          </div>
          <div>
            <span class="cm-lbl">Density (Auto-Scales Long Titles)</span>
            <div class="cm-seg sm" id="cmDensitySeg">
              <button type="button" data-density="compact" class="${data.density === 'compact' ? 'on' : ''}">Compact</button>
              <button type="button" data-density="balanced" class="${data.density === 'balanced' ? 'on' : ''}">Balanced</button>
              <button type="button" data-density="spacious" class="${data.density === 'spacious' ? 'on' : ''}">Spacious</button>
            </div>
          </div>
        </div>

        <div class="cm-tools-row">
          <div class="cm-binding-ctrls">
            <button type="button" class="cm-switch-btn" id="cmBindingToggle" aria-pressed="${data.bindingShift ? 'true' : 'false'}">
              <span class="cm-switch-track"><span class="cm-switch-knob"></span></span>
              <span>Binding Margin Shift (+13mm)</span>
            </button>
            <button type="button" class="cm-switch-btn" id="cmGuidesToggle" aria-pressed="${data.showGuides ? 'true' : 'false'}">
              <span class="cm-switch-track"><span class="cm-switch-knob"></span></span>
              <span>Binding Guide Line (PDF &amp; Print)</span>
            </button>
          </div>
        </div>
      </div>

      <div class="cm-design-grid" id="cmDesignGrid">
        ${DESIGNS.map(
          (d) => `<button type="button" class="cm-dcard${data.designId === d.id ? ' on' : ''}" data-pick-design="${d.id}">
            <div class="cm-dcard-prev cm-stage-grid">
              <div class="cm-dcard-thumb"><div class="cm-dcard-scale" data-design-preview="${d.id}"></div></div>
            </div>
            <div class="cm-dcard-meta">
              <div class="cm-dcard-top">
                <b>${esc(d.title)}</b>
                <span class="cm-dcard-active"${data.designId === d.id ? '' : ' hidden'}>Active</span>
              </div>
              <p>${esc(d.subtitle)}</p>
            </div>
          </button>`
        ).join('')}
      </div>
    </section>

    <section id="cm-step-export" class="cm-card">
      <div class="cm-card-hd">
        <div>
          <h3><span class="cm-step-num">03</span> Full Preview, Print &amp; Vector PDF Download</h3>
          <p style="margin:4px 0 0;font-size:13px;color:var(--muted)">True selectable-text Vector PDF calibrated for A4 printing (&lt; 300KB).</p>
        </div>
        <div class="cm-export-bar">
          <div class="cm-zoom-grp" id="cmZoomGrp">
            <button type="button" data-zoom="fit" class="on">Fit</button>
            <button type="button" data-zoom="0.75">75%</button>
            <button type="button" data-zoom="0.95">95%</button>
          </div>
          <button type="button" class="btn ghost sm" id="cmMatToggle">Light Mat</button>
        </div>
      </div>

      <div class="cm-export-stage cm-stage-dark" id="cmExportStage">
        <div id="cmExportWrap" style="position:relative;flex-shrink:0">
          <div id="cmExportScaled" style="width:794px;height:1123px;transform-origin:top left;background:#FFFFFF"></div>
        </div>
      </div>

      <div class="cm-export-footer">
        <div class="cm-export-info">
          <b>Smart Auto-Filename</b>
          <div class="cm-export-file" id="cmFilenamePreview">${esc(buildFilename(data, 'pdf'))}</div>
        </div>
        <div class="cm-export-btns">
          <button type="button" class="btn ghost sm" id="cmPrintBtn">Print / Save Vector PDF</button>
          <button type="button" class="btn ghost sm" id="cmPngBtn">Download Ultra-HD PNG</button>
          <button type="button" class="btn pri sm" id="cmPdfBtn">Download PDF</button>
        </div>
      </div>
    </section>

    <div class="cm-modal-back" id="cmGuardModal" hidden role="dialog" aria-modal="true" aria-labelledby="cmGuardTitle">
      <div class="cm-modal">
        <h4 id="cmGuardTitle">Check Cover Details Before Download</h4>
        <p class="cm-modal-sub">We spotted a few missing or mismatched entries. You can fix them first or download anyway.</p>
        <ul class="cm-guard-list" id="cmGuardList"></ul>
        <div class="cm-modal-actions">
          <button type="button" class="btn ghost sm" id="cmGuardFixBtn">Fix Details</button>
          <button type="button" class="btn pri sm" id="cmGuardProceedBtn">Download Anyway</button>
        </div>
      </div>
    </div>
  </div>`;

  const courseNameOpts: ComboOption[] = COURSES.map((c) => ({ value: c.title, primary: c.title, secondary: c.code, searchText: c.code }));
  const courseCodeOpts: ComboOption[] = COURSES.map((c) => ({ value: c.code, primary: c.code, secondary: c.title, searchText: c.title }));
  const studentNameOpts: ComboOption[] = STUDENTS.map((s) => ({ value: s.name, primary: s.name, secondary: s.regNo, searchText: s.regNo }));
  const regNoOpts: ComboOption[] = STUDENTS.map((s) => ({ value: s.regNo, primary: s.regNo, secondary: s.name, searchText: s.name }));
  const groupOpts: ComboOption[] = GROUPS.map((g) => ({ value: g.value, primary: g.label, secondary: g.hint, searchText: `${g.label} ${g.hint}` }));
  const teacherOpts: ComboOption[] = TEACHERS.map((t) => ({ value: t.name, primary: t.name, secondary: t.designation, searchText: t.designation }));
  const desOpts: ComboOption[] = DESIGNATIONS.map((d) => ({ value: d, primary: d }));
  const expNoOpts: ComboOption[] = EXPERIMENT_NOS.map((n) => ({ value: n, primary: n, secondary: `Experiment ${Number(n)}`, searchText: `${Number(n)} ${n}` }));
  const semesterOpts: ComboOption[] = SEMESTERS.map((s) => ({ value: s, primary: s }));
  const deptOpts: ComboOption[] = DEPARTMENTS.map((d) => ({ value: d, primary: d }));

  function showAlert(msg: string | null) {
    const box = document.getElementById('cmAlert');
    const txt = document.getElementById('cmAlertMsg');
    if (!box || !txt) return;
    if (!msg) {
      box.hidden = true;
      txt.textContent = '';
    } else {
      txt.textContent = msg;
      box.hidden = false;
    }
  }

  function setBusy(state: boolean) {
    busy = state;
    ['cmPdfBtn', 'cmPngBtn'].forEach((id) => {
      const b = document.getElementById(id) as HTMLButtonElement | null;
      if (b) {
        b.disabled = state;
        b.classList.toggle('off', state);
      }
    });
    const pdfBtn = document.getElementById('cmPdfBtn');
    if (pdfBtn) pdfBtn.textContent = state ? 'Generating…' : 'Download PDF';
  }

  function updateExportScale() {
    const wrap = document.getElementById('cmExportWrap');
    const scaled = document.getElementById('cmExportScaled');
    if (!wrap || !scaled) return;
    const scale = zoomMode === 'fit' ? fitWidth / 794 : zoomMode;
    wrap.style.width = `${Math.round(794 * scale)}px`;
    wrap.style.height = `${Math.round(1123 * scale)}px`;
    scaled.style.transform = `scale(${scale})`;
    scaled.style.boxShadow = darkMat
      ? '0 24px 60px -12px rgba(0, 0, 0, 0.7)'
      : '0 22px 48px -12px rgba(15, 23, 42, 0.24), 0 0 0 1px rgba(15, 23, 42, 0.08)';
  }

  function refreshAllPreviews() {
    saveData(data);

    const previewHtml = renderCoverSheet(data, undefined, data.showGuides || data.bindingShift, true);
    const exportHtml = renderCoverSheet(data, undefined, data.showGuides || data.bindingShift, false);

    const sticky = document.getElementById('cmStickySheet');
    const expScaled = document.getElementById('cmExportScaled');
    const fnEl = document.getElementById('cmFilenamePreview');

    if (sticky) sticky.innerHTML = previewHtml;
    if (expScaled) expScaled.innerHTML = previewHtml;
    if (printRoot) printRoot.innerHTML = `<div id="cmExportNode" style="width:794px;height:1123px;background:#FFFFFF">${exportHtml}</div>`;
    if (fnEl) fnEl.textContent = buildFilename(data, 'pdf');

    document.querySelectorAll<HTMLElement>('[data-design-preview]').forEach((el) => {
      const id = el.dataset.designPreview || 'classic-clean';
      el.innerHTML = renderCoverSheet(data, id, false, false);
    });

    document.querySelectorAll<HTMLElement>('#cmQuickDesigns [data-pick-design]').forEach((b) => {
      b.classList.toggle('on', b.dataset.pickDesign === data.designId);
    });
    document.querySelectorAll<HTMLElement>('#cmDesignGrid [data-pick-design]').forEach((card) => {
      const active = card.dataset.pickDesign === data.designId;
      card.classList.toggle('on', active);
      const badge = card.querySelector<HTMLElement>('.cm-dcard-active');
      if (badge) badge.hidden = !active;
    });
    updateExportScale();
  }

  function syncComboClearBtn(id: string) {
    const root = document.querySelector<HTMLElement>(`[data-combo="${id}"]`);
    const input = document.getElementById(id) as HTMLInputElement | null;
    const clr = document.querySelector<HTMLButtonElement>(`[data-combo-clear="${id}"]`);
    if (input && clr) clr.hidden = !input.value;
    if (root && input) root.classList.toggle('has-val', !!input.value);
  }

  const comboSyncHandlers: Array<() => void> = [];
  function syncAllComboStates() {
    comboSyncHandlers.forEach((fn) => fn());
  }

  function bindCombo(
    id: string,
    optionsOrGetter: ComboOption[] | (() => ComboOption[]),
    onTextChange: (val: string) => void,
    onPickOption: (opt: ComboOption) => void
  ) {
    const root = document.querySelector<HTMLElement>(`[data-combo="${id}"]`);
    const input = document.getElementById(id) as HTMLInputElement | null;
    const list = document.querySelector<HTMLElement>(`[data-combo-list="${id}"]`);
    const clr = document.querySelector<HTMLButtonElement>(`[data-combo-clear="${id}"]`);
    const tog = document.querySelector<HTMLButtonElement>(`[data-combo-toggle="${id}"]`);
    if (!root || !input || !list || root.dataset.bound === '1') return;
    root.dataset.bound = '1';

    let open = false;
    let filtering = false;
    let hiIdx = -1;

    const resolveOptions = (): ComboOption[] =>
      typeof optionsOrGetter === 'function' ? optionsOrGetter() : optionsOrGetter;

    const getFiltered = () => {
      const options = resolveOptions();
      if (!options.length) return [];
      if (!filtering) return options;
      const q = input.value.trim().toLowerCase();
      if (!q) return options;
      return options.filter((o) => `${o.primary} ${o.secondary || ''} ${o.searchText || ''}`.toLowerCase().includes(q));
    };

    const renderList = () => {
      const options = resolveOptions();
      if (!options.length) {
        list.hidden = true;
        return;
      }
      const items = getFiltered();
      if (!items.length) {
        list.innerHTML = '<div class="cm-opt-empty">No matching entries — keep typing to use custom value</div>';
        return;
      }
      list.innerHTML = items
        .map((o, idx) => {
          const sel = o.value === input.value;
          const hi = idx === hiIdx;
          return `<button type="button" class="cm-opt${hi ? ' hi' : ''}" role="option" aria-selected="${sel}" data-opt-idx="${idx}">
            <span class="cm-opt-p">${esc(o.primary)}</span>
            ${o.secondary ? `<span class="cm-opt-s">${esc(o.secondary)}</span>` : ''}
          </button>`;
        })
        .join('');
    };

    const setOpen = (next: boolean) => {
      const hasOpts = resolveOptions().length > 0;
      open = hasOpts ? next : false;
      list.hidden = !open;
      input.setAttribute('aria-expanded', String(open));
      if (tog) tog.classList.toggle('rot', open);
      if (open) renderList();
    };

    const syncMode = () => {
      const hasOpts = resolveOptions().length > 0;
      root.classList.toggle('no-opts', !hasOpts);
      if (tog) tog.hidden = !hasOpts;
      if (!hasOpts && open) setOpen(false);
    };
    comboSyncHandlers.push(syncMode);
    syncMode();

    input.addEventListener('focus', () => {
      if (!resolveOptions().length) return;
      filtering = false;
      hiIdx = -1;
      setOpen(true);
    });

    input.addEventListener('input', () => {
      syncComboClearBtn(id);
      if (resolveOptions().length) {
        filtering = true;
        hiIdx = 0;
        setOpen(true);
      } else {
        setOpen(false);
      }
      onTextChange(input.value);
    });

    input.addEventListener('keydown', (e) => {
      if (!resolveOptions().length) return;
      const items = getFiltered();
      if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        hiIdx = 0;
        setOpen(true);
        return;
      }
      if (!open) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        hiIdx = items.length ? (hiIdx + 1) % items.length : -1;
        renderList();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        hiIdx = items.length ? (hiIdx - 1 + items.length) % items.length : -1;
        renderList();
      } else if (e.key === 'Enter' && hiIdx >= 0 && items[hiIdx]) {
        e.preventDefault();
        onPickOption(items[hiIdx]);
        filtering = false;
        setOpen(false);
        syncComboClearBtn(id);
      } else if (e.key === 'Escape') {
        filtering = false;
        setOpen(false);
      }
    });

    list.addEventListener('mousedown', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-opt-idx]');
      if (!btn) return;
      e.preventDefault();
      const idx = Number(btn.dataset.optIdx);
      const items = getFiltered();
      if (items[idx]) {
        onPickOption(items[idx]);
        filtering = false;
        setOpen(false);
        syncComboClearBtn(id);
      }
    });

    if (clr) {
      clr.addEventListener('click', () => {
        input.value = '';
        filtering = false;
        syncComboClearBtn(id);
        onTextChange('');
        if (resolveOptions().length) setOpen(true);
        input.focus();
      });
    }

    if (tog) {
      tog.addEventListener('click', () => {
        if (!resolveOptions().length) return;
        filtering = false;
        setOpen(!open);
      });
    }

    document.addEventListener('mousedown', (e) => {
      if (open && !root.contains(e.target as Node)) {
        filtering = false;
        setOpen(false);
      }
    });
  }

  function bindCustomBatchInputs() {
    if (!data.customBatchMode) return;
    const sessEl = document.getElementById('cm-session-input') as HTMLInputElement | null;
    const stuSessEl = document.getElementById('cm-student-session-input') as HTMLInputElement | null;
    const univEl = document.getElementById('cm-univ-input') as HTMLInputElement | null;

    if (sessEl) {
      sessEl.addEventListener('input', () => {
        const prev = data.session;
        data.session = sessEl.value;
        if (!data.studentSession || data.studentSession === prev) {
          data.studentSession = sessEl.value;
          if (stuSessEl) stuSessEl.value = sessEl.value;
        }
        refreshAllPreviews();
      });
    }
    if (stuSessEl) {
      stuSessEl.addEventListener('input', () => {
        data.studentSession = stuSessEl.value;
        refreshAllPreviews();
      });
    }
    if (univEl) {
      univEl.addEventListener('input', () => {
        data.universityName = univEl.value;
        refreshAllPreviews();
      });
    }
    bindCombo(
      'cm-semester-input',
      semesterOpts,
      (val) => { data.semester = val; refreshAllPreviews(); },
      (opt) => {
        data.semester = opt.value;
        const el = document.getElementById('cm-semester-input') as HTMLInputElement | null;
        if (el) el.value = opt.value;
        refreshAllPreviews();
      }
    );
    bindCombo(
      'cm-student-dept-input',
      deptOpts,
      (val) => { data.department = val; refreshAllPreviews(); },
      (opt) => {
        data.department = opt.value;
        const el = document.getElementById('cm-student-dept-input') as HTMLInputElement | null;
        if (el) el.value = opt.value;
        refreshAllPreviews();
      }
    );
  }

  function bindStaticCombos() {
    bindCombo(
      'cm-course-name',
      () => (data.customBatchMode ? [] : courseNameOpts),
      (val) => {
        data.courseName = val;
        if (!data.customBatchMode) {
          const match = COURSES.find((c) => c.title.toLowerCase() === val.trim().toLowerCase());
          if (match) {
            data.courseCode = match.code;
            const codeEl = document.getElementById('cm-course-code') as HTMLInputElement | null;
            if (codeEl) { codeEl.value = match.code; syncComboClearBtn('cm-course-code'); }
          }
        }
        refreshAllPreviews();
      },
      (opt) => {
        if (data.customBatchMode) return;
        const match = COURSES.find((c) => c.title === opt.value);
        data.courseName = opt.value;
        const nameEl = document.getElementById('cm-course-name') as HTMLInputElement | null;
        if (nameEl) nameEl.value = opt.value;
        if (match) {
          data.courseCode = match.code;
          const codeEl = document.getElementById('cm-course-code') as HTMLInputElement | null;
          if (codeEl) { codeEl.value = match.code; syncComboClearBtn('cm-course-code'); }
        }
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-course-code',
      () => (data.customBatchMode ? [] : courseCodeOpts),
      (val) => {
        data.courseCode = val;
        if (!data.customBatchMode) {
          const match = COURSES.find((c) => c.code.toLowerCase() === val.trim().toLowerCase());
          if (match) {
            data.courseName = match.title;
            const nameEl = document.getElementById('cm-course-name') as HTMLInputElement | null;
            if (nameEl) { nameEl.value = match.title; syncComboClearBtn('cm-course-name'); }
          }
        }
        refreshAllPreviews();
      },
      (opt) => {
        if (data.customBatchMode) return;
        const match = COURSES.find((c) => c.code === opt.value);
        data.courseCode = opt.value;
        const codeEl = document.getElementById('cm-course-code') as HTMLInputElement | null;
        if (codeEl) codeEl.value = opt.value;
        if (match) {
          data.courseName = match.title;
          const nameEl = document.getElementById('cm-course-name') as HTMLInputElement | null;
          if (nameEl) { nameEl.value = match.title; syncComboClearBtn('cm-course-name'); }
        }
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-student-name',
      () => (data.customBatchMode ? [] : studentNameOpts),
      (val) => {
        data.studentName = val;
        if (!data.customBatchMode) {
          const match = STUDENTS.find((s) => s.name.toLowerCase() === val.trim().toLowerCase());
          if (match) {
            data.registrationNo = match.regNo;
            const regEl = document.getElementById('cm-reg-no') as HTMLInputElement | null;
            if (regEl) { regEl.value = match.regNo; syncComboClearBtn('cm-reg-no'); }
          }
        }
        refreshAllPreviews();
      },
      (opt) => {
        if (data.customBatchMode) return;
        const match = STUDENTS.find((s) => s.name === opt.value);
        data.studentName = opt.value;
        const nameEl = document.getElementById('cm-student-name') as HTMLInputElement | null;
        if (nameEl) nameEl.value = opt.value;
        if (match) {
          data.registrationNo = match.regNo;
          const regEl = document.getElementById('cm-reg-no') as HTMLInputElement | null;
          if (regEl) { regEl.value = match.regNo; syncComboClearBtn('cm-reg-no'); }
        }
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-reg-no',
      () => (data.customBatchMode ? [] : regNoOpts),
      (val) => {
        data.registrationNo = val;
        if (!data.customBatchMode) {
          const match = STUDENTS.find((s) => s.regNo === val.trim());
          if (match) {
            data.studentName = match.name;
            const nameEl = document.getElementById('cm-student-name') as HTMLInputElement | null;
            if (nameEl) { nameEl.value = match.name; syncComboClearBtn('cm-student-name'); }
          }
        }
        refreshAllPreviews();
      },
      (opt) => {
        if (data.customBatchMode) return;
        const match = STUDENTS.find((s) => s.regNo === opt.value);
        data.registrationNo = opt.value;
        const regEl = document.getElementById('cm-reg-no') as HTMLInputElement | null;
        if (regEl) regEl.value = opt.value;
        if (match) {
          data.studentName = match.name;
          const nameEl = document.getElementById('cm-student-name') as HTMLInputElement | null;
          if (nameEl) { nameEl.value = match.name; syncComboClearBtn('cm-student-name'); }
        }
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-group',
      groupOpts,
      (val) => { data.group = val; refreshAllPreviews(); },
      (opt) => {
        data.group = opt.value;
        const el = document.getElementById('cm-group') as HTMLInputElement | null;
        if (el) el.value = opt.value;
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-teacher-name',
      () => (data.customBatchMode ? [] : teacherOpts),
      (val) => {
        data.teacherName = val;
        if (!data.customBatchMode) {
          const match = TEACHERS.find((t) => t.name.toLowerCase() === val.trim().toLowerCase());
          if (match) {
            data.teacherDesignation = match.designation;
            const desEl = document.getElementById('cm-teacher-designation') as HTMLInputElement | null;
            if (desEl) { desEl.value = match.designation; syncComboClearBtn('cm-teacher-designation'); }
          }
        }
        refreshAllPreviews();
      },
      (opt) => {
        if (data.customBatchMode) return;
        const match = TEACHERS.find((t) => t.name === opt.value);
        data.teacherName = opt.value;
        const nameEl = document.getElementById('cm-teacher-name') as HTMLInputElement | null;
        if (nameEl) nameEl.value = opt.value;
        if (match) {
          data.teacherDesignation = match.designation;
          const desEl = document.getElementById('cm-teacher-designation') as HTMLInputElement | null;
          if (desEl) { desEl.value = match.designation; syncComboClearBtn('cm-teacher-designation'); }
        }
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-teacher-designation',
      desOpts,
      (val) => { data.teacherDesignation = val; refreshAllPreviews(); },
      (opt) => {
        data.teacherDesignation = opt.value;
        const el = document.getElementById('cm-teacher-designation') as HTMLInputElement | null;
        if (el) el.value = opt.value;
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-coteacher-name',
      () => (data.customBatchMode ? [] : teacherOpts),
      (val) => {
        data.coTeacherName = val;
        if (!data.customBatchMode) {
          const match = TEACHERS.find((t) => t.name.toLowerCase() === val.trim().toLowerCase());
          if (match) {
            data.coTeacherDesignation = match.designation;
            const desEl = document.getElementById('cm-coteacher-designation') as HTMLInputElement | null;
            if (desEl) { desEl.value = match.designation; syncComboClearBtn('cm-coteacher-designation'); }
          }
        }
        refreshAllPreviews();
      },
      (opt) => {
        if (data.customBatchMode) return;
        const match = TEACHERS.find((t) => t.name === opt.value);
        data.coTeacherName = opt.value;
        const nameEl = document.getElementById('cm-coteacher-name') as HTMLInputElement | null;
        if (nameEl) nameEl.value = opt.value;
        if (match) {
          data.coTeacherDesignation = match.designation;
          const desEl = document.getElementById('cm-coteacher-designation') as HTMLInputElement | null;
          if (desEl) { desEl.value = match.designation; syncComboClearBtn('cm-coteacher-designation'); }
        }
        refreshAllPreviews();
      }
    );

    bindCombo(
      'cm-coteacher-designation',
      desOpts,
      (val) => { data.coTeacherDesignation = val; refreshAllPreviews(); },
      (opt) => {
        data.coTeacherDesignation = opt.value;
        const el = document.getElementById('cm-coteacher-designation') as HTMLInputElement | null;
        if (el) el.value = opt.value;
        refreshAllPreviews();
      }
    );
  }

  function bindDynamicTypeFields() {
    if (data.coverType === 'Assignment') {
      const aName = document.getElementById('cm-assignment-name') as HTMLInputElement | null;
      const aDate = document.getElementById('cm-assignment-date') as HTMLInputElement | null;
      const aSub = document.getElementById('cm-assignment-sub-date') as HTMLInputElement | null;
      if (aName) aName.addEventListener('input', () => { data.assignmentName = aName.value; refreshAllPreviews(); });
      if (aDate) aDate.addEventListener('input', () => { data.assignmentDate = aDate.value; refreshAllPreviews(); });
      if (aSub) aSub.addEventListener('input', () => { data.assignmentSubmissionDate = aSub.value; refreshAllPreviews(); });
    } else {
      bindCombo(
        'cm-exp-no',
        expNoOpts,
        (val) => { data.experimentNo = val; refreshAllPreviews(); },
        (opt) => {
          data.experimentNo = opt.value;
          const el = document.getElementById('cm-exp-no') as HTMLInputElement | null;
          if (el) el.value = opt.value;
          refreshAllPreviews();
        }
      );
      const eName = document.getElementById('cm-exp-name') as HTMLInputElement | null;
      const eDate = document.getElementById('cm-exp-date') as HTMLInputElement | null;
      const eSub = document.getElementById('cm-rep-sub-date') as HTMLInputElement | null;
      if (eName) eName.addEventListener('input', () => { data.experimentName = eName.value; refreshAllPreviews(); });
      if (eDate) eDate.addEventListener('input', () => { data.experimentDate = eDate.value; refreshAllPreviews(); });
      if (eSub) eSub.addEventListener('input', () => { data.reportSubmissionDate = eSub.value; refreshAllPreviews(); });
    }
  }

  async function capturePng(): Promise<string> {
    await ensureCrestLoaded();
    if (getSustCrestDataUrl()) refreshAllPreviews();
    const node = document.getElementById('cmExportNode');
    if (!node) throw new Error('Export node missing');
    const imgs = Array.from(node.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((res) => {
              img.addEventListener('load', () => res(), { once: true });
              img.addEventListener('error', () => res(), { once: true });
            })
      )
    );
    try {
      return await toPng(node, {
        width: 794,
        height: 1123,
        pixelRatio: 4,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
    } catch {
      return await toPng(node, {
        width: 794,
        height: 1123,
        pixelRatio: 4,
        backgroundColor: '#ffffff',
        skipFonts: true,
      });
    }
  }

  async function executePdfDownload() {
    if (busy) return;
    showAlert(null);
    setBusy(true);
    try {
      await ensureCrestLoaded();
      const { blob, doc } = generateVectorPdf(data);
      const fname = buildFilename(data, 'pdf');
      doc.save(fname);
      const kb = Math.max(1, Math.round(blob.size / 1024));
      (window as any).__gebToast?.(`ভেক্টর PDF ডাউনলোড হয়েছে (${kb} KB)`);
    } catch {
      showAlert('Direct Vector PDF generation failed. Try Print / Save Vector PDF.');
    } finally {
      setBusy(false);
    }
  }

  async function executePngDownload() {
    if (busy) return;
    showAlert(null);
    setBusy(true);
    try {
      const pngUrl = await capturePng();
      const a = document.createElement('a');
      a.download = buildFilename(data, 'png');
      a.href = pngUrl;
      a.click();
      (window as any).__gebToast?.('Ultra-HD PNG ডাউনলোড হয়েছে');
    } catch {
      showAlert('PNG download could not complete. Try Print / Save Vector PDF.');
    } finally {
      setBusy(false);
    }
  }

  function runWithMistakeGuard(action: () => void) {
    const issues = validateCoverForExport(data);
    if (!issues.length) {
      action();
      return;
    }
    const modal = document.getElementById('cmGuardModal');
    const listEl = document.getElementById('cmGuardList');
    if (!modal || !listEl) {
      action();
      return;
    }
    pendingGuardAction = action;
    firstGuardFocusId = issues[0]?.focusId;
    listEl.innerHTML = issues
      .map((i) => `<li class="${i.kind === 'err' ? 'err' : ''}">${esc(i.message)}</li>`)
      .join('');
    modal.hidden = false;
  }

  function printVectorPdf() {
    showAlert(null);
    document.documentElement.classList.add('cm-printing-html');
    document.body.classList.add('cm-printing');
    window.print();
    setTimeout(() => {
      document.documentElement.classList.remove('cm-printing-html');
      document.body.classList.remove('cm-printing');
    }, 1000);
  }

  function syncStyleControlsUi() {
    document.querySelectorAll<HTMLElement>('#cmPaletteSeg [data-palette]').forEach((b) =>
      b.classList.toggle('on', b.dataset.palette === data.themePalette)
    );
    document.querySelectorAll<HTMLElement>('#cmFontSeg [data-font-pair]').forEach((b) =>
      b.classList.toggle('on', b.dataset.fontPair === data.fontPair)
    );
    document.querySelectorAll<HTMLElement>('#cmDensitySeg [data-density]').forEach((b) =>
      b.classList.toggle('on', b.dataset.density === data.density)
    );
    document.getElementById('cmBindingToggle')?.setAttribute('aria-pressed', String(data.bindingShift));
    document.getElementById('cmGuidesToggle')?.setAttribute('aria-pressed', String(data.showGuides));
    document.getElementById('cmBatchModeToggle')?.setAttribute('aria-pressed', String(data.customBatchMode));

    const segEl = document.getElementById('cmTypeSeg');
    if (segEl) {
      segEl.querySelectorAll<HTMLButtonElement>('[data-cover-type]').forEach((b) =>
        b.classList.toggle('on', b.dataset.coverType === data.coverType)
      );
    }
  }

  function syncCustomBatchFieldCopy() {
    const placeholders: Record<string, string> = data.customBatchMode
      ? {
          'cm-course-name': 'Enter course name',
          'cm-course-code': 'Enter course code',
          'cm-student-name': 'Enter student name',
          'cm-reg-no': 'Enter registration no.',
          'cm-teacher-name': 'Enter course teacher name',
          'cm-teacher-dept': 'Enter department name',
          'cm-coteacher-name': 'Enter co-instructor name',
        }
      : {
          'cm-course-name': 'Select or search course name',
          'cm-course-code': 'Select or search code',
          'cm-student-name': 'Search student name or Reg. No.',
          'cm-reg-no': 'Search Reg. No.',
          'cm-teacher-name': 'Select or search GEB teacher',
          'cm-teacher-dept': 'Department of Genetic Engineering and Biotechnology',
          'cm-coteacher-name': 'Select or type co-instructor name',
        };
    Object.entries(placeholders).forEach(([id, ph]) => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el) el.placeholder = ph;
    });
  }

  function toggleBatchMode(next: boolean) {
    data.customBatchMode = next;
    if (!next) {
      data.session = FIXED_META.session;
      data.studentSession = FIXED_META.studentSession;
      data.semester = FIXED_META.semester;
      data.department = FIXED_META.department;
      data.universityName = FIXED_META.universityName;
      if (!data.teacherDepartment.trim()) data.teacherDepartment = DEFAULT_DATA.teacherDepartment;
      if (!data.coTeacherDepartment.trim()) data.coTeacherDepartment = DEFAULT_DATA.coTeacherDepartment;
    } else {
      if (data.session === FIXED_META.session) data.session = '';
      if (data.studentSession === FIXED_META.studentSession) data.studentSession = '';
      if (data.semester === FIXED_META.semester) data.semester = '';
      if (data.department === FIXED_META.department) data.department = '';
      if (data.universityName === FIXED_META.universityName) data.universityName = '';
      if (data.teacherDepartment === DEFAULT_DATA.teacherDepartment) data.teacherDepartment = '';
      if (data.coTeacherDepartment === DEFAULT_DATA.coTeacherDepartment) data.coTeacherDepartment = '';
      if (STUDENTS.some((s) => s.name === data.studentName || s.regNo === data.registrationNo)) {
        data.studentName = '';
        data.registrationNo = '';
        (['cm-student-name', 'cm-reg-no'] as const).forEach((id) => {
          const el = document.getElementById(id) as HTMLInputElement | null;
          if (el) { el.value = ''; syncComboClearBtn(id); }
        });
      }
      if (COURSES.some((c) => c.title === data.courseName || c.code === data.courseCode)) {
        data.courseName = '';
        data.courseCode = '';
        (['cm-course-name', 'cm-course-code'] as const).forEach((id) => {
          const el = document.getElementById(id) as HTMLInputElement | null;
          if (el) { el.value = ''; syncComboClearBtn(id); }
        });
      }
      if (TEACHERS.some((t) => t.name === data.teacherName)) {
        data.teacherName = '';
        const el = document.getElementById('cm-teacher-name') as HTMLInputElement | null;
        if (el) { el.value = ''; syncComboClearBtn('cm-teacher-name'); }
      }
      if (TEACHERS.some((t) => t.name === data.coTeacherName)) {
        data.coTeacherName = '';
        const el = document.getElementById('cm-coteacher-name') as HTMLInputElement | null;
        if (el) { el.value = ''; syncComboClearBtn('cm-coteacher-name'); }
      }
    }

    const tDeptInput = document.getElementById('cm-teacher-dept') as HTMLInputElement | null;
    if (tDeptInput) tDeptInput.value = data.teacherDepartment;
    const coDeptInput = document.getElementById('cm-coteacher-dept') as HTMLInputElement | null;
    if (coDeptInput) coDeptInput.value = data.coTeacherDepartment;

    const sessSlot = document.getElementById('cmSessionSlot');
    const stuSlot = document.getElementById('cmStudentMetaSlot');
    const univSlot = document.getElementById('cmUnivSlot');
    if (sessSlot) sessSlot.innerHTML = renderSessionField();
    if (stuSlot) stuSlot.innerHTML = renderStudentMetaFields();
    if (univSlot) univSlot.innerHTML = renderUniversityField();
    bindCustomBatchInputs();
    syncCustomBatchFieldCopy();
    syncAllComboStates();
    syncStyleControlsUi();
    refreshAllPreviews();
  }

  function syncLogoUi() {
    const thumb = document.getElementById('cmLogoThumb');
    const uploadBtn = document.getElementById('cmLogoUploadBtn');
    const removeBtn = document.getElementById('cmLogoRemoveBtn');
    const modeWrap = document.getElementById('cmLogoModeWrap');
    if (thumb) {
      thumb.hidden = !data.customLogoDataUrl;
      thumb.innerHTML = data.customLogoDataUrl ? `<img src="${esc(data.customLogoDataUrl)}" alt="Custom logo">` : '';
    }
    if (uploadBtn) uploadBtn.textContent = data.customLogoDataUrl ? 'Change Logo' : 'Upload Logo (PNG / JPG)';
    if (removeBtn) removeBtn.hidden = !data.customLogoDataUrl;
    if (modeWrap) modeWrap.hidden = !data.customLogoDataUrl;
    document.querySelectorAll<HTMLElement>('#cmLogoModeSeg [data-logo-mode]').forEach((b) =>
      b.classList.toggle('on', b.dataset.logoMode === data.customLogoMode)
    );
  }

  function syncPwaTopbar() {
    const pwa = (window as any).__gebPwa;
    const installBtn = document.getElementById('cmPwaInstallBtn');
    const offEl = document.getElementById('cmTopOfflineNote');
    if (offEl) offEl.hidden = navigator.onLine;
    if (installBtn && pwa) {
      const show = !pwa.isInstalled() && (pwa.canInstall() || pwa.isIOS());
      installBtn.hidden = !show;
    }
  }

  window.addEventListener('beforeprint', () => {
    const sec = document.getElementById('covermaker');
    if (sec && !sec.hidden) {
      document.documentElement.classList.add('cm-printing-html');
      document.body.classList.add('cm-printing');
    }
  });
  window.addEventListener('afterprint', () => {
    document.documentElement.classList.remove('cm-printing-html');
    document.body.classList.remove('cm-printing');
  });

  // Wire initial listeners
  bindStaticCombos();
  bindCustomBatchInputs();
  bindDynamicTypeFields();

  const tDeptEl = document.getElementById('cm-teacher-dept') as HTMLInputElement | null;
  if (tDeptEl) {
    tDeptEl.addEventListener('input', () => {
      data.teacherDepartment = tDeptEl.value;
      refreshAllPreviews();
    });
  }

  const coDeptEl = document.getElementById('cm-coteacher-dept') as HTMLInputElement | null;
  if (coDeptEl) {
    coDeptEl.addEventListener('input', () => {
      data.coTeacherDepartment = coDeptEl.value;
      refreshAllPreviews();
    });
  }

  document.getElementById('cmBatchModeToggle')?.addEventListener('click', () => {
    toggleBatchMode(!data.customBatchMode);
  });

  document.getElementById('cmToggleCoTeacher')?.addEventListener('click', () => {
    data.hasCoTeacher = !data.hasCoTeacher;
    const box = document.getElementById('cmCoTeacherBox');
    const btn = document.getElementById('cmToggleCoTeacher');
    if (box) box.hidden = !data.hasCoTeacher;
    if (btn) btn.textContent = data.hasCoTeacher ? '− Remove Co-Instructor' : '+ Add Co-Instructor / Lab Instructor';
    refreshAllPreviews();
  });

  const segEl = document.getElementById('cmTypeSeg');
  if (segEl) {
    segEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-cover-type]');
      if (!btn) return;
      const next = btn.dataset.coverType as CoverType;
      if (next === data.coverType) return;
      data.coverType = next;
      syncStyleControlsUi();
      const dyn = document.getElementById('cmTypeFields');
      if (dyn) {
        dyn.innerHTML = renderTypeFields();
        bindDynamicTypeFields();
      }
      refreshAllPreviews();
    });
  }

  // Logo Upload & Placement
  const logoInput = document.getElementById('cmLogoInput') as HTMLInputElement | null;
  document.getElementById('cmLogoUploadBtn')?.addEventListener('click', () => logoInput?.click());
  logoInput?.addEventListener('change', async () => {
    const file = logoInput.files?.[0];
    if (!file) return;
    try {
      data.customLogoDataUrl = await processCustomLogoFile(file);
      syncLogoUi();
      refreshAllPreviews();
      (window as any).__gebToast?.('লোগো আপলোড হয়েছে');
    } catch {
      showAlert('Could not read the selected logo image. Please try another PNG or JPG file.');
    } finally {
      logoInput.value = '';
    }
  });
  document.getElementById('cmLogoRemoveBtn')?.addEventListener('click', () => {
    data.customLogoDataUrl = '';
    syncLogoUi();
    refreshAllPreviews();
  });
  document.getElementById('cmLogoModeSeg')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-logo-mode]');
    if (!btn) return;
    data.customLogoMode = btn.dataset.logoMode as CustomLogoMode;
    syncLogoUi();
    refreshAllPreviews();
  });

  // Style Toolbar: Palette, Font, Density, Binding, Guidelines, Presets
  document.getElementById('cmPaletteSeg')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-palette]');
    if (!btn) return;
    data.themePalette = btn.dataset.palette as ThemePaletteId;
    syncStyleControlsUi();
    refreshAllPreviews();
  });
  document.getElementById('cmFontSeg')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-font-pair]');
    if (!btn) return;
    data.fontPair = btn.dataset.fontPair as FontPairId;
    syncStyleControlsUi();
    refreshAllPreviews();
  });
  document.getElementById('cmDensitySeg')?.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-density]');
    if (!btn) return;
    data.density = btn.dataset.density as DensityId;
    syncStyleControlsUi();
    refreshAllPreviews();
  });
  document.getElementById('cmBindingToggle')?.addEventListener('click', () => {
    data.bindingShift = !data.bindingShift;
    if (data.bindingShift) data.showGuides = true;
    syncStyleControlsUi();
    refreshAllPreviews();
  });
  document.getElementById('cmGuidesToggle')?.addEventListener('click', () => {
    data.showGuides = !data.showGuides;
    syncStyleControlsUi();
    refreshAllPreviews();
  });

  // Design selection & smooth scroll
  mount.addEventListener('click', (e) => {
    const scrollBtn = (e.target as HTMLElement).closest<HTMLElement>('[data-cm-scroll]');
    if (scrollBtn && scrollBtn.dataset.cmScroll) {
      document.getElementById(scrollBtn.dataset.cmScroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const pick = (e.target as HTMLElement).closest<HTMLElement>('[data-pick-design]');
    if (pick && pick.dataset.pickDesign) {
      data.designId = pick.dataset.pickDesign;
      refreshAllPreviews();
    }
  });

  const zoomGrp = document.getElementById('cmZoomGrp');
  if (zoomGrp) {
    zoomGrp.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-zoom]');
      if (!btn) return;
      const v = btn.dataset.zoom;
      zoomMode = v === 'fit' ? 'fit' : v === '0.75' ? 0.75 : 0.95;
      zoomGrp.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === btn));
      updateExportScale();
    });
  }

  const matBtn = document.getElementById('cmMatToggle');
  const stageEl = document.getElementById('cmExportStage');
  if (matBtn && stageEl) {
    matBtn.addEventListener('click', () => {
      darkMat = !darkMat;
      stageEl.classList.toggle('cm-stage-dark', darkMat);
      stageEl.classList.toggle('cm-stage-grid', !darkMat);
      matBtn.textContent = darkMat ? 'Light Mat' : 'Dark Mat';
      updateExportScale();
    });
  }

  document.getElementById('cmClearBtn')?.addEventListener('click', () => {
    data = { ...DEFAULT_DATA };
    (['cm-course-name', 'cm-course-code', 'cm-student-name', 'cm-reg-no', 'cm-group', 'cm-teacher-name', 'cm-coteacher-name'] as const).forEach((id) => {
      const el = document.getElementById(id) as HTMLInputElement | null;
      if (el) { el.value = ''; syncComboClearBtn(id); }
    });
    const desIn = document.getElementById('cm-teacher-designation') as HTMLInputElement | null;
    if (desIn) { desIn.value = DEFAULT_DATA.teacherDesignation; syncComboClearBtn('cm-teacher-designation'); }
    const coDesIn = document.getElementById('cm-coteacher-designation') as HTMLInputElement | null;
    if (coDesIn) { coDesIn.value = DEFAULT_DATA.coTeacherDesignation; syncComboClearBtn('cm-coteacher-designation'); }
    if (tDeptEl) tDeptEl.value = DEFAULT_DATA.teacherDepartment;
    if (coDeptEl) coDeptEl.value = DEFAULT_DATA.coTeacherDepartment;

    const coBox = document.getElementById('cmCoTeacherBox');
    const coBtn = document.getElementById('cmToggleCoTeacher');
    if (coBox) coBox.hidden = true;
    if (coBtn) coBtn.textContent = '+ Add Co-Instructor / Lab Instructor';

    toggleBatchMode(false);
    syncLogoUi();
    const dyn = document.getElementById('cmTypeFields');
    if (dyn) {
      dyn.innerHTML = renderTypeFields();
      bindDynamicTypeFields();
    }
    refreshAllPreviews();
    (window as any).__gebToast?.('ফিল্ড রিসেট করা হয়েছে');
  });

  // Mistake Guard modal actions
  const guardModal = document.getElementById('cmGuardModal');
  document.getElementById('cmGuardFixBtn')?.addEventListener('click', () => {
    if (guardModal) guardModal.hidden = true;
    pendingGuardAction = null;
    if (firstGuardFocusId) {
      const el = document.getElementById(firstGuardFocusId) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => el.focus(), 250);
      }
    }
  });
  document.getElementById('cmGuardProceedBtn')?.addEventListener('click', () => {
    if (guardModal) guardModal.hidden = true;
    const act = pendingGuardAction;
    pendingGuardAction = null;
    if (act) act();
  });

  // PWA offline / install sync
  document.getElementById('cmPwaInstallBtn')?.addEventListener('click', () => {
    (window as any).__gebPwa?.promptInstall?.();
  });
  window.addEventListener('geb-pwa-change', syncPwaTopbar);
  window.addEventListener('online', syncPwaTopbar);
  window.addEventListener('offline', syncPwaTopbar);
  syncPwaTopbar();

  document.getElementById('cmAlertDismiss')?.addEventListener('click', () => showAlert(null));
  document.getElementById('cmPdfBtn')?.addEventListener('click', () => runWithMistakeGuard(executePdfDownload));
  document.getElementById('cmPngBtn')?.addEventListener('click', () => runWithMistakeGuard(executePngDownload));
  document.getElementById('cmPrintBtn')?.addEventListener('click', printVectorPdf);

  if (stageEl && typeof ResizeObserver !== 'undefined') {
    let roRaf = 0;
    const applyWidth = () => {
      roRaf = 0;
      const w = stageEl.clientWidth;
      if (w > 0) {
        const nextFit = Math.max(260, Math.min(w - 40, 740));
        if (nextFit !== fitWidth) {
          fitWidth = nextFit;
          updateExportScale();
        }
      }
    };
    const ro = new ResizeObserver(() => {
      if (roRaf) cancelAnimationFrame(roRaf);
      roRaf = requestAnimationFrame(applyWidth);
    });
    ro.observe(stageEl);
    applyWidth();
  }

  refreshAllPreviews();
  ensureCrestLoaded().then(() => refreshAllPreviews());
}

const w = window as any;
w.GEBReady = w.GEBReady || [];
w.GEBReady.push(() => {
  initCoverMaker();
});
