// กติกาทั้งหมดของแอป ไม่ยุ่งกับหน้าจอหรือที่เก็บข้อมูล จึงทดสอบแยกได้ (npm test)
// วันที่ทุกตัวเป็นข้อความ 'YYYY-MM-DD' ตามเวลาในเครื่องของผู้ใช้

export const COLLS = ['goals', 'habits', 'log', 'makeup', 'rest', 'diary', 'works', 'contests', 'weights', 'meta', 'todos', 'counts'];
export const EDIT_DAYS = 2;
const pad = n => String(n).padStart(2, '0');

export const todayStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const ms = s => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
export const addDays = (s, n) => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
export const diff = (a, b) => Math.round((ms(a) - ms(b)) / 864e5);
export const dow = s => (new Date(ms(s)).getUTCDay() + 6) % 7; // จันทร์ = 0
export const monthLen = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
export const ymd = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
export const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && addDays(s, 0) === s;

export const empty = () => Object.fromEntries([['v', 1], ...COLLS.map(c => [c, {}])]);

// ทุกระเบียนมี t (เวลาที่แก้ล่าสุด) เพื่อรวมข้อมูลจากมือถือกับไอแพด: อันที่แก้ทีหลังชนะ
export function put(state, coll, key, rec, now = Date.now()) {
  const old = state[coll][key];
  state[coll][key] = { ...rec, t: Math.max(now, old ? old.t + 1 : 0) };
}
export function merge(a, b) {
  const out = empty();
  for (const c of COLLS) {
    const x = a[c] || {}, y = b[c] || {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const p = x[k], q = y[k];
      out[c][k] = !p ? q : !q ? p : p.t !== q.t ? (p.t > q.t ? p : q) : JSON.stringify(p) >= JSON.stringify(q) ? p : q;
    }
  }
  return out;
}
// ข้อมูลที่นำเข้าหรือซิงก์มา ต้องมีรูปร่างถูกต้องก่อนใช้
export function clean(raw) {
  const out = empty();
  if (!raw || typeof raw !== 'object') return out;
  for (const c of COLLS) for (const [k, r] of Object.entries(raw[c] && typeof raw[c] === 'object' ? raw[c] : {})) {
    if (!r || typeof r !== 'object' || !Number.isFinite(r.t) || k === '__proto__') continue;
    if (c === 'goals' && !(isDate(r.start) && Array.isArray(r.sched) && r.sched.length && r.sched.every(s => isDate(s.from) && Array.isArray(s.days) && s.days.length === 7))) continue;
    if (c === 'todos') {
      if (typeof r.text !== 'string') continue;
      out[c][k] = { ...r, q: [0, 1, 2, 3].includes(r.q) ? r.q : 3, date: isDate(r.date) ? r.date : '', time: /^\d\d:\d\d$/.test(r.time) ? r.time : '', doneOn: isDate(r.doneOn) ? r.doneOn : '' };
      continue;
    }
    if (c === 'rest' && !isDate(r.from)) continue;
    if (c === 'counts' && !(isDate(r.date) && typeof r.name === 'string')) continue;
    out[c][k] = r;
  }
  return out;
}

export const live = (state, coll) => Object.entries(state[coll]).map(([id, r]) => ({ ...r, id })).filter(r => !r.del)
  .sort((a, b) => (a.order || 0) - (b.order || 0) || (a.id < b.id ? -1 : 1));

export const isDone = (state, id, date) => state.log[date + '|' + id]?.v === 1;
export const canEdit = (date, today) => { const a = diff(today, date); return a >= 0 && a <= EDIT_DAYS; };

export const activeRest = state => Object.entries(state.rest).map(([id, r]) => ({ ...r, id })).find(r => !r.del && !r.to);
export const isRest = (state, date, today) => Object.values(state.rest).some(r => !r.del && date >= r.from && date <= (r.to || today));

function daysOn(goal, date) {
  let hit = goal.sched[0];
  for (const s of goal.sched) if (s.from <= date) hit = s;
  return hit.days;
}
export const inSpan = (g, date) => date >= g.start && (!g.end || date <= g.end) && (!g.del || date < g.del);
export const onSchedule = (g, date) => inSpan(g, date) && !!daysOn(g, date)[dow(date)];
export const planned = (state, g, date, today) => onSchedule(g, date) && !isRest(state, date, today);
export const daysOf = g => g.sched[g.sched.length - 1].days;

// เปลี่ยนวันทำประจำ มีผลตั้งแต่วันนี้ ไม่ย้อนไปทำให้วันก่อนหน้ากลายเป็นขาด
export function withDays(goal, days, today) {
  const from = today > goal.start ? today : goal.start;
  return [...goal.sched.filter(s => s.from < from), { from, days }];
}

// ยอดชดเชย: ขาดกี่วัน ทำข้อนั้นเพิ่มเท่านั้นรอบ วันละไม่เกิน 1 รอบ
// เริ่มนับใหม่: ไม่ลบประวัติ แค่นับวันต่อเนื่องและยอดชดเชยตั้งแต่จุดที่กดเป็นต้นไป
export function resetOf(state, id) {
  const l = [state.meta.reset, id && state.meta['reset-' + id]].filter(r => r && isDate(r.from) && Number.isFinite(r.at));
  return l.sort((a, b) => b.at - a.at)[0] || null;
}
export function debt(state, g, today) {
  let owe = 0;
  const r = resetOf(state, g.id);
  for (let d = r && r.from > g.start ? r.from : g.start; d < today; d = addDays(d, 1)) {
    if (state.makeup[d + '|' + g.id]?.v === 1 && owe > 0) owe--;
    if (planned(state, g, d, today) && !isDone(state, g.id, d)) owe++;
  }
  const paidToday = owe > 0 && state.makeup[today + '|' + g.id]?.v === 1;
  return { before: owe, left: owe - (paidToday ? 1 : 0), paidToday };
}

