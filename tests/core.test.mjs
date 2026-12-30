import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as C from '../js/core.js';

const ALL = [1, 1, 1, 1, 1, 1, 1], T = '2026-12-25'; // วันศุกร์
const setup = (g = {}) => { const s = C.empty(); C.put(s, 'goals', 'g1', { name: 'เดิน', how: 'เดิน', start: '2026-12-20', end: '', sched: [{ from: '2026-12-20', days: ALL }], remind: { on: true, time: '20:00', days: ALL, until: '' }, ...g }, 1); return s; };
const done = (s, ...d) => d.forEach(x => C.put(s, 'log', x + '|g1', { v: 1 }, 1));
const pay = (s, ...d) => d.forEach(x => C.put(s, 'makeup', x + '|g1', { v: 1 }, 1));
const G = s => ({ ...s.goals.g1, id: 'g1' });

test('วันที่', () => { assert.equal(C.dow(T), 4); assert.equal(C.addDays('2026-12-31', 1), '2027-01-01'); assert.equal(C.diff('2027-02-28', T), 65); assert.equal(C.isDate('2027-02-30'), false); });
test('ขาด 2 วัน ชดเชยวันละรอบ', () => {
  const s = setup(); done(s, '2026-12-20', '2026-12-21', '2026-12-22');
  assert.deepEqual(C.debt(s, G(s), T), { before: 2, left: 2, paidToday: false });
  pay(s, T); assert.deepEqual(C.debt(s, G(s), T), { before: 2, left: 1, paidToday: true });
  done(s, T); assert.equal(C.debt(s, G(s), '2026-12-26').before, 1);
});
test('ติ๊กย้อนหลังแล้ว รอบที่ชดเชยเกินไม่ยกไปหักวันหน้า', () => {
  const s = setup(); done(s, '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'); pay(s, T);
  assert.equal(C.debt(s, G(s), T).before, 0); assert.equal(C.debt(s, G(s), '2026-12-26').before, 1);
});
test('วันนี้ยังไม่ทำ ยังไม่นับว่าขาด', () => { const s = setup({ start: T, sched: [{ from: T, days: ALL }] }); assert.equal(C.debt(s, G(s), T).before, 0); });
test('วันพักประจำและวันขอพักไม่นับว่าขาด', () => {
  const s = setup({ sched: [{ from: '2026-12-20', days: [0, 0, 0, 1, 1, 1, 1] }] }); done(s, '2026-12-20');
  assert.equal(C.debt(s, G(s), T).before, 1); // เหลือพฤหัส 24
  C.put(s, 'rest', 'r1', { from: '2026-12-24', to: '' }, 1); assert.equal(C.debt(s, G(s), T).before, 0); assert.equal(C.dayStatus(s, T).resting, true);
});
test('เปลี่ยนวันประจำไม่ย้อนหลัง', () => { const s = setup({ sched: [{ from: '2026-12-20', days: [0, 0, 0, 0, 0, 0, 1] }] }); done(s, '2026-12-20'); s.goals.g1.sched = C.withDays(s.goals.g1, ALL, T); assert.equal(C.debt(s, G(s), T).before, 0); assert.equal(C.debt(s, G(s), '2026-12-26').before, 1); });
test('วันต่อเนื่องหยุดค้าง ไม่กลับเป็นศูนย์', () => { const s = setup(); done(s, '2026-12-20', '2026-12-21', '2026-12-23'); assert.equal(C.streak(s, 'g1', T), 3); C.put(s, 'log', T + '|h1', { v: 1 }, 1); assert.equal(C.streak(s, null, T), 3); });
test('แก้ย้อนหลังได้ 2 วัน', () => { assert.equal(C.canEdit('2026-12-23', T), true); assert.equal(C.canEdit('2026-12-22', T), false); assert.equal(C.canEdit('2026-12-26', T), false); });
test('ดอกบานเมื่อครบ และหลับเมื่อค้างชดเชย', () => { const s = setup(); done(s, '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'); assert.equal(C.dayStatus(s, T).bloom, false); done(s, T); assert.equal(C.dayStatus(s, T).bloom, true); assert.equal(C.dayStatus(s, T).asleep, false); assert.equal(C.dayStatus(s, '2026-12-27').asleep, true); });
test('สรุปเดือนนับเฉพาะวันที่ต้องทำ', () => { const s = setup(); done(s, '2026-12-20', '2026-12-21'); assert.deepEqual(C.monthStat(s, 'goals', G(s), 2026, 11, T), { n: 2, of: 6 }); });
test('รวมข้อมูลสองเครื่อง อันแก้ทีหลังชนะ สลับลำดับได้ผลเท่ากัน', () => {
  const a = setup(), b = setup(); C.put(a, 'goals', 'g1', { ...a.goals.g1, name: 'ใหม่' }, 50); C.put(b, 'log', T + '|g1', { v: 1 }, 60);
  const m = C.merge(a, b); assert.equal(m.goals.g1.name, 'ใหม่'); assert.equal(m.log[T + '|g1'].v, 1); assert.deepEqual(m, C.merge(b, a));
});
test('ข้อมูลเสียถูกตัดทิ้ง', () => { const s = setup(); s.goals.bad = { t: 1, start: 'x' }; s.log.bad = null; const c = C.clean(JSON.parse(JSON.stringify(s))); assert.deepEqual(Object.keys(c.goals), ['g1']); assert.deepEqual(c.log, {}); assert.deepEqual(C.clean('x'), C.empty()); });

