/* data/db.json (না থাকলে seed.json) থেকে public/data.json বানায়।
   Vercel-এর মতো স্ট্যাটিক হোস্টিংয়ে সাইট এই ফাইল পড়ে। কনটেন্ট বদলালে: node build-data.js */
const fs = require('fs'), path = require('path');
const src = ['data/db.json', 'data/seed.json'].map(f => path.join(__dirname, f)).find(f => fs.existsSync(f));
const db = JSON.parse(fs.readFileSync(src, 'utf8'));
const out = {
  subjects: db.subjects, topics: db.topics || [], papers: db.papers || [], curriculum: db.curriculum, details: db.details || {}, program: db.program,
  notices: db.notices || [], routine: db.routine || null, library: db.library || {}, resources: db.resources || [], quiz: db.quiz || [], viva: [],
  gallery: db.gallery || [], virtualLabs: db.virtualLabs || [], communityLinks: db.communityLinks || [],
  funds: db.funds || {
    config: {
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
      paymentNote: 'টাকা পাঠানোর সময় রেফারেন্সে আপনার নাম ও রেজিস্ট্রেশন নম্বর উল্লেখ করুন।'
    },
    contributions: [],
    expenses: []
  },
  settings: { ...(db.settings || {}), community: { open: false } }, visits: 0, updated: new Date().toISOString()
};
fs.writeFileSync(path.join(__dirname, 'public', 'data.json'), JSON.stringify(out));
console.log('public/data.json লেখা হয়েছে, উৎস:', path.relative(__dirname, src));
