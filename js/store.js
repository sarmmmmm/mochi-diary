// เก็บข้อมูลในเครื่อง และซิงก์กับ Google Apps Script ของเจ้าของ (ถ้าตั้งค่าไว้)
import { empty, merge, clean, put, COLLS } from './core.js';

const KEY = 'mochi-diary', CFG = 'mochi-diary-link';
const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };

export let state = clean(read(KEY, null));
export let link = read(CFG, { url: '', token: '' });
export const sync = { status: link.url ? 'idle' : 'off', at: null, error: '' };
let listener = () => {}, timer = 0, busy = null;
export const onChange = f => { listener = f; };

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch { alert('บันทึกไม่ได้ พื้นที่ในเบราว์เซอร์เต็มหรือเปิดโหมดส่วนตัวอยู่'); return false; }
}
export function save(coll, key, rec) {
  put(state, coll, key, rec);
  persist(); listener(); later();
}
export const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// แท็บอื่นในเครื่องเดียวกันแก้ข้อมูล
addEventListener('storage', e => { if (e.key === KEY) { state = merge(state, clean(read(KEY, null))); listener(); } });

// ---------- รูป (IndexedDB) ----------
const db = new Promise((ok, no) => {
  const r = indexedDB.open(KEY, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('photos');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
db.catch(() => {});
const tx = async (mode, f) => { const s = (await db).transaction('photos', mode).objectStore('photos'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
export const putPhoto = (id, url) => tx('readwrite', s => s.put(url, id));
export async function getPhoto(id) {
  const hit = await tx('readonly', s => s.get(id));
  if (hit || !link.url) return hit;
  const r = await call('getPhoto', { id });
  if (typeof r.photo !== 'string' || !r.photo.startsWith('data:image/jpeg;base64,')) return null;
  await putPhoto(id, r.photo);
  return r.photo;
}
export async function shrink(file) {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = src; await img.decode();
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(src); }
}
const photoIds = () => Object.values(state.works).filter(w => !w.del && w.photo).map(w => w.photo);

// ---------- ซิงก์ ----------
export const validUrl = u => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u);
async function call(action, body = {}, to = link) {
  const res = await fetch(to.url, { method: 'POST', body: JSON.stringify({ action, token: to.token, ...body }) });
  if (!res.ok) throw new Error('เซิร์ฟเวอร์ตอบกลับ ' + res.status);
  let r; try { r = await res.json(); } catch { throw new Error('ลิงก์นี้ยังไม่พร้อมใช้ ตรวจว่าเลือก Who has access เป็น Anyone แล้ว'); }
  if (r.error === 'token') throw new Error('รหัสเชื่อมต่อไม่ถูกต้อง');
  if (r.error && r.error !== 'conflict') throw new Error(r.error);
  return r;
}
export async function connect(url, token) {
  await call('ping', {}, { url, token });
  link = { url, token }; localStorage.setItem(CFG, JSON.stringify(link));
  return run();
}
export function disconnect() { link = { url: '', token: '' }; localStorage.removeItem(CFG); sync.status = 'off'; listener(); }
export const testMail = () => call('testMail', { site: location.origin + location.pathname });

export function later(wait = 2500) { if (link.url) { clearTimeout(timer); timer = setTimeout(run, wait); } }
export function run() {
  if (!link.url) return Promise.resolve();
  if (busy) { later(); return busy; }
  busy = go().then(() => { Object.assign(sync, { status: 'ok', at: new Date(), error: '' }); })
    .catch(e => { Object.assign(sync, { status: 'error', error: navigator.onLine ? e.message : 'ไม่มีอินเทอร์เน็ต จะลองใหม่เอง' }); })
    .finally(() => { busy = null; listener(); });
  return busy;
}
const same = (a, b) => COLLS.every(c => { const x = a[c], y = b[c], k = Object.keys(x); return k.length === Object.keys(y).length && k.every(i => y[i] && y[i].t === x[i].t); });
async function go() {
  for (let i = 0; i < 4; i++) {
    const r = await call('pull'), remote = clean(r.data);
    state = merge(state, remote); persist();
    let have = r.photos || [];
    for (const id of photoIds()) if (!have.includes(id)) { const p = await tx('readonly', s => s.get(id)); if (p) await call('putPhoto', { id, photo: p }); }
    if (same(state, remote)) return;
    const w = await call('push', { rev: r.rev, data: state, site: location.origin + location.pathname, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
    if (!w.error) return;
  }
  throw new Error('อีกเครื่องกำลังบันทึกอยู่ จะลองใหม่เอง');
}

// ---------- สำรองข้อมูล ----------
export async function exportAll() {
  const photos = {};
  for (const id of photoIds()) { const p = await tx('readonly', s => s.get(id)); if (p) photos[id] = p; }
  return JSON.stringify({ app: KEY, state, photos });
}
export async function importAll(text) {
  const d = JSON.parse(text);
  if (d.app !== KEY) throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของโมจิ');
  for (const [id, p] of Object.entries(d.photos || {})) if (typeof p === 'string' && p.startsWith('data:image/jpeg;base64,')) await putPhoto(id, p);
  state = merge(state, clean(d.state)); persist(); listener(); later();
}
