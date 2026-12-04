window.startApp=function(D){
'use strict';
let PAPERS=D.papers||[], TOPICS=[];
const CURRICULUM=D.curriculum, COURSE_DETAILS=D.details, PROGRAM=D.program, CM=D.subjects;
const LS={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const fmt=n=>Number.isInteger(n)?String(n):(Math.round(n*100)/100).toString();
const YN=['১ম','২য়','৩য়','৪র্থ'];
const SET=D.settings||{};
if(SET.siteName){document.title=SET.siteName+' — SUST ৩৬তম ব্যাচ, জেনেটিক ইঞ্জিনিয়ারিং ও বায়োটেকনোলজি';const bs=document.querySelector('.brand span');if(bs&&SET.shortName)bs.textContent=SET.shortName;const ft=document.querySelector('footer .wrap>b');if(ft)ft.textContent=SET.siteName;}

/* ---------- কোর্স মেটা ---------- */


/* ---------- প্রশ্ন পার্স ---------- */
function marksVal(m){ if(m==null) return 0; const s=String(m); if(s.includes('=')) return parseFloat(s.split('=').pop())||0; return parseFloat(s)||0; }
function parseQ(str){
  const mk=side=>side.split(' | ').map((p,i)=>{
    let t=p.trim(), m=null, l=String.fromCharCode(97+i);
    const mm=t.match(/\s*\[([^\]]*)\]\s*$/); if(mm){m=mm[1]; t=t.slice(0,mm.index).trim();}
    const op=t.match(/^\(only part ([a-z])\)\s*/i); if(op){l=op[1].toLowerCase(); t=t.slice(op[0].length);}
    return {l,t,m,mv:marksVal(m)};
  });
  const sides=str.split(' // ');
  return {main:mk(sides[0]),alt:sides[1]?mk(sides[1]):null};
}
const cmOf=id=>CM[id]||{n:id,c:'#0F766E'};
const allParts=q=>[...q.main,...(q.alt||[])];
const qMarks=q=>q.main.reduce((a,x)=>a+x.mv,0);
const STOP=new Set('the and for with that this are what how from into their have has write briefly discuss describe explain mention state show give list your you can which does between about each these those using used any its not also then than'.split(' '));
const toks=t=>new Set((t.toLowerCase().match(/[a-z][a-z0-9]{2,}/g)||[]).filter(w=>!STOP.has(w)));
function rebuildPapersAndTopics(srcD){
  D = srcD;
  PAPERS = D.papers || [];
  PAPERS.forEach((p,i)=>{
    p.ix=i; p.qs=(Array.isArray(p.q)?p.q:[]).map(parseQ);
    p.title = p.t==='F' ? 'Final '+p.y : (p.l||'Term Test');
    p.yl = p.y>0 ? String(p.y) : 'সাল উল্লেখ নেই';
  });
  const byCourse={};
  PAPERS.forEach(p=>p.qs.forEach((q)=>allParts(q).forEach(pt=>{
    pt.tk=toks(pt.t); pt.rep=[];
    (byCourse[p.c]=byCourse[p.c]||[]).push({p,pt});
  })));
  Object.values(byCourse).forEach(list=>{
    for(let i=0;i<list.length;i++){
      const a=list[i];
      for(let j=i+1;j<list.length;j++){
        const b=list[j]; if(a.p.ix===b.p.ix) continue;
        const A=a.pt.tk,B=b.pt.tk; if(A.size<2||B.size<2) continue;
        let inter=0; A.forEach(w=>{if(B.has(w))inter++;});
        const uni=A.size+B.size-inter, jac=inter/uni;
        const small=A.size<4||B.size<4;
        if((small&&jac===1)||(!small&&jac>=0.6)){
          if(!a.pt.rep.some(r=>r.pid===b.p.ix)) a.pt.rep.push({pid:b.p.ix,y:b.p.y,t:b.p.title});
          if(!b.pt.rep.some(r=>r.pid===a.p.ix)) b.pt.rep.push({pid:a.p.ix,y:a.p.y,t:a.p.title});
        }
      }
    }
  });
  TOPICS=(D.topics||[]).map(t=>({l:t.l,c:t.c,re:new RegExp(t.re,'i')}));
  TOPICS.forEach((tp,i)=>{
    tp.id=i; tp.papers=new Set();
    PAPERS.forEach(p=>{
      if(!tp.c.includes(p.c)) return;
      if(p.qs.some(q=>allParts(q).some(pt=>tp.re.test(pt.t)))) tp.papers.add(p.ix);
    });
    tp.years=[...new Set([...tp.papers].map(id=>PAPERS[id].y).filter(Boolean))].sort();
    tp.n=tp.papers.size;
  });
}
rebuildPapersAndTopics(D);
const topicsFor=c=>TOPICS.filter(t=>t.c.includes(c)&&t.n>0).sort((a,b)=>b.n-a.n);

/* ---------- স্টেট ---------- */
const state={year:1,sem:2,sylQ:'',sylCat:'all',hotCourse:'all',f:{course:'all',year:'all',type:'all',topic:'all',q:'',star:false},stars:new Set(LS.get('geb_stars',[])),open:true,gpa:{sem:0,grades:LS.get('geb_grades',{}),saved:LS.get('geb_saved',[]),target:LS.get('geb_gpa_target',{cgpa:'3.50',nextCr:''})}};
const byCode={}; CURRICULUM.forEach(s=>s.courses.forEach(c=>{c.s=s;byCode[c.code]=c;}));
const bankCount=id=>PAPERS.filter(p=>p.c===id).length;
const toast=(m)=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),1800);};

