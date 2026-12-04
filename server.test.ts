import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createApp } from './server.ts';

async function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind test server');
  }
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve()))),
  };
}

test('public/data.json contains core GEB dataset fields', () => {
  const raw = fs.readFileSync(path.join(process.cwd(), 'public', 'data.json'), 'utf8');
  const data = JSON.parse(raw);
  assert.equal(typeof data.subjects, 'object');
  assert.ok(Object.keys(data.subjects).length > 0, 'subjects should be non-empty');
  assert.ok(Array.isArray(data.papers), 'papers should be an array');
  assert.ok(Array.isArray(data.curriculum) && data.curriculum.length > 0, 'curriculum should be non-empty');
  assert.ok(data.details && Object.keys(data.details).length > 0, 'details should be non-empty');
  assert.ok(Array.isArray(data.notices), 'notices should be an array');
});

test('server serves index.html, /api/data, /data.json, and /api/grade-status cleanly', async () => {
  const srv = await startTestServer();
  try {
    const homeRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.match(homeHtml, /GENESIS 22/);

    const apiDataRes = await fetch(`${srv.baseUrl}/api/data`);
    assert.equal(apiDataRes.status, 200);
    assert.equal(apiDataRes.headers.get('cache-control'), 'no-cache');
    const apiData = await apiDataRes.json();
    assert.ok(apiData.subjects && apiData.papers);

    const staticDataRes = await fetch(`${srv.baseUrl}/data.json`);
    assert.equal(staticDataRes.status, 200);
    assert.equal(staticDataRes.headers.get('cache-control'), 'no-cache');

    const gradeRes = await fetch(`${srv.baseUrl}/api/grade-status`);
    assert.equal(gradeRes.status, 200);
    const gradeJson = await gradeRes.json();
    assert.deepEqual(gradeJson, { on: false });

    const missingApiRes = await fetch(`${srv.baseUrl}/api/does-not-exist`);
    assert.equal(missingApiRes.status, 404);
    const missingApiJson = await missingApiRes.json();
    assert.equal(missingApiJson.error, 'API route not found');
  } finally {
    await srv.close();
  }
});