// วันต่อเนื่อง: วันที่ขาดหรือพัก ตัวเลขหยุดค้างไว้ ไม่กลับเป็นศูนย์
export function streak(state, id, today) {
  const dates = new Set(), z = resetOf(state, id);
  for (const [k, r] of Object.entries(state.log)) {
    const [date, who] = k.split('|');
    if (r.v === 1 && date <= today && (id ? who === id : who[0] === 'g') && (!z || date > z.from || (date === z.from && r.t > z.at))) dates.add(date);
  }
  return dates.size;
}
export const lastDays = (state, g, today, n = 7) => Array.from({ length: n }, (_, i) => {
  const date = addDays(today, i - n + 1), z = resetOf(state, g.id);
  if (z && date < z.from) return { date, state: 'rest' };
  return { date, state: isDone(state, g.id, date) ? 'done' : planned(state, g, date, today) ? (date === today ? 'wait' : 'miss') : 'rest' };
});

export function dayStatus(state, today) {
  const resting = !!activeRest(state);
  const goals = live(state, 'goals').filter(g => onSchedule(g, today) || (inSpan(g, today) && (isDone(state, g.id, today) || debt(state, g, today).before)))
    .map(g => ({ ...g, today: onSchedule(g, today), done: isDone(state, g.id, today), debt: debt(state, g, today) }));
  const petals = goals.filter(g => g.today || g.done);
  const n = petals.filter(g => g.done).length;
  const unpaid = !resting && goals.some(g => g.debt.before && !g.debt.paidToday);
  return { goals, petals, n, resting, unpaid, asleep: resting || unpaid, bloom: petals.length > 0 && n === petals.length };
}

// ตารางนิสัย
export function columns(state, set, y, m) {
  const pre = m == null ? `${y}-` : ymd(y, m, 1).slice(0, 8), all = Object.entries(state[set]).map(([id, r]) => ({ ...r, id }));
  const has = id => Object.entries(state.log).some(([k, r]) => r.v === 1 && k.startsWith(pre) && k.endsWith('|' + id));
  const end = m == null ? `${y}-12-31` : ymd(y, m, monthLen(y, m));
  return all.filter(c => r_in(c, set, end, pre) || has(c.id)).sort((a, b) => (a.order || 0) - (b.order || 0) || (a.id < b.id ? -1 : 1));
}
const r_in = (c, set, end, pre) => !c.del && (set === 'habits' ? c.start <= end : c.start <= end && (!c.end || c.end >= pre + '01' || c.end.startsWith(pre)));

export function monthStat(state, set, c, y, m, today) {
  let n = 0, of = 0;
  for (let d = 1; d <= monthLen(y, m); d++) {
    const date = ymd(y, m, d);
    if (date > today) break;
    const done = isDone(state, c.id, date);
    if (done) n++;
    if (done || (set === 'goals' ? planned(state, c, date, today) : date >= c.start)) of++;
  }
  return { n, of };
}
export function fullDay(state, set, cols, date, today) {
  const due = cols.filter(c => set === 'goals' ? planned(state, c, date, today) : date >= c.start && !c.del);
  return due.length > 0 && due.every(c => isDone(state, c.id, date));
}

// งานในหน้าวันนี้: ที่เสร็จแล้วยังเห็นอยู่จนจบวัน จากนั้นอยู่ในรายการทำแล้วตามวันที่เสร็จ
const when = t => (t.date || '9999-99-99') + (t.time || '99:99');
export const openTodos = (state, today, q) => live(state, 'todos').filter(t => (q == null || t.q === q) && (!t.doneOn || t.doneOn === today))
  .sort((a, b) => !!a.doneOn - !!b.doneOn || (when(a) < when(b) ? -1 : when(a) > when(b) ? 1 : 0));
export const doneTodos = (state, date) => live(state, 'todos').filter(t => t.doneOn && (!date || t.doneOn === date)).sort((a, b) => a.doneOn > b.doneOn ? -1 : a.doneOn < b.doneOn ? 1 : b.t - a.t);

// ปฏิทิน: แต่ละวันทำอะไรไปบ้าง (งานที่ติ๊กเสร็จ เป้าหมาย และนิสัย)
export function doneMap(state) {
  const map = new Map(), day = d => { if (!map.has(d)) map.set(d, { todos: [], goals: [], habits: [] }); return map.get(d); };
  for (const t of doneTodos(state).reverse()) day(t.doneOn).todos.push(t);
  for (const [k, r] of Object.entries(state.log)) {
    const [d, id] = k.split('|'), set = id?.[0] === 'g' ? 'goals' : 'habits', x = state[set][id];
    if (r.v === 1 && x && isDate(d)) day(d)[set].push({ ...x, id });
  }
  for (const d of map.values()) for (const s of ['goals', 'habits']) d[s].sort((a, b) => (a.order || 0) - (b.order || 0));
  return map;
}