test('งานวันนี้: เสร็จแล้วบันทึกในวันที่ทำเสร็จ', () => {
  const s = C.empty(), add = (id, r) => C.put(s, 'todos', id, { text: id, q: 0, date: '', time: '', doneOn: '', order: 1, ...r }, 1);
  add('t1', {}); add('t2', { date: T, time: '10:00' }); add('t3', { date: T, time: '09:00' }); add('t4', { doneOn: T }); add('t5', { doneOn: '2026-12-24' }); add('t6', { q: 1 }); add('t7', { del: 1 });
  assert.deepEqual(C.openTodos(s, T, 0).map(t => t.id), ['t3', 't2', 't1', 't4']); assert.deepEqual(C.doneTodos(s).map(t => t.id), ['t4', 't5']); assert.deepEqual(C.doneTodos(s, '2026-12-24').map(t => t.id), ['t5']);
  assert.equal(C.streak(s, null, T), 0);
  s.todos.t1.q = 9; s.todos.t2.date = '<b>'; const c = C.clean(s); assert.equal(c.todos.t1.q, 3); assert.equal(c.todos.t2.date, '');
});

test('เริ่มนับใหม่: เป็น 0 ล้างยอดชดเชย ประวัติยังอยู่ และยกเลิกได้', () => {
  const s = setup(); done(s, '2026-12-20', '2026-12-21', T);
  assert.equal(C.streak(s, 'g1', T), 3); assert.equal(C.debt(s, G(s), T).before, 3);
  C.put(s, 'meta', 'reset-g1', { from: T, at: 100 }, 100);
  assert.equal(C.streak(s, 'g1', T), 0); assert.equal(C.streak(s, null, T), 3); assert.equal(C.debt(s, G(s), T).before, 0); assert.equal(C.isDone(s, 'g1', '2026-12-20'), true);
  C.put(s, 'log', '2026-12-26|g1', { v: 1 }, 200); assert.equal(C.streak(s, 'g1', '2026-12-26'), 1);
  C.put(s, 'meta', 'reset-g1', { from: '', at: 0 }, 300); assert.equal(C.streak(s, 'g1', T), 3);
  C.put(s, 'meta', 'reset', { from: T, at: 400 }, 400); assert.equal(C.streak(s, null, T), 0); assert.equal(C.streak(s, 'g1', T), 0);
  C.put(s, 'log', T + '|g1', { v: 1 }, 500); assert.equal(C.streak(s, 'g1', T), 1);
});
test('ปฏิทินรวมสิ่งที่ทำในแต่ละวัน และข้อมูลนับถอยหลังที่เสียถูกตัด', () => {
  const s = setup(); done(s, T); C.put(s, 'todos', 't1', { text: 'ก', q: 1, date: '', time: '', doneOn: T }, 1); C.put(s, 'todos', 't2', { text: 'ข', q: 1, date: T, time: '', doneOn: '' }, 1); C.put(s, 'log', T + '|gX', { v: 1 }, 1);
  const m = C.doneMap(s); assert.deepEqual([...m.keys()], [T]); assert.equal(m.get(T).todos.length, 1); assert.deepEqual(m.get(T).goals.map(g => g.id), ['g1']);
  C.put(s, 'counts', 'd1', { name: 'จบ', date: '2027-05-01' }, 1); C.put(s, 'counts', 'd2', { name: 'x', date: 'y' }, 1); assert.deepEqual(Object.keys(C.clean(s).counts), ['d1']);
});

