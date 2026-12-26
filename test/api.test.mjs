// Ishlab turgan PostgreSQL va Redis kerak. Barcha jadvallar TOZALANADI,
// shu sabab alohida baza ishlatiladi: .env dagi POSTGRES_DB + "_test".
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import pg from 'pg';

if (existsSync('.env')) process.loadEnvFile('.env');
const E = process.env;
const DB_NAME = `${E.POSTGRES_DB ?? 'test_platform'}_test`;
const PORT = 3999, base = `http://localhost:${PORT}/api`;
const env = {
  ...E, NODE_ENV: 'development', PORT: String(PORT), POSTGRES_DB: DB_NAME, REDIS_DB: '15',
  JWT_SECRET: 'x'.repeat(40), ADMIN_EMAIL: 'admin@test.uz', ADMIN_PASSWORD: 'Admin12345',
  SMTP_URL: '', TELEGRAM_BOT_TOKEN: '', TELEGRAM_BOT_USERNAME: '', TELEGRAM_WEBHOOK_SECRET: 'hook', S3_BUCKET: '',
};
let server, db, log = '';
const S = {};

async function api(method, path, { token, body, raw } = {}) {
  const form = body instanceof FormData;
  const res = await fetch(base + path, {
    method, headers: { ...(token && { authorization: `Bearer ${token}` }), ...(body && !form && { 'content-type': 'application/json' }) },
    body: form ? body : body && JSON.stringify(body),
  });
  if (raw) return res;
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}
async function ok(method, path, opts) {
  const r = await api(method, path, opts);
  assert.ok(r.status < 300, `${method} ${path} -> ${r.status} ${JSON.stringify(r.body)}`);
  return r.body;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const lastCode = (to) => [...log.matchAll(new RegExp(`${to.replace('+', '\\+')}\\].*?kod[^\\d]*(\\d{6})`, 'gi'))].at(-1)?.[1];

async function student(login, name, groupId) {
  const key = login.includes('@') ? 'email' : 'phone';
  await ok('POST', '/auth/register', { body: { fullName: name, [key]: login, password: 'Parol12345', groupId } });
  await sleep(100);
  return (await ok('POST', '/auth/verify', { body: { login, code: lastCode(login) } })).accessToken;
}

before(async () => {
  db = new pg.Client({ host: E.POSTGRES_HOST, port: Number(E.POSTGRES_PORT), user: E.POSTGRES_USER, password: E.POSTGRES_PASSWORD, database: DB_NAME });
  await db.connect().catch((e) => { throw new Error(`"${DB_NAME}" bazasini yarating: ${e.message}`); });
  await db.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  for (const args of [['node_modules/typeorm/cli.js', 'migration:run', '-d', 'dist/database/data-source.js'], ['dist/database/seeds/seed.js']]) {
    const r = spawnSync('node', args, { env, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  }
  server = spawn('node', ['dist/main.js'], { env });
  server.stdout.on('data', (d) => (log += d)); server.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 100; i++) {
    if (server.exitCode !== null) break;
    if (await fetch(`${base}/health`).then((r) => r.ok, () => false)) return;
    await sleep(150);
  }
  throw new Error('Server ishga tushmadi:\n' + log);
});
after(async () => { server?.kill(); await db?.end(); if (process.env.DEBUG) console.log(log); });

test('ro‘yxatdan o‘tish, OTP, rollar', async () => {
  S.admin = (await ok('POST', '/auth/login', { body: { login: 'admin@test.uz', password: 'Admin12345' } })).accessToken;
  for (const [k, email] of [['teacher', 't1@test.uz'], ['teacher2', 't2@test.uz']]) {
    S[k + 'Id'] = (await ok('POST', '/users', { token: S.admin, body: { fullName: 'Ustoz ' + k, email, password: 'Parol12345', role: 'TEACHER' } })).id;
    S[k] = (await ok('POST', '/auth/login', { body: { login: email, password: 'Parol12345' } })).accessToken;
  }
  S.group = (await ok('POST', '/groups', { token: S.teacher, body: { name: '9-A' } })).id;
  assert.deepEqual(await ok('GET', '/groups/public'), [{ id: S.group, name: '9-A' }]);

  await ok('POST', '/auth/register', { body: { fullName: 'Ali Valiyev', email: 'Ali@Test.uz', password: 'Parol12345', groupId: S.group } });
  assert.equal((await api('POST', '/auth/login', { body: { login: 'ali@test.uz', password: 'Parol12345' } })).status, 401);
  assert.equal((await api('POST', '/auth/resend-code', { body: { login: 'ali@test.uz' } })).status, 429);
  const code = lastCode('ali@test.uz'), wrong = code === '000000' ? '000001' : '000000';
  assert.equal((await api('POST', '/auth/verify', { body: { login: 'ali@test.uz', code: wrong } })).status, 400);
  const tokens = await ok('POST', '/auth/verify', { body: { login: 'ali@test.uz', code } });
  S.ali = tokens.accessToken;
  assert.equal((await api('POST', '/auth/verify', { body: { login: 'ali@test.uz', code } })).status, 400);
  assert.equal((await api('POST', '/auth/register', { body: { fullName: 'Soxta', email: 'ali@test.uz', password: 'Parol12345' } })).status, 409);

  const next = await ok('POST', '/auth/refresh', { body: { refreshToken: tokens.refreshToken } });
  assert.equal((await api('POST', '/auth/refresh', { body: { refreshToken: tokens.refreshToken } })).status, 401);
  assert.equal((await api('POST', '/auth/refresh', { body: { refreshToken: next.refreshToken } })).status, 401, 'qayta ishlatishda barcha sessiyalar yopiladi');

  S.vali = await student('+998901234567', 'Vali', S.group);
  S.begona = await student('b@test.uz', 'Begona');
  const me = await ok('GET', '/me', { token: S.vali });
  assert.ok(me.publicId > 0 && !('passwordHash' in me) && me.group.name === '9-A');
  assert.equal((await api('GET', '/tests', { token: S.ali })).status, 403);
  assert.equal((await api('GET', '/tests')).status, 401);
  assert.equal((await api('PATCH', '/me', { token: S.ali, body: { role: 'ADMIN' } })).status, 400);
  const list = await ok('GET', '/users', { token: S.teacher });
  assert.equal(list.total, 2);
  assert.equal((await ok('GET', '/users', { token: S.teacher2 })).total, 0);
});

test('OTP 5 ta xato urinishdan keyin yopiladi', async () => {
  await ok('POST', '/auth/register', { body: { fullName: 'Brute', email: 'brute@test.uz', password: 'Parol12345' } });
  await sleep(100);
  const code = lastCode('brute@test.uz'), wrong = code === '111111' ? '111112' : '111111';
  await Promise.all(Array.from({ length: 5 }, () => api('POST', '/auth/verify', { body: { login: 'brute@test.uz', code: wrong } })));
  assert.equal((await api('POST', '/auth/verify', { body: { login: 'brute@test.uz', code } })).status, 400);
});

test('parolni tiklash', async () => {
  await ok('POST', '/auth/forgot-password', { body: { login: 'b@test.uz' } });
  await sleep(100);
  await ok('POST', '/auth/reset-password', { body: { login: 'b@test.uz', code: lastCode('b@test.uz'), password: 'YangiParol1' } });
  await ok('POST', '/auth/login', { body: { login: 'b@test.uz', password: 'YangiParol1' } });
});

test('test yaratish va nashr etish', async () => {
  const subject = await ok('POST', '/subjects', { token: S.teacher, body: { name: 'Matematika' } });
  const topic = await ok('POST', `/subjects/${subject.id}/topics`, { token: S.teacher, body: { name: 'Algebra' } });
  const t = await ok('POST', '/tests', { token: S.teacher, body: { title: 'Nazorat', subjectId: subject.id, topicId: topic.id, durationMinutes: 30 } });
  S.subject = subject.id; S.test = t.id;
  const add = (body) => api('POST', `/tests/${t.id}/questions`, { token: S.teacher, body });
  assert.equal((await add({ type: 'SINGLE', text: '?', options: [{ text: 'a', isCorrect: true }, { text: 'b', isCorrect: true }] })).status, 400);
  assert.equal((await api('POST', `/tests/${t.id}/publish`, { token: S.teacher })).status, 400);
  S.q = [
    (await add({ type: 'SINGLE', text: '$2+2$', points: 1, options: [{ text: '4', isCorrect: true }, { text: '5', isCorrect: false }], solutionText: 'Qo‘shamiz' })).body,
    (await add({ type: 'MULTIPLE', text: 'Juft sonlar', points: 2, options: [{ text: '2', isCorrect: true }, { text: '4', isCorrect: true }, { text: '3', isCorrect: false }] })).body,
    (await add({ type: 'OPEN', text: 'Poytaxt?', points: 1, acceptedAnswers: ['Toshkent'] })).body,
    (await add({ type: 'OPEN', text: 'Isbotlang', points: 4 })).body,
  ];
  await ok('PUT', `/tests/${t.id}/questions/order`, { token: S.teacher, body: { questionIds: S.q.map((q) => q.id).reverse() } });
  assert.equal((await api('PUT', `/tests/${t.id}/assignments`, { token: S.teacher2, body: { groupIds: [S.group], userIds: [] } })).status, 404);
  await ok('PUT', `/tests/${t.id}/assignments`, { token: S.teacher, body: { groupIds: [S.group], userIds: [] } });
  assert.deepEqual(await ok('GET', '/my/tests', { token: S.ali }), []);
  assert.equal((await api('PATCH', `/tests/${t.id}`, { token: S.teacher, body: { title: null } })).status, 400);
  await ok('POST', `/tests/${t.id}/publish`, { token: S.teacher });
  assert.equal((await ok('GET', '/my/tests', { token: S.ali }))[0].questionCount, 4);
  assert.deepEqual(await ok('GET', '/my/tests', { token: S.begona }), []);
  assert.equal((await api('POST', `/tests/${t.id}/attempts`, { token: S.begona })).status, 404);
  assert.equal((await ok('GET', '/notifications?unread=true', { token: S.ali })).items[0].type, 'TEST_ASSIGNED');
});

const right = (q) => ({ questionId: q.id, optionIds: q.options.filter((o) => o.isCorrect).map((o) => o.id) });

test('test ishlash: javoblar sizmaydi, natija to‘g‘ri', async () => {
  const both = await Promise.all([1, 2, 3].map(() => ok('POST', `/tests/${S.test}/attempts`, { token: S.ali })));
  assert.equal(new Set(both.map((a) => a.id)).size, 1, 'parallel boshlash bitta urinish yaratadi');
  S.attempt = both[0].id;
  assert.ok(!/isCorrect|acceptedAnswers|solution|Toshkent/i.test(JSON.stringify(both[0])));
  const [single, multi, open, essay] = S.q;
  const save = (answers, token = S.ali) => api('PUT', `/attempts/${S.attempt}/answers`, { token, body: { answers } });
  assert.equal((await save([right(single)], S.vali)).status, 404);
  assert.equal((await save([{ questionId: single.id, optionIds: single.options.map((o) => o.id) }])).status, 400);
  assert.equal((await save([{ questionId: single.id, optionIds: [multi.options[0].id] }])).status, 400);
  assert.equal((await save([right(single), { questionId: multi.id, optionIds: [multi.options[0].id] }])).status, 200);
  const resumed = await ok('GET', `/attempts/${S.attempt}`, { token: S.ali });
  assert.deepEqual(resumed.questions.find((q) => q.id === single.id).answer.optionIds, right(single).optionIds);

  // Nashrdan keyingi tahrir boshlangan urinishga ta'sir qilmaydi
  await ok('PATCH', `/questions/${open.id}`, { token: S.teacher, body: { acceptedAnswers: ['Samarqand'] } });
  const v = await ok('POST', `/attempts/${S.attempt}/violations`, { token: S.ali, body: { type: 'TAB_SWITCH' } });
  assert.equal(v.violationCount, 1);

  const answers = [{ questionId: open.id, text: ' toshkent ' }, { questionId: essay.id, text: 'Isbot...' }];
  const results = await Promise.all([1, 2].map(() => ok('POST', `/attempts/${S.attempt}/submit`, { token: S.ali, body: { answers } })));
  for (const r of results) {
    assert.equal(r.status, 'NEEDS_REVIEW');
    assert.deepEqual(r.result, { score: 2, maxScore: 8, percent: 25, passed: false, correctCount: 2, wrongCount: 1, skippedCount: 0, provisional: true });
    assert.equal(r.questions, null);
  }
  assert.equal((await save([right(multi)])).status, 409);
  assert.equal((await api('POST', `/tests/${S.test}/attempts`, { token: S.ali })).status, 403);
  const types = (await ok('GET', '/notifications', { token: S.teacher })).items.map((n) => n.type).sort();
  assert.deepEqual(types, ['NEEDS_REVIEW', 'VIOLATION']);
});

test('qo‘lda baholash va audit', async () => {
  const path = `/review/attempts/${S.attempt}`;
  assert.equal((await api('GET', path, { token: S.teacher2 })).status, 404);
  assert.equal((await ok('GET', path, { token: S.teacher })).violations.length, 1);
  assert.equal((await api('PATCH', `${path}/answers/${S.q[3].id}`, { token: S.teacher, body: { points: 5 } })).status, 400);
  const r = await ok('PATCH', `${path}/answers/${S.q[3].id}`, { token: S.teacher, body: { points: 3, comment: 'Yaxshi' } });
  assert.deepEqual([r.status, r.score, r.percent, r.passed], ['GRADED', 5, 62.5, true]);
  const audit = await ok('GET', `/audit?entity=attempt&entityId=${S.attempt}`, { token: S.admin });
  assert.equal(audit.items[0].after.points, 3);
  assert.equal(audit.items[0].before.points, null);
  assert.ok((await ok('GET', '/audit', { token: S.admin })).total > 5);
});

test('javob va yechimlarni ochish, yashirish', async () => {
  const get = () => ok('GET', `/attempts/${S.attempt}`, { token: S.ali });
  await ok('POST', `/tests/${S.test}/release`, { token: S.teacher, body: { items: ['answers'], released: true } });
  let q = (await get()).questions.find((x) => x.id === S.q[0].id);
  assert.ok(q.correctOptionIds.length === 1 && q.isCorrect && !('solution' in q));
  await ok('POST', `/tests/${S.test}/release`, { token: S.teacher, body: { items: ['solutions'], released: true } });
  q = (await get()).questions.find((x) => x.id === S.q[0].id);
  assert.equal(q.solution.text, 'Qo‘shamiz');
  await ok('PUT', `/tests/${S.test}/hidden`, { token: S.teacher, body: { hidden: true } });
  assert.equal((await get()).questions, null);
  assert.deepEqual(await ok('GET', '/my/tests', { token: S.vali }), []);
  await ok('PUT', `/tests/${S.test}/hidden`, { token: S.teacher, body: { hidden: false } });
  await ok('PATCH', `/tests/${S.test}`, { token: S.teacher, body: { scorePolicy: 'MANUAL' } });
  assert.equal((await get()).result, null);
  assert.equal((await ok('GET', '/my/attempts', { token: S.ali }))[0].result, null);
  await ok('PATCH', `/tests/${S.test}`, { token: S.teacher, body: { scorePolicy: 'AFTER_SUBMIT', maxViolations: 2 } });
});

test('qoidabuzarlik limiti testni yakunlaydi', async () => {
  const a = await ok('POST', `/tests/${S.test}/attempts`, { token: S.vali });
  await ok('POST', `/attempts/${a.id}/violations`, { token: S.vali, body: { type: 'COPY' } });
  assert.equal((await ok('POST', `/attempts/${a.id}/violations`, { token: S.vali, body: { type: 'PAGE_LEAVE' } })).finished, true);
  const r = await ok('GET', `/attempts/${a.id}`, { token: S.vali });
  assert.deepEqual([r.status, r.finishReason, r.result.skippedCount], ['GRADED', 'VIOLATIONS', 4]);
});

test('vaqt tugaganda navbat orqali avtomatik yakunlash', async () => {
  const t = await ok('POST', '/tests', { token: S.teacher, body: { title: 'Tezkor', subjectId: S.subject, durationMinutes: 10, endsAt: new Date(Date.now() + 4000), answersPolicy: 'AFTER_END' } });
  const q = await ok('POST', `/tests/${t.id}/questions`, { token: S.teacher, body: { type: 'SINGLE', text: 'x', options: [{ text: '1', isCorrect: true }, { text: '2', isCorrect: false }] } });
  await ok('PUT', `/tests/${t.id}/assignments`, { token: S.teacher, body: { groupIds: [S.group], userIds: [] } });
  await ok('POST', `/tests/${t.id}/publish`, { token: S.teacher });
  const a = await ok('POST', `/tests/${t.id}/attempts`, { token: S.ali });
  await ok('PUT', `/attempts/${a.id}/answers`, { token: S.ali, body: { answers: [right(q)] } });
  await sleep(10_500);
  const { rows: [row] } = await db.query('SELECT status, "finishReason", percent FROM attempts WHERE id = $1', [a.id]);
  assert.deepEqual(row, { status: 'GRADED', finishReason: 'TIMEOUT', percent: 100 });
  assert.equal((await api('PUT', `/attempts/${a.id}/answers`, { token: S.ali, body: { answers: [right(q)] } })).status, 409);
  assert.equal((await ok('GET', `/attempts/${a.id}`, { token: S.ali })).questions[0].isCorrect, true);
  const types = (await ok('GET', '/notifications', { token: S.ali })).items.map((n) => n.type);
  assert.ok(types.includes('LOW_TIME') && types.includes('TEST_FINISHED'));
});

test('hisobotlar va eksport', async () => {
  const s = await ok('GET', `/reports/summary?testId=${S.test}`, { token: S.teacher });
  assert.deepEqual([s.overall.participants, s.overall.avgPercent, s.overall.passRate], [2, 31.25, 50]);
  assert.equal(s.questions.length, 4);
  const rating = await ok('GET', '/reports/rating', { token: S.teacher });
  assert.deepEqual(rating.items.map((r) => [r.place, r.fullName, r.score]), [[1, 'Ali Valiyev', 6], [2, 'Vali', 0]]);
  assert.equal((await ok('GET', '/reports/results', { token: S.teacher2 })).total, 0);
  await db.query(`UPDATE users SET "fullName" = '=HYPERLINK("x")' WHERE phone IS NOT NULL`);
  const magic = { csv: '\ufeff', xlsx: 'PK', pdf: '%PDF' };
  for (const report of ['results', 'rating']) {
    for (const [format, head] of Object.entries(magic)) {
      const res = await api('GET', `/reports/export?report=${report}&format=${format}`, { token: S.teacher, raw: true });
      const buf = Buffer.from(await res.arrayBuffer());
      assert.equal(res.status, 200);
      assert.ok(buf.toString('utf8').startsWith(head), format);
      if (format === 'csv') assert.ok(buf.toString().includes(`"'=HYPERLINK(""x"")"`));
      if (process.env.KEEP) (await import('node:fs')).writeFileSync(`/tmp/${report}.${format}`, buf);
    }
  }
});

test('fayl yuklash', async () => {
  const up = (bytes, token = S.teacher) => { const f = new FormData(); f.append('file', new Blob([bytes]), 'a.png'); return api('POST', '/files', { token, body: f }); };
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  assert.match((await up(png)).body.url, /\.png$/);
  assert.equal((await up(Buffer.from('<svg onload=alert(1)>'))).status, 400);
  assert.equal((await up(png, S.ali)).status, 403);
});

test('telegram webhook va login cheklovi', async () => {
  assert.equal((await api('POST', '/telegram/webhook', { body: {} })).status, 403);
  const codes = [];
  for (let i = 0; i < 12; i++) codes.push((await api('POST', '/auth/login', { body: { login: 'x@test.uz', password: 'nope' } })).status);
  assert.deepEqual([codes[0], codes.at(-1)], [401, 429]);
});

test('Swagger hujjati va bloklash', async () => {
  const doc = await (await fetch(`http://localhost:${PORT}/docs-json`)).json();
  assert.ok(Object.keys(doc.paths).length > 40);
  assert.ok(doc.components.schemas.CreateQuestionDto.properties.acceptedAnswers);
  const me = await ok('GET', '/me', { token: S.begona });
  await ok('PATCH', `/users/${me.id}`, { token: S.admin, body: { status: 'BLOCKED' } });
  assert.equal((await api('GET', '/me', { token: S.begona })).status, 401);
  assert.ok(!/ERROR/.test(log), log.split('\n').filter((l) => /ERROR/.test(l)).join('\n'));
});
