/**
 * โมจิไดอารี: เก็บข้อมูลไว้ใน Google Drive ของคุณ และส่งอีเมลเตือนถึงตัวคุณเอง
 * วิธีติดตั้งอยู่ใน README.md หัวข้อ "เปิดอีเมลเตือนและใช้หลายเครื่อง"
 */
var FOLDER = 'mochi-diary', DATA = 'data.json';

/** กดรันครั้งเดียวตอนติดตั้ง: ขอสิทธิ์ สร้างรหัส และตั้งเวลาส่งอีเมล รันซ้ำได้ รหัสเดิมไม่เปลี่ยน */
function setup() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('TOKEN')) p.setProperty('TOKEN', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  folder_();
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'sendDue') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sendDue').timeBased().everyMinutes(15).create();
  MailApp.getRemainingDailyQuota();
  Logger.log('รหัสเชื่อมต่อของคุณ (อย่าส่งให้ใคร): ' + p.getProperty('TOKEN'));
}

/** รันเมื่อสงสัยว่ารหัสหลุด แล้วใส่รหัสใหม่ในทุกเครื่อง */
function newToken() { PropertiesService.getScriptProperties().deleteProperty('TOKEN'); setup(); }

function folder_() {
  var p = PropertiesService.getScriptProperties(), id = p.getProperty('FOLDER');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder(FOLDER);
  p.setProperty('FOLDER', f.getId());
  return f;
}
function file_(name) { var it = folder_().getFilesByName(name); return it.hasNext() ? it.next() : null; }
function readAll_() { var f = file_(DATA); return f ? JSON.parse(f.getBlob().getDataAsString('UTF-8')) : { rev: 0, data: null }; }
function writeText_(name, text) { var f = file_(name); if (f) f.setContent(text); else folder_().createFile(name, text, 'text/plain'); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var q = JSON.parse(e.postData.contents), token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || typeof q.token !== 'string' || q.token !== token) return out_({ error: 'token' });
    lock.waitLock(20000);
    return out_(handle_(q));
  } catch (x) { return out_({ error: 'สคริปต์มีปัญหา: ' + x.message }); }
  finally { lock.releaseLock(); }
}

function handle_(q) {
  if (q.action === 'ping') return { ok: true };
  if (q.action === 'pull') {
    var s = readAll_(), ids = [], it = folder_().getFiles();
    while (it.hasNext()) { var n = it.next().getName(); if (/^p[a-z0-9]+\.txt$/.test(n)) ids.push(n.slice(0, -4)); }
    return { rev: s.rev, data: s.data, photos: ids };
  }
  if (q.action === 'push') {
    var cur = readAll_();
    if (cur.rev !== q.rev) return { error: 'conflict' };
    if (!q.data || q.data.v !== 1) return { error: 'ข้อมูลไม่ถูกต้อง' };
    writeText_(DATA, JSON.stringify({ rev: cur.rev + 1, data: q.data, site: okSite_(q.site), tz: String(q.tz || '') }));
    return { rev: cur.rev + 1 };
  }
  if (q.action === 'putPhoto' || q.action === 'getPhoto') {
    if (!/^p[a-z0-9]+$/.test(q.id)) return { error: 'ชื่อรูปไม่ถูกต้อง' };
    if (q.action === 'getPhoto') { var f = file_(q.id + '.txt'); return { photo: f ? f.getBlob().getDataAsString('UTF-8') : null }; }
    if (typeof q.photo !== 'string' || q.photo.indexOf('data:image/jpeg;base64,') !== 0 || q.photo.length > 6e6) return { error: 'รูปไม่ถูกต้อง' };
    writeText_(q.id + '.txt', q.photo);
    return { ok: true };
  }
  if (q.action === 'testMail') { mail_('โมจิทักทาย อีเมลเตือนใช้ได้แล้ว', 'ต่อจากนี้โมจิจะเตือนตามเวลาที่ตั้งไว้', 'เปิดโมจิไดอารี', okSite_(q.site)); return { ok: true }; }
  return { error: 'ไม่รู้จักคำสั่งนี้' };
}
function okSite_(u) { return typeof u === 'string' && /^https:\/\/[\w.-]+(\/[\w.\/-]*)?$/.test(u) ? u : ''; }