/* ---------- থিম ---------- */
const root=document.documentElement;
function setTheme(t,keep){
  root.setAttribute('data-theme',t); if(!keep) LS.set('geb_theme',t);
  $('#themeIco').innerHTML = t==='dark'
    ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
    : '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>';
}
setTheme(LS.get('geb_theme','light'),true);
$('#themeBtn').onclick=()=>setTheme(root.getAttribute('data-theme')==='dark'?'light':'dark');

/* ---------- সিলেবাস (গ্লোবাল সার্চ, ফিল্টার ও বিস্তারিত) ---------- */
function ensureSylTools(){
  const grid=$('#semGrid'); if(!grid||$('#sylTools')) return;
  const bar=document.createElement('div');
  bar.id='sylTools';
  bar.className='syl-tools';
  bar.innerHTML=`<div class="syl-bar">
      <input class="fld syl-q" id="sylQ" type="search" placeholder="সব সেমিস্টার থেকে কোর্স কোড, নাম বা টপিক খুঁজুন…" aria-label="সিলেবাসে খুঁজুন">
      <div class="rt-seg" role="group" aria-label="কোর্স ধরন ফিল্টার">
        <button type="button" data-syl-cat="all" aria-pressed="true">সব</button>
        <button type="button" data-syl-cat="Core" aria-pressed="false">Core</button>
        <button type="button" data-syl-cat="GED" aria-pressed="false">GED</button>
        <button type="button" data-syl-cat="lab" aria-pressed="false">ল্যাব</button>
      </div>
    </div>
    <div class="syl-stats" id="sylStats"></div>`;
  grid.parentNode.insertBefore(bar,grid);
  $('#sylQ').addEventListener('input',e=>{state.sylQ=e.target.value;renderSyllabus();});
  bar.addEventListener('click',e=>{
    const b=e.target.closest('[data-syl-cat]'); if(!b) return;
    state.sylCat=b.dataset.sylCat;
    bar.querySelectorAll('[data-syl-cat]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    renderSyllabus();
  });
}
function matchSylFilter(c){
  if(state.sylCat==='Core'&&c.cat!=='Core') return false;
  if(state.sylCat==='GED'&&c.cat==='Core') return false;
  if(state.sylCat==='lab'&&!c.lab) return false;
  return true;
}
function courseRowHtml(c,showSem){
  const det=COURSE_DETAILS[c.code]||(c.id&&COURSE_DETAILS[c.id]);
  return `<button class="crow ${c.lab?'lab':''}" data-code="${esc(c.code)}"><span><span class="code">${esc(c.code)}${showSem&&c.s?' · '+esc(c.s.name):''}</span><span class="ttl">${esc(c.title)}</span>
    <span class="meta"><span class="chip gray">${c.cat==='Core'?'Core':'GED'}</span><span class="chip gray">${bn(c.th)}+${bn(c.lab)} ঘণ্টা</span>${det?'<span class="chip">সিলেবাস আছে</span>':''}</span></span>
    <span class="cr">${bn(fmt(c.cr))}<small>ক্রেডিট</small></span></button>`;
}
function semCard(sem){
  const list=sem.courses.filter(matchSylFilter);
  const cr=sem.courses.reduce((a,c)=>a+c.cr,0), th=sem.courses.reduce((a,c)=>a+c.th,0), lb=sem.courses.reduce((a,c)=>a+c.lab,0);
  const rows=list.length?list.map(c=>courseRowHtml(c,false)).join(''):'<div class="miss" style="margin:14px">এই ফিল্টারে কোনো কোর্স পাওয়া যায়নি।</div>';
  return `<article class="sem" id="sem-${sem.y}-${sem.s}"><header><h3>${sem.name}</h3><div class="chips"><span class="chip">${bn(fmt(cr))} ক্রেডিট</span><span class="chip gray">থিওরি ${bn(th)} ঘণ্টা</span><span class="chip gray">ল্যাব ${bn(lb)} ঘণ্টা</span></div></header>${rows}</article>`;
}
function renderSyllabus(){
  ensureSylTools();
  const pick=$('#semPick');
  if(!pick.options.length) pick.innerHTML=CURRICULUM.map(s=>`<option value="${s.y}-${s.s}">${s.name}</option>`).join('');
  pick.value=state.year+'-'+state.sem;
  const sem=CURRICULUM.find(s=>s.y===state.year&&s.s===state.sem)||CURRICULUM[0];
  const stats=$('#sylStats');
  const q=state.sylQ.trim().toLowerCase();

  if(q){
    const matches=[];
    CURRICULUM.forEach(s=>s.courses.forEach(c=>{
      if(!matchSylFilter(c)) return;
      const det=COURSE_DETAILS[c.code]||(c.id&&COURSE_DETAILS[c.id]);
      const hay=(c.code+' '+c.title+' '+(det?det.rationale+' '+(det.contents||[]).map(x=>x.h+' '+x.t).join(' '):'')).toLowerCase();
      if(hay.includes(q)) matches.push(c);
    }));
    if(stats) stats.innerHTML=`<span>সব সেমিস্টার জুড়ে সার্চ ফলাফল</span><span>${bn(matches.length)}টি কোর্স পাওয়া গেছে</span>`;
    $('#semGrid').innerHTML=matches.length
      ? `<article class="sem"><header><h3>সার্চ ফলাফল (সকল সেমিস্টার)</h3><div class="chips"><span class="chip">${bn(matches.length)}টি কোর্স</span></div></header>${matches.map(c=>courseRowHtml(c,true)).join('')}</article>`
      : '<div class="empty-state"><b>কোনো কোর্স মেলেনি</b><span>অন্য কোড, কোর্সের নাম বা বিষয়বস্তু দিয়ে খুঁজুন।</span></div>';
    return;
  }

  if(sem&&stats){
    const coreCr=sem.courses.filter(c=>c.cat==='Core').reduce((a,c)=>a+c.cr,0);
    const gedCr=sem.courses.filter(c=>c.cat!=='Core').reduce((a,c)=>a+c.cr,0);
    const detCount=sem.courses.filter(c=>COURSE_DETAILS[c.code]||(c.id&&COURSE_DETAILS[c.id])).length;
    stats.innerHTML=`<span>${esc(sem.name)}: Core ${bn(fmt(coreCr))} + GED ${bn(fmt(gedCr))} ক্রেডিট</span><span>বিস্তারিত সিলেবাস: ${bn(detCount)} / ${bn(sem.courses.length)} কোর্স</span>`;
  }
  $('#semGrid').innerHTML=sem?semCard(sem):'';
}
$('#semPick').addEventListener('change',e=>{const [y,m]=e.target.value.split('-').map(Number);state.year=y;state.sem=m;renderSyllabus();});
$('#semGrid').addEventListener('click',e=>{const b=e.target.closest('.crow');if(b)openCourse(b.dataset.code,b);});

/* ---------- ড্রয়ার ---------- */
let lastFocus=null;
const DAY_BN=['রবি','সোম','মঙ্গল','বুধ','বৃহঃ'];
function openCourse(code,from){
  const c=byCode[code]; if(!c) return;
  lastFocus=from||document.activeElement;
  const d=COURSE_DETAILS[c.code]||(c.id&&COURSE_DETAILS[c.id]);
  const rtSlots=((D.routine&&D.routine.slots)||[]).filter(s=>s[3]===c.code);
  const libEntry=(D.library&&D.library[c.code])||{};
  const libCount=(libEntry.lectures||[]).length+(libEntry.slides||[]).length+(libEntry.books||[]).length+(libEntry.notes||[]).length;

  let h=`<div class="dh"><div class="row"><div><div class="code">${esc(c.code)}</div><h2 id="dTitle">${esc(c.title)}</h2></div><button class="ibtn" id="dClose" aria-label="বন্ধ করুন">বন্ধ</button></div>
   <div class="chips"><span class="chip">${bn(fmt(c.cr))} ক্রেডিট</span><span class="chip gray">${c.cat==='Core'?'Core':'GED'}</span><span class="chip gray">থিওরি ${bn(c.th)} + ল্যাব ${bn(c.lab)} ঘণ্টা</span><span class="chip gray">${c.s.name}</span></div></div><div class="db">`;
  if(rtSlots.length){
    h+=`<div class="syl-dr-bar"><span><b>সাপ্তাহিক ক্লাস:</b> ${rtSlots.map(s=>`${DAY_BN[s[0]]||''} ${bn(s[1])}–${bn(s[2])}`).join(' · ')}</span><a class="btn ghost sm" href="#library" data-dr-lib>লাইব্রেরি (${bn(libCount)}) →</a></div>`;
  } else {
    h+=`<div class="syl-dr-bar"><span><b>লাইব্রেরি রিসোর্স:</b> ${bn(libCount)}টি ফাইল</span><a class="btn ghost sm" href="#library" data-dr-lib>লাইব্রেরি খুলুন →</a></div>`;
  }
  if(d){
    h+=`<h4>কেন এই কোর্স</h4><p>${esc(d.rationale)}</p>`;
    if(d.objectives.length) h+=`<h4>কোর্সের উদ্দেশ্য</h4><ul>${d.objectives.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`;
    h+=`<h4>কোর্স কনটেন্ট</h4>`+d.contents.map(x=>`<div class="cblk"><b>${esc(x.h)}</b><span>${esc(x.t)}</span></div>`).join('');
    if(d.cos.length) h+=`<h4>শেখার ফলাফল (CO)</h4><ul>${d.cos.map((o,i)=>`<li><b>CO${i+1}</b> ${esc(o)}</li>`).join('')}</ul>`;
    if(d.refs.length) h+=`<h4>রেফারেন্স বই</h4><ul>${d.refs.map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`;
    if(d.partial) h+=`<div class="box warn">এই কোর্সের কনটেন্ট আপলোড করা PDF-এর শেষ পাতায় কেটে গেছে, তাই আংশিক।</div>`;
  } else {
    h+=`<div class="box warn">এই কোর্সের বিস্তারিত সিলেবাস আপলোড করা PDF-এ নেই। কোড, ক্রেডিট ও ঘণ্টা কারিকুলামের তালিকা থেকে নেওয়া।</div>`;
  }
  h+='</div>';
  const dr=$('#drawer'); dr.innerHTML=h; dr.classList.add('on'); dr.setAttribute('aria-hidden','false'); $('#scrim').classList.add('on'); dr.scrollTop=0;
  $('#dClose').focus();
}
function closeDrawer(){
  $('#drawer').classList.remove('on');$('#drawer').setAttribute('aria-hidden','true');
  if(!$('#pal').classList.contains('on')) $('#scrim').classList.remove('on');
  if(lastFocus&&lastFocus.focus) lastFocus.focus();
}
$('#drawer').addEventListener('click',e=>{
  if(e.target.closest('#dClose')||e.target.closest('[data-dr-lib]')) return closeDrawer();
});
$('#scrim').addEventListener('click',()=>{closeDrawer();closePal();});

/* ---------- হট টপিক ও প্রশ্নব্যাংক অপসারিত ---------- */

/* ---------- GPA ও Target CGPA প্ল্যানার ---------- */
const GR=[['A+',4.00,'80–100'],['A',3.75,'75–79'],['A−',3.50,'70–74'],['B+',3.25,'65–69'],['B',3.00,'60–64'],['B−',2.75,'55–59'],['C+',2.50,'50–54'],['C',2.25,'45–49'],['D',2.00,'40–44'],['F',0,'০–৩৯']];
function ensureGpaTools(){
  const rows=$('#gRows');
  if(rows&&!$('#gpaPresetBar')){
    const bar=document.createElement('div');
    bar.id='gpaPresetBar';
    bar.className='gpa-presets';
    bar.innerHTML=`<span class="count">দ্রুত প্রিসেট:</span>
      <button type="button" class="btn ghost sm" data-gpa-fill="0">সব A+</button>
      <button type="button" class="btn ghost sm" data-gpa-fill="1">সব A</button>
      <button type="button" class="btn ghost sm" data-gpa-fill="2">সব A−</button>
      <button type="button" class="btn ghost sm" data-gpa-fill="">খালি করুন</button>`;
    rows.parentNode.insertBefore(bar,rows);
    bar.addEventListener('click',e=>{
      const b=e.target.closest('[data-gpa-fill]'); if(!b) return;
      const sem=CURRICULUM[state.gpa.sem];
      const v=b.dataset.gpaFill===''?undefined:+b.dataset.gpaFill;
      sem.courses.forEach((_,i)=>{state.gpa.grades[sem.name+i]=v;});
      renderGpa();
    });
  }
  const scale=$('#gScale');
  if(scale&&!$('#gpaExtraMount')){
    const ex=document.createElement('div');
    ex.id='gpaExtraMount';
    ex.className='gpa-extra';
    scale.parentNode.insertBefore(ex,scale);
    ex.addEventListener('input',e=>{
      if(e.target.id==='gpaTgtVal'){state.gpa.target.cgpa=e.target.value;LS.set('geb_gpa_target',state.gpa.target);updateGpaExtra();}
      if(e.target.id==='gpaTgtCr'){state.gpa.target.nextCr=e.target.value;LS.set('geb_gpa_target',state.gpa.target);updateGpaExtra();}
    });
  }
}
function updateGpaExtra(){
  const ex=$('#gpaExtraMount'); if(!ex) return;
  const sem=CURRICULUM[state.gpa.sem];
  const semCr=sem?sem.courses.reduce((a,c)=>a+c.cr,0):19.5;
  const sv=state.gpa.saved||[];
  const tp=sv.reduce((a,x)=>a+x.pts,0), tc=sv.reduce((a,x)=>a+x.cr,0);
  const totalDegCr=162;
  const degPct=Math.min(100,Math.round((tc/totalDegCr)*100));

  const tgtVal=parseFloat(state.gpa.target.cgpa);
  const nextCr=parseFloat(state.gpa.target.nextCr)||semCr;
  let tgtMsg='লক্ষ্য CGPA ও পরবর্তী ক্রেডিট দিলে প্রয়োজনীয় SGPA দেখাবে।';
  let tgtTone='';
  if(Number.isFinite(tgtVal)&&tgtVal>0&&tgtVal<=4&&nextCr>0){
    const req=(tgtVal*(tc+nextCr)-tp)/nextCr;
    if(req<=0){
      tgtMsg='আপনার বর্তমান অর্জিত পয়েন্ট দিয়েই এই লক্ষ্য CGPA অতিক্রম করেছেন।';
      tgtTone='good';
    } else if(req>4){
      tgtMsg=`পরবর্তী ${bn(fmt(nextCr))} ক্রেডিটে ${tgtVal.toFixed(2)} ছুঁতে SGPA ${req.toFixed(2)} লাগবে (৪.০০ স্কেলে এক সেমিস্টারে সম্ভব নয় — একাধিক সেমিস্টার লাগবে)।`;
      tgtTone='warn';
    } else {
      tgtMsg=`লক্ষ্য CGPA ${tgtVal.toFixed(2)} অর্জন করতে পরবর্তী ${bn(fmt(nextCr))} ক্রেডিটে ন্যূনতম SGPA ${req.toFixed(2)} পেতে হবে।`;
      tgtTone=req>=3.75?'mid':'good';
    }
  }

  if(!ex.querySelector('#gpaTgtVal')){
    ex.innerHTML=`<div class="gpa-deg">
        <div class="frow" style="justify-content:space-between"><span>ডিগ্রি ক্রেডিট অগ্রগতি</span><b id="gpaDegTxt">${bn(fmt(tc))} / ১৬২ ক্রেডিট (${bn(degPct)}%)</b></div>
        <div class="gpa-bar-track"><div class="gpa-bar-fill" id="gpaDegBar" style="width:${degPct}%"></div></div>
      </div>
      <div class="gpa-target-box">
        <h4>লক্ষ্য CGPA ক্যালকুলেটর (Target Planner)</h4>
        <div class="gpa-tgt-grid">
          <label><span>লক্ষ্য CGPA</span><input class="fld" id="gpaTgtVal" type="number" step="0.01" min="2" max="4" value="${esc(state.gpa.target.cgpa||'3.50')}"></label>
          <label><span>আসন্ন ক্রেডিট</span><input class="fld" id="gpaTgtCr" type="number" step="0.5" min="1" max="30" placeholder="${fmt(semCr)}" value="${esc(state.gpa.target.nextCr||'')}"></label>
        </div>
        <p class="gpa-tgt-msg" id="gpaTgtMsg"></p>
      </div>`;
  }
  const degTxt=$('#gpaDegTxt'), degBar=$('#gpaDegBar'), msgEl=$('#gpaTgtMsg');
  if(degTxt) degTxt.textContent=`${bn(fmt(tc))} / ১৬২ ক্রেডিট (${bn(degPct)}%)`;
  if(degBar) degBar.style.width=degPct+'%';
  if(msgEl){ msgEl.textContent=tgtMsg; msgEl.className='gpa-tgt-msg'+(tgtTone?' '+tgtTone:''); }
}
function renderGpa(fromCloud){
  ensureGpaTools();
  const sem=CURRICULUM[state.gpa.sem];
  $('#gSem').innerHTML=CURRICULUM.map((s,i)=>`<option value="${i}" ${i===state.gpa.sem?'selected':''}>${s.name}</option>`).join('');
  $('#gRows').innerHTML=sem.courses.map((c,i)=>`<div class="grow"><div class="ct">${esc(c.title)}<small>${esc(c.code)} · ${bn(fmt(c.cr))} ক্রেডিট</small></div><select class="fld" data-i="${i}" aria-label="${esc(c.title)} গ্রেড"><option value="">গ্রেড</option>${GR.map((g,gi)=>`<option value="${gi}" ${state.gpa.grades[sem.name+i]==gi&&state.gpa.grades[sem.name+i]!==undefined?'selected':''}>${g[0]} (${g[1].toFixed(2)})</option>`).join('')}</select></div>`).join('');
  $('#gScale').innerHTML=GR.map(g=>`<span>${g[0]}: ${g[2]} → ${g[1].toFixed(2)}</span>`).join('');
  calcGpa(fromCloud);
}
function semGp(){
  const sem=CURRICULUM[state.gpa.sem]; let pts=0,cr=0;
  sem.courses.forEach((c,i)=>{const g=state.gpa.grades[sem.name+i];if(g!==undefined&&g!==''){pts+=GR[g][1]*c.cr;cr+=c.cr;}});
  return {pts,cr,sgpa:cr?pts/cr:null,all:sem.courses.every((c,i)=>state.gpa.grades[sem.name+i]!==undefined&&state.gpa.grades[sem.name+i]!=='')};
}
function calcGpa(fromCloud){
  LS.set('geb_grades',state.gpa.grades);LS.set('geb_saved',state.gpa.saved);
  const r=semGp(); $('#gS').textContent=r.sgpa===null?'–':r.sgpa.toFixed(2);
  const sv=state.gpa.saved; const tp=sv.reduce((a,x)=>a+x.pts,0), tc=sv.reduce((a,x)=>a+x.cr,0);
  $('#gC').textContent=tc?(tp/tc).toFixed(2):'–';
  $('#gSaved').innerHTML=sv.length?sv.map((x,i)=>{
    const w=Math.min(100,Math.max(4,Math.round((x.sgpa/4)*100)));
    return `<div class="sv"><div class="sv-main"><div class="sv-top"><span>${esc(x.name)} (${bn(fmt(x.cr))} ক্রে.)</span><b>${x.sgpa.toFixed(2)}</b></div><div class="gpa-bar-track sm"><div class="gpa-bar-fill" style="width:${w}%"></div></div></div><div class="frow"><button type="button" class="btn ghost sm" data-load-sem="${esc(x.name)}">দেখুন</button><button type="button" class="x" data-del="${i}" aria-label="মুছুন">×</button></div></div>`;
  }).join(''):'<p class="count" style="margin:0">এখনো কোনো সেমিস্টার সেভ করা হয়নি। গ্রেড দিয়ে “সেমিস্টার যোগ করুন” চাপুন।</p>';
  updateGpaExtra();
  if(!fromCloud){try{window.dispatchEvent(new CustomEvent('geb:gpa-updated'));}catch(_){}}
}
$('#gSem').addEventListener('change',e=>{state.gpa.sem=+e.target.value;renderGpa();});
$('#gRows').addEventListener('change',e=>{const s=e.target.closest('select[data-i]');if(!s)return;const sem=CURRICULUM[state.gpa.sem];state.gpa.grades[sem.name+s.dataset.i]=s.value===''?undefined:+s.value;calcGpa();});
$('#gAdd').onclick=()=>{const r=semGp();if(!r.cr)return toast('আগে অন্তত একটি কোর্সের গ্রেড দিন');const sem=CURRICULUM[state.gpa.sem];state.gpa.saved=state.gpa.saved.filter(x=>x.name!==sem.name);state.gpa.saved.push({name:sem.name,sgpa:r.sgpa,pts:r.pts,cr:r.cr});calcGpa();toast(r.all?'সেমিস্টার যোগ হয়েছে':'যোগ হয়েছে (কিছু কোর্সে গ্রেড দেওয়া হয়নি)');};
$('#gClr').onclick=()=>{state.gpa.saved=[];state.gpa.grades={};renderGpa();};
$('#gSaved').addEventListener('click',e=>{
  const ld=e.target.closest('[data-load-sem]');
  if(ld){const ix=CURRICULUM.findIndex(s=>s.name===ld.dataset.loadSem);if(ix>=0){state.gpa.sem=ix;renderGpa();}return;}
  const b=e.target.closest('[data-del]');if(b){state.gpa.saved.splice(+b.dataset.del,1);calcGpa();}
});

/* ---------- প্রোগ্রাম ---------- */
function renderProgram(){
  const P=PROGRAM, tot=P.credits.reduce((a,x)=>a+x[1],0);
  const cols=['#0B8F73','#2B6CB0','#7C4DDB','#B7791F','#D6336C']; let acc=0;
  const grad=P.credits.map((x,i)=>{const a=acc/tot*360;acc+=x[1];return `${cols[i]} ${a}deg ${acc/tot*360}deg`;}).join(',');
  $('#progMount').innerHTML=`
   <div class="panel wide"><h3>${esc(P.degree)}</h3><p style="margin:0 0 14px;color:var(--muted)">ডিপার্টমেন্ট অব জেনেটিক ইঞ্জিনিয়ারিং অ্যান্ড বায়োটেকনোলজি (${bn(P.est)} সাল থেকে), শাহজালাল বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়।</p>
     <div class="facts">${P.rules.map(r=>`<div class="fact"><b>${bn(r[1])}</b><span>${r[0]}</span></div>`).join('')}</div></div>
   <div class="panel"><h3>ক্রেডিট কাঠামো</h3><div class="donutw"><div class="donut" data-t="${bn(fmt(tot))}" style="background:conic-gradient(${grad})" role="img" aria-label="ক্রেডিট বণ্টন"></div><div class="leg">${P.credits.map((x,i)=>`<span><i style="background:${cols[i]}"></i>${x[0]}: ${bn(fmt(x[1]))}</span>`).join('')}</div></div></div>
   <div class="panel"><h3>ভিশন</h3><p style="margin:0;color:var(--muted)">${esc(P.vision)}</p><h3 style="margin-top:16px">মিশন</h3><ul style="margin:0;padding-left:20px;color:var(--muted)">${P.mission.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
   <div class="panel"><h3>যেসব ক্ষেত্রে দক্ষ হবেন</h3><div class="chips">${P.areas.map(a=>`<span class="chip">${esc(a)}</span>`).join('')}</div></div>
   <div class="panel"><details class="acc" open><summary>Program Educational Objectives (PEO)</summary><ul>${P.peos.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details><details class="acc"><summary>Program Learning Outcomes (PO ১–১০)</summary><ul>${P.pos.map((x,i)=>`<li><b>PO${i+1}</b> ${esc(x)}</li>`).join('')}</ul></details></div>`;
}

/* ---------- কমান্ড প্যালেট ---------- */
let palSel=0,palItems=[];
function openPal(){$('#pal').classList.add('on');$('#scrim').classList.add('on');$('#palIn').value='';buildPal('');$('#palIn').focus();}
function closePal(){$('#pal').classList.remove('on');if(!$('#drawer').classList.contains('on'))$('#scrim').classList.remove('on');}
function buildPal(q){
  q=q.trim().toLowerCase(); palItems=[];
  const codeRes=[];
  CURRICULUM.forEach(s=>s.courses.forEach(c=>{if(!q||(c.code+' '+c.title).toLowerCase().includes(q))codeRes.push(c);}));
  let h='';
  const add=(g,arr,fn)=>{if(!arr.length)return;h+=`<li class="g">${g}</li>`;arr.forEach(a=>{const o=fn(a);palItems.push(o);h+=`<li class="r" role="option" data-i="${palItems.length-1}"><span>${o.l}</span><span class="chip gray">${o.r}</span></li>`;});};
  add('কোর্স',codeRes.slice(0,q?8:5),c=>({l:esc(c.title),r:esc(c.code),go:()=>{closePal();location.hash='#syllabus';state.year=c.s.y;state.sem=c.s.s;renderSyllabus();setTimeout(()=>openCourse(c.code),200);}}));
  $('#palList').innerHTML=h||'<li class="g">কিছু পাওয়া যায়নি</li>'; palSel=0; markSel();
}
function markSel(){$$('#palList li.r').forEach((li,i)=>{li.setAttribute('aria-selected',String(i===palSel));if(i===palSel)li.scrollIntoView({block:'nearest'});});}
$('#openPal').onclick=openPal;
$('#palIn').addEventListener('input',e=>buildPal(e.target.value));
$('#palIn').addEventListener('keydown',e=>{
  const n=palItems.length;
  if(e.key==='ArrowDown'){e.preventDefault();palSel=(palSel+1)%Math.max(n,1);markSel();}
  else if(e.key==='ArrowUp'){e.preventDefault();palSel=(palSel-1+Math.max(n,1))%Math.max(n,1);markSel();}
  else if(e.key==='Enter'){e.preventDefault();if(palItems[palSel])palItems[palSel].go();}
});
$('#palList').addEventListener('click',e=>{const li=e.target.closest('li.r');if(li)palItems[+li.dataset.i].go();});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPal();}
  else if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();openPal();}
  else if(e.key==='Escape'){if($('#pal').classList.contains('on'))closePal();else if($('#drawer').classList.contains('on'))closeDrawer();}
});