// ---------- สคริปต์ Google (จำลองบริการของ Google) ----------
function gas() {
  const props = {}, files = {}, mails = [], logs = [];
  const file = n => ({ getName: () => n, setContent: t => { files[n] = t; }, getBlob: () => ({ getDataAsString: () => files[n] }) });
  const iter = l => ({ hasNext: () => l.length > 0, next: () => file(l.shift()) });
  const folder = { getId: () => 'F', getFilesByName: n => iter(n in files ? [n] : []), getFiles: () => iter(Object.keys(files)), createFile: (n, t) => { files[n] = t; return file(n); } };
  const tr = { timeBased: () => tr, everyMinutes: () => tr, create: () => tr };
  const ctx = { JSON, Math, Date, String, Object, Logger: { log: x => logs.push(x) }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
    Utilities: { getUuid: () => 'aaaa-bbbb', formatDate: (d, tz, f) => f === 'HH:mm' ? ctx.hm : ctx.date }, DriveApp: { createFolder: () => folder, getFolderById: () => folder }, ScriptApp: { getProjectTriggers: () => [], newTrigger: () => tr, deleteTrigger() {} },
    MailApp: { getRemainingDailyQuota: () => 100, sendEmail: m => mails.push(m) }, Session: { getEffectiveUser: () => ({ getEmail: () => 'me@example.com' }), getScriptTimeZone: () => 'Asia/Bangkok' }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'j' }, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) }, hm: '20:05', date: T };
  vm.createContext(ctx); vm.runInContext(readFileSync(new URL('../google-script/Code.gs', import.meta.url), 'utf8'), ctx); ctx.setup();
  return { ctx, props, files, mails, post: b => JSON.parse(JSON.stringify(ctx.doPost({ postData: { contents: JSON.stringify({ token: props.TOKEN, ...b }) } }))) };
}
test('สคริปต์: รหัสผิดเข้าไม่ได้', () => { const g = gas(); assert.deepEqual(g.post({ action: 'pull', token: 'x' }), { error: 'token' }); assert.deepEqual(g.post({ action: 'pull', token: undefined }), { error: 'token' }); });
test('สคริปต์: ซิงก์และกันเขียนทับ', () => {
  const g = gas(), s = setup(); assert.equal(g.post({ action: 'pull' }).rev, 0); assert.equal(g.post({ action: 'push', rev: 0, data: s, site: 'https://a.github.io/mochi-diary/' }).rev, 1);
  assert.deepEqual(g.post({ action: 'push', rev: 0, data: s }), { error: 'conflict' }); assert.deepEqual(g.post({ action: 'pull' }).data, JSON.parse(JSON.stringify(s)));
  assert.equal(g.post({ action: 'putPhoto', id: '../x', photo: 'data:image/jpeg;base64,AA' }).error, 'ชื่อรูปไม่ถูกต้อง'); g.post({ action: 'putPhoto', id: 'pabc', photo: 'data:image/jpeg;base64,AA' }); assert.deepEqual(g.post({ action: 'pull' }).photos, ['pabc']);
});
test('สคริปต์: เตือนครั้งเดียว ไม่เตือนข้อที่ทำแล้ว และเตือนตอนพัก', () => {
  const g = gas(), s = setup(); const send = d => { g.post({ action: 'push', rev: g.post({ action: 'pull' }).rev, data: d, site: 'https://a.github.io/m/' }); g.ctx.sendDue(); };
  g.ctx.hm = '19:50'; send(s); assert.equal(g.mails.length, 0);
  g.ctx.hm = '20:05'; send(s); g.ctx.sendDue(); assert.equal(g.mails.length, 1); assert.equal(g.mails[0].to, 'me@example.com');
  g.ctx.date = '2026-12-26'; C.put(s, 'log', '2026-12-26|g1', { v: 1 }); send(s); assert.equal(g.mails.length, 1);
  C.put(s, 'rest', 'r', { from: '2026-12-27', to: '' }); g.ctx.date = '2026-12-28'; g.ctx.hm = '09:10'; send(s); g.ctx.sendDue(); assert.equal(g.mails.length, 2); assert.match(g.mails[1].subject, /โมจิยังนอน/);
  g.ctx.hm = '20:05'; g.ctx.sendDue(); assert.equal(g.mails.length, 2);
});
test('สคริปต์: เตือนงานที่ใส่วันและเวลา แม้โมจิพัก และไม่เตือนงานที่เสร็จ', () => {
  const g = gas(), s = C.empty(), add = (id, r) => C.put(s, 'todos', id, { text: id, q: 0, date: T, time: '20:00', doneOn: '', ...r });
  add('t1', {}); add('t2', { doneOn: T }); add('t3', { time: '' }); add('t4', { date: '2026-12-26' }); C.put(s, 'rest', 'r', { from: T, to: '' });
  g.post({ action: 'push', rev: 0, data: s, site: 'https://a.github.io/m/' }); g.ctx.sendDue(); g.ctx.sendDue();
  assert.equal(g.mails.length, 1); assert.match(g.mails[0].subject, /t1/); assert.match(g.mails[0].htmlBody, /m\/#home"/);
});