/** ทำงานเองทุก 15 นาที */
function sendDue() {
  var s = readAll_();
  if (!s.data) return;
  var tz = s.tz || Session.getScriptTimeZone(), now = new Date(), P = PropertiesService.getScriptProperties();
  var sent = JSON.parse(P.getProperty('SENT') || '{}'), date = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), hm = Utilities.formatDate(now, tz, 'HH:mm');
  if (sent.date !== date) sent = { date: date, ids: {} };
  dueMails_(s.data, date, hm, sent.ids).forEach(function (m) {
    mail_(m.subject, m.text, m.button, s.site && s.site + '#' + m.page);
    sent.ids[m.id] = 1;
    P.setProperty('SENT', JSON.stringify(sent));
  });
}

/** เลือกว่าตอนนี้ต้องส่งอะไรบ้าง ส่งช้าได้ไม่เกิน 2 ชั่วโมงหลังเวลาที่ตั้ง */
function dueMails_(d, date, hm, sent) {
  var min = function (t) { return +t.slice(0, 2) * 60 + +t.slice(3, 5); }, now = min(hm), list = [];
  var hit = function (t) { return /^\d\d:\d\d$/.test(t) && now >= min(t) && now - min(t) < 120; };
  var resting = Object.keys(d.rest || {}).some(function (k) { var r = d.rest[k]; return !r.del && r.from <= date && (!r.to || r.to >= date); });
  Object.keys(d.todos || {}).forEach(function (id) {
    var t = d.todos[id];
    if (t.del || t.doneOn || t.date !== date || sent[id] || !hit(t.time || '')) return;
    list.push({ id: id, page: 'home', subject: 'ถึงเวลา ' + t.text, text: 'งานที่จดไว้ตอน ' + t.time + ' น. ทำเสร็จแล้วมาติ๊กกัน', button: 'เปิดงานวันนี้' });
  });
  if (resting) return hit('09:00') && !sent.rest ? list.concat([{ id: 'rest', page: 'mochi', subject: 'โมจิยังนอนอยู่', text: 'พักพอแล้วเมื่อไร มาปลุกโมจิได้เลย วันต่อเนื่องยังอยู่ครบ', button: 'ไปปลุกโมจิ' }]) : list;
  var dow = (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7;
  Object.keys(d.goals || {}).forEach(function (id) {
    var g = d.goals[id], r = g.remind;
    if (g.del || !r || !r.on || sent[id] || date < g.start || (g.end && date > g.end) || (r.until && date > r.until) || !r.days[dow] || !hit(r.time)) return;
    var plan = g.sched[0]; g.sched.forEach(function (s) { if (s.from <= date) plan = s; });
    if (!plan.days[dow]) return;
    var log = (d.log || {})[date + '|' + id];
    if (log && log.v === 1) return;
    var left = g.end ? Math.round((Date.parse(g.end) - Date.parse(date)) / 864e5) : null;
    list.push({ id: id, page: 'mochi', subject: 'ถึงเวลา ' + (g.how || g.name), text: g.name + (left === null ? '' : left ? ' เหลืออีก ' + left + ' วัน' : ' วันนี้วันสุดท้าย') + ' ทำเสร็จแล้วมาเติมกลีบให้โมจิกัน', button: 'ทำแล้ว เปิดไปเช็กเลย' });
  });
  return list;
}

function mail_(subject, text, button, site) {
  var h = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  MailApp.sendEmail({
    to: Session.getEffectiveUser().getEmail(), subject: String(subject).replace(/[\r\n]+/g, ' ').slice(0, 150), name: 'โมจิ', body: text + (site ? '\n\n' + site : ''),
    htmlBody: '<div style="max-width:440px;margin:auto;padding:28px 24px;background:#F9C3D1;border-radius:20px;color:#4A2F3A;font-family:sans-serif"><h2 style="margin:0 0 8px">' + h(subject) + '</h2><p style="font-size:16px;line-height:1.6;margin:0 0 20px">' + h(text) + '</p>' + (site ? '<a href="' + h(site) + '" style="display:block;padding:15px;border-radius:26px;background:#B02450;color:#fff;text-align:center;text-decoration:none;font-weight:bold">' + h(button) + '</a>' : '') + '</div>'
  });
}