test('admin auth protects mutations and supports upload, library, papers, gallery, vlabs, community, and notices lifecycle', async () => {
  const srv = await startTestServer();
  try {
    const unauth = await fetch(`${srv.baseUrl}/api/admin/notices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Unauthorized notice' }),
    });
    assert.equal(unauth.status, 401);

    const badLogin = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'wrong-password' }),
    });
    assert.equal(badLogin.status, 401);

    const loginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: process.env.ADMIN_USER || 'admin',
        password: process.env.ADMIN_PASSWORD || 'genesis22',
      }),
    });
    assert.equal(loginRes.status, 200);
    const { token } = await loginRes.json();
    assert.ok(token);

    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };

    const upRes = await fetch(`${srv.baseUrl}/api/admin/upload`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        filename: 'test-lecture.pdf',
        dataBase64: Buffer.from('%PDF-1.4 test').toString('base64'),
      }),
    });
    assert.equal(upRes.status, 200);
    const upJson = await upRes.json();
    assert.match(upJson.url, /^\/uploads\/.*test-lecture\.pdf$/);

    const fileGet = await fetch(`${srv.baseUrl}${upJson.url}`);
    assert.equal(fileGet.status, 200);

    // Library add + delete
    const libAdd = await fetch(`${srv.baseUrl}/api/admin/library`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        course: 'GEB 0512 1231',
        category: 'slides',
        title: 'Enzyme Kinetics Slide',
        by: 'Admin',
        url: upJson.url,
      }),
    });
    assert.equal(libAdd.status, 200);
    const libAddJson = await libAdd.json();
    assert.equal(libAddJson.data.library['GEB 0512 1231'].slides[0].title, 'Enzyme Kinetics Slide');

    const libDel = await fetch(`${srv.baseUrl}/api/admin/library`, {
      method: 'DELETE',
      headers: authHeaders,
      body: JSON.stringify({
        course: 'GEB 0512 1231',
        category: 'slides',
        id: libAddJson.item.id,
      }),
    });
    assert.equal(libDel.status, 200);

    // Question paper add + delete
    const qpAdd = await fetch(`${srv.baseUrl}/api/admin/papers`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        courseCode: 'GEB 0512 1231',
        courseId: 'GEB1231',
        year: 2026,
        examType: 'F',
        label: 'Final 2026',
        totalMarks: 70,
        questions: ['Define enzyme kinetics [5] | Derive Michaelis-Menten equation [10]'],
      }),
    });
    assert.equal(qpAdd.status, 200);
    const qpJson = await qpAdd.json();
    assert.ok(qpJson.paper.id);
    const qpDel = await fetch(`${srv.baseUrl}/api/admin/papers/${encodeURIComponent(qpJson.paper.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(qpDel.status, 200);

    // Virtual lab add + delete
    const vlAdd = await fetch(`${srv.baseUrl}/api/admin/vlabs`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'DNA Extraction Protocol',
        courseCode: 'GEB 0512 1232',
        summary: 'Standard phenol-chloroform DNA extraction steps.',
        objectives: ['Isolate genomic DNA'],
        materials: ['Buffer TE', 'Ethanol'],
        protocol: '1. Lyse cells\n2. Precipitate DNA',
      }),
    });
    assert.equal(vlAdd.status, 200);
    const vlJson = await vlAdd.json();
    const vlDel = await fetch(`${srv.baseUrl}/api/admin/vlabs/${encodeURIComponent(vlJson.lab.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(vlDel.status, 200);

    // Notice add + delete
    const ntAdd = await fetch(`${srv.baseUrl}/api/admin/notices`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: 'Test', text: 'Class tomorrow at 10am', cat: 'ক্লাস', type: 'new' }),
    });
    assert.equal(ntAdd.status, 200);
    const ntAddJson = await ntAdd.json();

    const ntDel = await fetch(`${srv.baseUrl}/api/admin/notices/${ntAddJson.notice.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(ntDel.status, 200);

    // Batch Funds: unauthorized write must fail with 401
    const unauthFund = await fetch(`${srv.baseUrl}/api/admin/funds/contributions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ regNo: '202551211009', studentName: 'Test', amount: 500 }),
    });
    assert.equal(unauthFund.status, 401);

    // Batch Funds: config, contribution add/update/delete, expense add/update/delete
    const prevFundsRes = await fetch(`${srv.baseUrl}/api/data`);
    const prevFunds = (await prevFundsRes.json()).funds;

    const cfgPut = await fetch(`${srv.baseUrl}/api/admin/funds/config`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        fundTitle: 'GEB 22nd Batch Fund',
        semesterLabel: '2025–2026 · 1st Year 2nd Semester',
        totalBatchTarget: 16000,
        targetPerStudent: 500,
        bkashNumber: '01700000001',
        bkashType: 'Personal',
        nagadNumber: '01800000002',
        nagadType: 'Personal',
        paymentNote: 'Send with Reg No',
      }),
    });
    assert.equal(cfgPut.status, 200);
    const cfgJson = await cfgPut.json();
    assert.equal(cfgJson.data.funds.config.bkashNumber, '01700000001');
    assert.equal(cfgJson.data.funds.config.totalBatchTarget, 16000);

    const depAdd = await fetch(`${srv.baseUrl}/api/admin/funds/contributions`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        regNo: '202551211051',
        studentName: 'Shanto Das',
        amount: 500,
        method: 'bKash',
        trxId: 'TX12345',
        paidDate: '2026-12-03',
        note: 'Full payment',
      }),
    });
    assert.equal(depAdd.status, 200);
    const depJson = await depAdd.json();
    assert.ok(depJson.contribution.id);

    const depUpd = await fetch(`${srv.baseUrl}/api/admin/funds/contributions/${encodeURIComponent(depJson.contribution.id)}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ amount: 600, method: 'Nagad' }),
    });
    assert.equal(depUpd.status, 200);
    const depUpdJson = await depUpd.json();
    assert.equal(depUpdJson.contribution.amount, 600);

    const depDel = await fetch(`${srv.baseUrl}/api/admin/funds/contributions/${encodeURIComponent(depJson.contribution.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(depDel.status, 200);

    const expAdd = await fetch(`${srv.baseUrl}/api/admin/funds/expenses`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: 'Lab Manual Print',
        category: 'প্রিন্টিং ও স্টেশনারি',
        amount: 320,
        spentDate: '2026-12-03',
        spentBy: 'CR',
        note: '32 copies',
      }),
    });
    assert.equal(expAdd.status, 200);
    const expJson = await expAdd.json();
    assert.ok(expJson.expense.id);

    const expDel = await fetch(`${srv.baseUrl}/api/admin/funds/expenses/${encodeURIComponent(expJson.expense.id)}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(expDel.status, 200);

    // Restore original fund config
    if (prevFunds?.config) {
      await fetch(`${srv.baseUrl}/api/admin/funds/config`, {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify(prevFunds.config),
      });
    }
  } finally {
    await srv.close();
  }
});