/* ---------- নেভ হাইলাইট ---------- */
const secs=['syllabus','calendar','exam','community','teachers','files','gpa','program','dnacard','gallery'];
const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){$$('#navlinks a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+en.target.id));}}),{rootMargin:'-45% 0px -50% 0px'});
secs.forEach(id=>{const el=document.getElementById(id);if(el)io.observe(el);});


/* ---------- নোটিস, ফাইল, ভিজিট ---------- */
const dismissed=new Set();
let noticeCat='all', noticeAll=false;
function renderNotices(){
  const host=$('#notices'); if(!host) return;
  const live=[...D.notices].filter(n=>!dismissed.has(n.id));
  const cats=[...new Set(live.map(n=>n.cat||'সাধারণ'))];
  if(noticeCat!=='all'&&!cats.includes(noticeCat)) noticeCat='all';
  let list=live.filter(n=>noticeCat==='all'||(n.cat||'সাধারণ')===noticeCat).sort((a,b)=>(b.pinned-a.pinned)||String(b.date).localeCompare(String(a.date)));
  const total=list.length; if(!noticeAll) list=list.slice(0,4);
  const chips=cats.length>1?`<div class="ncats" role="group" aria-label="নোটিসের ক্যাটাগরি"><button class="nc" data-nc="all" aria-pressed="${noticeCat==='all'}">সব</button>${cats.map(c=>`<button class="nc" data-nc="${esc(c)}" aria-pressed="${noticeCat===c}">${esc(c)}</button>`).join('')}</div>`:'';
  host.innerHTML=live.length?`<div class="wrap">${chips}${list.map(n=>`<div class="notice ${n.type}" role="note"><span class="nb">${n.type==='new'?'নতুন':n.type==='warn'?'জরুরি':'নোটিস'}</span><span class="ncat">${esc(n.cat||'সাধারণ')}</span><span class="nt">${esc(n.text)}</span><span class="nd">${esc(n.date)}</span><button class="x" data-dis="${n.id}" aria-label="বন্ধ করুন">×</button></div>`).join('')}${total>4?`<button class="nmore" data-nmore>${noticeAll?'কম দেখুন':'আরও '+bn(total-4)+'টি নোটিস দেখুন'}</button>`:''}</div>`:'';
}
if($('#notices')) $('#notices').addEventListener('click',e=>{const b=e.target.closest('[data-dis]');if(b){dismissed.add(+b.dataset.dis);renderNotices();return;}const c=e.target.closest('[data-nc]');if(c){noticeCat=c.dataset.nc;renderNotices();return;}if(e.target.closest('[data-nmore]')){noticeAll=!noticeAll;renderNotices();}});
let resC='all';
const fsz=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
function renderResources(){
  const cs=[...new Set(D.resources.map(r=>r.c).filter(Boolean))];
  $('#resFilter').innerHTML=D.resources.length?`<button class="fc" data-c="all" aria-pressed="${resC==='all'}">সব</button>`+cs.map(c=>`<button class="fc" data-c="${c}" style="--c:${CM[c]?CM[c].c:'#888'}" aria-pressed="${resC===c}"><span class="dot"></span>${CM[c]?CM[c].n:c}</button>`).join(''):'';
  const list=D.resources.filter(r=>resC==='all'||r.c===resC);
  $('#resList').innerHTML=list.length?list.map(r=>`<a class="res" href="/uploads/${encodeURIComponent(r.file)}" target="_blank" rel="noopener"><span class="rt">${esc(r.title)}</span><span class="rm">${r.c&&CM[r.c]?`<span class="chip course" style="--c:${CM[r.c].c}">${CM[r.c].n}</span>`:''}<span class="chip gray">${esc((r.name.split('.').pop()||'').toUpperCase())}</span><span class="chip gray">${fsz(r.size)}</span><span class="chip gray">${esc(r.date)}</span></span></a>`).join(''):`<div class="miss">এখনো কোনো ফাইল যোগ হয়নি। অ্যাডমিন প্যানেল থেকে নোট, লেকচার শিট বা প্রশ্নের PDF আপলোড করলে এখানে দেখা যাবে।</div>`;
}
if($('#resFilter')) $('#resFilter').addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){resC=b.dataset.c;renderResources();}});

if($('#notices')) renderNotices(); if($('#resList')) renderResources();

/* ---------- শুরু ---------- */
function refreshDynamicSections(){
  // Hot topics and question bank sections removed
}
renderSyllabus(); renderGpa(); renderProgram();
window.__gebToast=toast;
window.__gebOpenCourse=openCourse;
window.__gebExamDeps=()=>({PAPERS,CM,esc,bn,fmt,qMarks,$,toast,QUIZ:D.quiz||[],S:D.settings});
window.__gebUpdateAppData=function(newD){
  rebuildPapersAndTopics(newD);
  refreshDynamicSections();
};
window.addEventListener('geb:gpa-sync',()=>{
  state.gpa.grades=LS.get('geb_grades',{});
  state.gpa.saved=LS.get('geb_saved',[]);
  state.gpa.target=LS.get('geb_gpa_target',{cgpa:'3.50',nextCr:''});
  renderGpa(true);
});
if(window.startCommunity) window.startCommunity(D);
if(window.GEBX) window.GEBX.start(D);
if(window.startExam) window.startExam(window.__gebExamDeps());
};
