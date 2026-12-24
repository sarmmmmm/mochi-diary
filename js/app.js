import * as C from './core.js';
import * as S from './store.js';
import { mochi, cloth, coachMochi, MOODS, mood, tick, flower, icon, envelope } from './art.js';

const app = document.getElementById('app');
const COLORS = ['#F493AD', '#9CC8EF', '#98D6AE', '#FFD768', '#CDB4EC', '#F9B98A', '#8FD9D2'], CNAME = ['ชมพู', 'ฟ้า', 'เขียว', 'เหลือง', 'ม่วง', 'ส้ม', 'มินต์'];
const DAY = ['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'], DAYF = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์'];
const MS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const MF = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const col = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#CDB4EC';
const th = s => `${+s.slice(8)} ${MS[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
const act = (a, v) => `data-a="${a}"${v === undefined ? '' : ` data-v="${e(v)}"`}`;
const wide = matchMedia('(min-width: 900px)');
const ALL = [1, 1, 1, 1, 1, 1, 1];

let T = C.todayStr();
const U = { home: 'day', poke: false, set: 'goals', view: 'month', ym: [+T.slice(0, 4), +T.slice(5, 7) - 1], form: null, open: null, note: '', ddate: T, letter: false, pick: null, chip: 0, toast: '', extra: null };

// ---------- หน้าวันนี้ ----------
const nextDate = (m, d) => { let y = +T.slice(0, 4); for (;; y++) { const s = C.ymd(y, m, d || C.monthLen(y, m)); if (s >= T) return s; } };
const STARTERS = () => {
  const inv = nextDate(5, 1);
  return [
    { name: 'หางานใหม่', how: 'ทำโปรเจกต์ลงพอร์ต 1 ชั่วโมง', color: COLORS[0], time: '18:30' },
    { name: 'TOEIC 750', how: 'ทำโจทย์ TOEIC 1 ชุด', color: COLORS[1], end: nextDate(1), time: '20:00' },
    { name: 'ลดน้ำหนัก', how: 'เดินเร็ว 30 นาที', color: COLORS[2], end: nextDate(2, 15), kind: 'body', time: '07:00' },
    { name: 'พูดอังกฤษคล่อง', how: 'พูดอังกฤษออกเสียง 15 นาที', color: COLORS[3], time: '12:30' },
    { name: 'เขียนไดอารี', how: 'เขียนไดอารี 3 บรรทัด', color: COLORS[4], kind: 'diary', time: '21:30' },
    { name: 'ศึกษาการลงทุน', how: 'อ่านและจดสรุปหนึ่งเรื่อง', color: COLORS[5], start: inv, end: inv.slice(0, 4) + '-12-31', time: '19:30' }];
};
const makeGoal = (f, order) => ({ name: f.name, how: f.how || '', color: f.color, kind: f.kind || '', order, start: f.start || T, end: f.end || '', sched: [{ from: f.start || T, days: f.days || ALL }], remind: f.remind || { on: true, time: f.time || '19:00', days: f.days || ALL, until: f.end || '' } });

function leftTag(g) {
  if (!g.end) return 'ทุกวัน';
  const n = C.diff(g.end, T);
  return n === 0 ? 'วันนี้วันสุดท้าย' : `อีก ${n} วัน`;
}
const dots = g => `<span class="dots">${C.lastDays(S.state, g, T).map(d => `<i class="${d.state}" style="${d.state === 'done' ? `background:${col(g.color)}` : ''}"></i>`).join('')}</span>`;

function home() {
  const goals = C.live(S.state, 'goals');
  if (!goals.length) return welcome();
  const d = C.dayStatus(S.state, T), st = C.streak(S.state, null, T), left = d.petals.length - d.n;
  const say = d.resting ? 'ขอนอนแป๊บ' : d.unpaid ? 'ชดเชยก่อน ค่อยตื่นนะ' : !d.petals.length ? 'วันนี้วันพัก' : d.bloom ? 'บานครบ เก่งมาก!' : d.n && left < 3 ? `อีก ${left} กลีบ ก็\u2060บานแล้ว` : d.n ? 'เริ่มแล้ว ดีจัง' : 'วันนี้เริ่มข้อไหนดี';
  const row = g => `<div class="task"><button class="main" ${act('done', g.id)} aria-pressed="${g.done}">${tick(col(g.color), g.done)}<span class="grow"><b>${e(g.how || g.name)}</b><small>${g.debt.before ? (g.debt.left ? `ขาดไป เหลือชดเชย ${g.debt.left} รอบ` : 'ชดเชยครบแล้ว') : e(g.name)}</small></span></button>
${g.debt.before ? `<button class="pay" ${act('pay', g.id)} aria-pressed="${g.debt.paidToday}">${tick(col(g.color), g.debt.paidToday, '#4A2F3A', 26)}ชดเชย</button>` : wide.matches ? `<span class="run"><b>${C.streak(S.state, g.id, T)}</b> วันต่อเนื่อง${dots(g)}</span>` : `<span class="tag" style="background:${col(g.color)}">${g.today ? leftTag(g) : 'วันพัก'}</span>`}</div>`;
  const list = d.resting ? `<div class="restbox"><h2>${C.activeRest(S.state).from === T ? 'วันนี้พักกันเถอะ' : `พักมา ${C.diff(T, C.activeRest(S.state).from) + 1} วันแล้ว`}</h2><p>พักแล้วไม่นับว่าขาด วันต่อเนื่องยังอยู่ โมจิรอวันที่กลับมาปลุกนะ</p><button class="big" ${act('wake')}>ปลุกโมจิ กลับมาทำต่อ</button></div>`
    : d.goals.length ? d.goals.map(row).join('') : '<p class="empty">วันนี้ไม่มีอะไรต้องทำ พักให้เต็มที่นะ</p>';
  const streaks = goals.filter(g => g.start <= T).map(g => `<div class="task st"><span class="grow"><b>${e(g.name)}</b>${dots(g)}</span><span class="num" style="background:${col(g.color)}"><b>${C.streak(S.state, g.id, T)}</b> วัน</span></div>`).join('') + '<p class="hint">จุดขวาสุดคือวันนี้ เส้นประคือวันที่ขาด</p>';
  const count = goals.filter(g => (g.end && g.end >= T) || g.start > T).slice(0, 6);
  const scene = `<section class="scene">${cloth}<div class="top"><h1>${DAYF[C.dow(T)]} ${+T.slice(8)} ${MF[+T.slice(5, 7) - 1]}</h1><a class="ib" href="#remind" aria-label="แจ้งเตือนและตั้งค่า">${icon.bell}</a></div>
<div class="badge"><b>${st}</b>วันต่อเนื่อง</div><p class="say" aria-live="polite">${say}</p>
<button class="body${d.bloom ? ' joy' : ''}" ${act('poke')} aria-label="แตะโมจิ">${mochi(d.petals.map(g => g.done ? col(g.color) : '#FFF3F5'), { asleep: d.asleep, blanket: d.resting, joy: d.bloom })}</button>
${U.poke && !d.resting ? `<button class="restbtn" ${act('rest')}>วันนี้ขอพักนะ</button>` : ''}</section>`;
  if (wide.matches) return `<div class="book two">${scene}<section class="page"><h2>ต้องทำวันนี้ <small>${d.n}/${d.petals.length} กลีบ</small></h2><div class="scroll" data-keep="list">${list}</div>${count.length ? `<h2>นับถอยหลัง</h2><div class="cards">${count.map(g => { const w = g.start > T; return `<div style="background:${col(g.color)}"><b>${C.diff(w ? g.start : g.end, T)}</b>${w ? 'วันจะเริ่ม' : 'วัน'}<span>${e(g.name)}</span></div>`; }).join('')}</div>` : ''}</section></div>`;
  return `${scene}<section class="under"><div class="seg"><button ${act('homeview', 'day')} aria-pressed="${U.home === 'day'}">ต้องทำวันนี้ ${d.n}/${d.petals.length}</button><button ${act('homeview', 'streak')} aria-pressed="${U.home !== 'day'}">วันต่อเนื่อง</button></div><div class="scroll" data-keep="list">${U.home === 'day' ? list : streaks}</div></section>`;
}
function welcome() {
  const s = STARTERS(); U.pick ??= new Set([0, 1, 2, 3, 4]);
  return `<div class="plain pink"><div class="hello">${mochi([], {})}<h1>สวัสดี เราชื่อโมจิ</h1><p>เลือกเป้าหมายที่อยากเริ่ม แก้ทีหลังได้หมด</p></div><div class="sheet">${s.map((g, i) => `<button class="task main" ${act('pick', i)} aria-pressed="${U.pick.has(i)}">${tick(g.color, U.pick.has(i))}<span class="grow"><b>${g.name}</b><small>${g.how}${g.start ? ` เริ่ม ${th(g.start)}` : g.end ? ` ภายใน ${th(g.end)}` : ''}</small></span></button>`).join('')}<button class="big" ${act('plant')} ${U.pick.size ? '' : 'disabled'}>ปลูกเป้าหมาย ${U.pick.size} ข้อ</button><a class="link" href="#settings">เคยใช้แล้ว ดึงข้อมูลเดิมกลับมา</a></div></div>`;
}

// ---------- เป้าหมาย ----------
function goals() {
  if (U.form?.type === 'goal') return goalForm();
  const list = C.live(S.state, 'goals').map(g => {
    const w = g.start > T, n = w ? C.diff(g.start, T) : g.end ? C.diff(g.end, T) : null;
    return `<div class="goal"><div class="left" style="background:${col(g.color)}">${n === null ? '<span>ทำ</span><b class="s">ทุกวัน</b><span>ไม่มีเดดไลน์</span>' : `<span>${w ? 'เริ่มในอีก' : n < 0 ? 'ครบกำหนดมา' : 'เหลือ'}</span><b>${Math.abs(n)}</b><span>วัน</span>`}</div><div class="grow"><h2>${e(g.name)}</h2><p>${g.end ? (w ? `${th(g.start)} ถึง ${th(g.end)}` : `ภายใน ${th(g.end)}`) : w ? `เริ่ม ${th(g.start)}` : 'ไม่กำหนดวันจบ'}</p><p>${e(g.how)}</p></div><button class="ib" ${act('editgoal', g.id)} aria-label="แก้ไข ${e(g.name)}">${icon.pen}</button></div>`;
  }).join('');
  return `<div class="plain yellow"><header><h1>เป้าหมายของฉัน</h1><button class="chip" ${act('newgoal')}>+ เพิ่ม</button></header><div class="scroll goals" data-keep="goals">${list || '<p class="empty">ยังไม่มีเป้าหมาย กดเพิ่มได้เลย</p>'}</div></div>`;
}
const dayPick = (days, a, color, v) => `<div class="days">${DAY.map((t, i) => `<button type="button" ${act(a, (v === undefined ? '' : v + ',') + i)} aria-pressed="${!!days[i]}" aria-label="${DAYF[i]}" style="${days[i] ? `background:${col(color)}` : ''}">${t}</button>`).join('')}</div>`;
const palette = f => `<div class="pal">${COLORS.map((c, i) => `<button type="button" ${act('color', c)} aria-pressed="${f.color === c}" aria-label="สี${CNAME[i]}"><i style="background:${c}"></i></button>`).join('')}</div>`;
function calendar(f) {
  const [y, m] = f.ym, lead = new Date(Date.UTC(y, m, 1)).getUTCDay(), cur = f.which === 'end' ? f.end : f.start, floor = f.which === 'end' && f.start > T ? f.start : T;
  let c = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'].map(h => `<span>${h}</span>`).join('') + '<i></i>'.repeat(lead);
  for (let d = 1; d <= C.monthLen(y, m); d++) { const s = C.ymd(y, m, d); c += `<button type="button" ${act('date', s)} ${s < floor ? 'disabled' : ''} aria-pressed="${s === cur}" aria-label="${th(s)}" class="${s === T ? 'now' : ''}" style="${s === cur ? `background:${col(f.color)}` : ''}">${d}</button>`; }
  return `<div class="calhead"><button type="button" class="ib" ${act('calmove', -1)} aria-label="เดือนก่อน">${icon.back}</button><b>${MF[m]} ${y}</b><button type="button" class="ib" ${act('calmove', 1)} aria-label="เดือนถัดไป">${icon.next}</button></div><div class="cal">${c}</div>`;
}
function goalForm() {
  const f = U.form, began = f.id && f.start < T;
  return `<div class="plain yellow"><header class="sub"><button class="ib" ${act('closeform')} aria-label="กลับ">${icon.back}</button><h1>${f.id ? 'แก้ไขเป้าหมาย' : 'เป้าหมายใหม่'}</h1></header><div class="scroll sheet form" data-keep="gform">
<label>ชื่อเป้าหมาย<input data-f="name" id="f-name" value="${e(f.name)}" maxlength="60" placeholder="เช่น อ่านหนังสือเดือนละเล่ม"></label>
<label>สิ่งที่จะทำทุกวัน<input data-f="how" id="f-how" value="${e(f.how)}" maxlength="80" placeholder="เช่น อ่าน 10 หน้า"></label>
<div><b class="lb">สีกลีบดอกไม้</b>${palette(f)}</div>
<div><b class="lb">ทำวันไหนบ้าง <small>วันที่ไม่เลือกคือวันพัก</small></b>${dayPick(f.days, 'fday', f.color)}</div>
<div class="two2"><button type="button" class="when" ${act('which', 'start')} aria-pressed="${f.which === 'start'}" ${began ? 'disabled' : ''}><small>วันเริ่ม</small>${f.start === T ? 'เริ่มวันนี้' : th(f.start)}</button><button type="button" class="when" ${act('which', 'end')} aria-pressed="${f.which === 'end'}"><small>วันเดดไลน์</small>${f.end ? th(f.end) : 'ไม่กำหนด'}</button></div>
<div>${calendar(f)}${f.which === 'end' && f.end ? `<button type="button" class="link" ${act('noend')}>ไม่กำหนดเดดไลน์</button>` : ''}</div>
${f.err ? `<p class="err" role="alert">${f.err}</p>` : ''}</div><div class="foot"><button class="big" ${act('savegoal')}>${f.end ? `บันทึก เหลือ ${C.diff(f.end, T)} วัน` : 'บันทึก'}</button>${f.id ? `<button class="line" ${act('delgoal')}>ลบ</button>` : ''}</div></div>`;
}

// ---------- ผลงาน ----------
const KIND = ['โปรเจกต์ส่วนตัว', 'งานแข่ง', 'สมัครงาน'], CSTAT = ['อ่านกติกาอยู่', 'กำลังทำ', 'ส่งแล้ว', 'ประกาศผลแล้ว'];
const img = (id, alt) => id ? `<img data-photo="${e(id)}" alt="${e(alt)}">` : '';
function works() {
  const f = U.form;
  if (f?.type === 'work') return `<div class="plain blue"><header class="sub"><button class="ib" ${act('closeform')} aria-label="กลับ">${icon.back}</button><h1>${f.id ? 'แก้ไขผลงาน' : 'แปะผลงาน'}</h1></header><div class="scroll sheet form" data-keep="wform">
<label class="drop">${f.preview ? `<img src="${f.preview}" alt="รูปที่เลือก">` : f.photo ? img(f.photo, 'รูปเดิม') : '<span>แตะเพื่อเลือกรูป</span>'}<input type="file" accept="image/*" id="f-photo"></label>
<label>ชื่อผลงาน<input data-f="name" id="w-name" value="${e(f.name)}" maxlength="80"></label><label>ทำอะไรไป ได้เรียนรู้อะไร<textarea data-f="text" id="w-text" rows="4" maxlength="2000">${e(f.text)}</textarea></label>
<div><b class="lb">ประเภท</b><div class="opts">${KIND.map(k => `<button type="button" ${act('kind', k)} aria-pressed="${f.kind === k}">${k}</button>`).join('')}</div></div>
<label>วันที่<input type="date" data-f="date" id="w-date" value="${f.date}" max="${T}"></label>${f.err ? `<p class="err" role="alert">${f.err}</p>` : ''}</div>
<div class="foot"><button class="big" ${act('savework')}>บันทึก</button>${f.id ? `<button class="line" ${act('delwork')}>ลบ</button>` : ''}</div></div>`;
  const w = C.live(S.state, 'works').sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.t - a.t), cs = C.live(S.state, 'contests');
  return `<div class="plain blue"><header><h1>สมุดผลงาน</h1></header><div class="scroll works" data-keep="works"><div class="polas">${w.map((x, i) => `<button class="pola${i ? '' : ' first'}" ${act('editwork', x.id)}><i class="tape"></i>${x.photo ? `<span class="ph">${img(x.photo, x.name)}</span>` : ''}<b>${e(x.name)}</b>${!i && x.text ? `<span class="tx">${e(x.text)}</span>` : ''}<small>${th(x.date)} · ${e(x.kind)}</small></button>`).join('') || '<p class="empty">ยังไม่มีผลงาน ทำชิ้นเล็ก ๆ แล้วมาแปะเป็นใบแรกกัน</p>'}</div>
<div class="sheet contests"><div class="rowh"><h2>งานแข่งที่เล็งไว้</h2><button class="link" ${act('newcontest')}>+ เพิ่ม</button></div>${f?.type === 'contest' ? `<div class="inline"><label>ชื่องานแข่ง<input data-f="name" id="c-name" value="${e(f.name)}" maxlength="80"></label><label>วันปิดรับ (ถ้ามี)<input type="date" data-f="date" id="c-date" value="${f.date}"></label><div class="opts">${CSTAT.map(k => `<button type="button" ${act('kind', k)} aria-pressed="${f.kind === k}">${k}</button>`).join('')}</div><div class="foot in"><button class="big" ${act('savecontest')}>บันทึก</button>${f.id ? `<button class="line" ${act('delcontest')}>ลบ</button>` : ''}<button class="line" ${act('closeform')}>ยกเลิก</button></div></div>` : ''}${cs.map(c => `<button class="crow" ${act('editcontest', c.id)}><span>${e(c.name)}${c.date ? `<small>ปิดรับ ${th(c.date)}${c.date >= T ? ` อีก ${C.diff(c.date, T)} วัน` : ''}</small>` : ''}</span><b>${e(c.kind)}</b></button>`).join('') || (f ? '' : '<p class="hint">จดงานแข่งที่สนใจไว้ตรงนี้</p>')}</div></div><div class="foot"><button class="big" ${act('newwork')}>+ แปะผลงานวันนี้</button></div></div>`;
}

// ---------- ไดอารี ----------
const dseg = on => `<nav class="seg" aria-label="หมวดไดอารี"><a href="#diary" ${on ? '' : 'aria-current="page"'}>เขียนวันนี้</a><a href="#habits" ${on ? 'aria-current="page"' : ''}>ตารางนิสัย</a></nav>`;
function draft() { if (U.draft?.date !== U.ddate) { const d = S.state.diary[U.ddate]; U.draft = { date: U.ddate, mood: d?.mood ?? null, text: d?.text || '', goal: d?.goal || '' }; } return U.draft; }
function diary() {
  const d = draft(), ok = C.canEdit(U.ddate, T), gs = C.live(S.state, 'goals').filter(g => g.kind !== 'diary'), saved = S.state.diary[U.ddate];
  const good = Object.entries(S.state.diary).filter(([k, r]) => k < T && r.text && r.mood !== null && r.mood <= 1), L = good.length ? good[(U.letterN || 0) % good.length] : null;
  return `<div class="plain lilac">${dseg(false)}<div class="dhead"><button class="ib" ${act('dday', -1)} aria-label="วันก่อนหน้า">${icon.back}</button><h1>${U.ddate === T ? 'วันนี้เป็นยังไงบ้าง' : th(U.ddate)}</h1><button class="ib" ${act('dday', 1)} ${U.ddate >= T ? 'disabled' : ''} aria-label="วันถัดไป">${icon.next}</button></div>
<div class="scroll dscroll" data-keep="diary"><div class="moods">${MOODS.map((m, i) => `<button ${act('mood', i)} aria-pressed="${d.mood === i}" ${ok ? '' : 'disabled'}>${mood(i, d.mood === i)}${m[0]}</button>`).join('')}</div>
<div class="sheet note"><label for="d-goal" class="rowh"><b>${DAYF[C.dow(U.ddate)]} ${+U.ddate.slice(8)} ${MS[+U.ddate.slice(5, 7) - 1]}</b><select id="d-goal" data-d="goal" ${ok ? '' : 'disabled'} aria-label="เกี่ยวกับเป้าหมาย"><option value="">เรื่องทั่วไป</option>${gs.map(g => `<option value="${e(g.id)}" ${d.goal === g.id ? 'selected' : ''}>${e(g.name)}</option>`).join('')}</select></label>
<label class="hint" for="d-text">ทำอะไรไป รู้สึกยังไง</label><textarea id="d-text" data-d="text" class="lines" maxlength="5000" ${ok ? '' : 'readonly'}>${e(d.text)}</textarea>${ok ? `<button class="big" ${act('savediary')}>${saved ? 'บันทึกที่แก้' : 'เก็บลงไดอารี'}</button>` : '<p class="hint">อ่านได้อย่างเดียว แก้ย้อนหลังได้ 2 วัน</p>'}</div>
<div class="letter"><button ${act('letter')} aria-expanded="${U.letter}">${envelope}<span><b>วันที่ท้อ เปิดซองนี้นะ</b><small>ข้อความจากตัวเราในวันที่ดี</small></span></button>${U.letter ? `<div>${L ? `<p>${e(L[1].text)}</p><small>เขียนไว้เมื่อ ${th(L[0])}</small>${good.length > 1 ? `<button class="link" ${act('nextletter')}>อ่านอีกฉบับ</button>` : ''}` : '<p>ยังไม่มีจดหมายในซอง วันที่รู้สึกดีหรือภูมิใจ เขียนไดอารีไว้ แล้วมันจะมารออยู่ตรงนี้</p>'}</div>` : ''}</div></div></div>`;
}

// ---------- ตารางนิสัย ----------
const alpha = (c, p) => col(c) + Math.round(Math.max(20, Math.min(255, (p - 10) * 3))).toString(16).padStart(2, '0');
function cell(c, date, set) {
  const on = C.isDone(S.state, c.id, date), fut = date > T, out = set === 'goals' ? !C.inSpan(c, date) : date < c.start || !!c.del, rest = set === 'goals' && !out && !C.planned(S.state, c, date, T), edit = C.canEdit(date, T) && !out;
  if (out && !on) return '<td></td>';
  return `<td><button ${act('cell', c.id + '|' + date)} ${edit ? '' : 'disabled'} aria-pressed="${on}" aria-label="${e(c.name)} ${th(date)}${rest ? ' วันพัก' : ''}">${rest && !on ? '<em>พัก</em>' : tick(col(c.color), on, fut ? '#E6D8D6' : edit ? '#8A6673' : '#D3BFC2', 28)}</button></td>`;
}
function habitForm() {
  const f = U.form; if (f?.type !== 'habit') return '';
  return `<div class="inline pop"><label>ชื่อนิสัย<input data-f="name" id="h-name" value="${e(f.name)}" maxlength="24" placeholder="เช่น ดื่มน้ำ 8 แก้ว"></label>${palette(f)}${f.err ? `<p class="err" role="alert">${f.err}</p>` : ''}<div class="foot in"><button class="big" ${act('savehabit')}>บันทึก</button>${f.id ? `<button class="line" ${act('delhabit')}>ลบ</button>` : ''}<button class="line" ${act('closeform')}>ยกเลิก</button></div></div>`;
}
const colHead = (c, set, x = '') => set === 'habits' && !c.del ? `<button ${act('edithabit', c.id)} style="background:${col(c.color)}"><i class="nm">${e(c.name)}</i>${x}</button>` : `<span style="background:${col(c.color)}"><i class="nm">${e(c.name)}</i>${x}</span>`;
function yearTable(set) {
  const y = U.ym[0], cols = C.columns(S.state, set, y, null);
  if (!cols.length) return '<p class="empty">ปีนี้ยังไม่มีบันทึก</p>';
  const st = cols.map(c => MS.map((_, m) => C.monthStat(S.state, set, c, y, m, T))), tot = st.map(r => r.reduce((a, x) => a + x.n, 0));
  if (wide.matches) return `<table class="year w"><thead><tr><th></th>${MS.map((m, k) => `<th><button ${act('openmonth', k)}>${m}</button></th>`).join('')}<th>รวม</th></tr></thead><tbody>${cols.map((c, i) => `<tr><th>${e(c.name)}</th>${st[i].map(x => `<td><span style="background:${alpha(c.color, x.of ? x.n / x.of * 100 : 0)}">${x.of ? x.n : ''}</span></td>`).join('')}<td><b>${tot[i]}</b></td></tr>`).join('')}</tbody></table>`;
  return `<table class="year" style="min-width:${100 + cols.length * 50}px"><thead><tr><th>เดือน</th>${cols.map((c, i) => `<th>${colHead(c, 'x', `<b>${tot[i]}</b>`)}</th>`).join('')}<th>รวม<b>${tot.reduce((a, b) => a + b, 0)}</b></th></tr></thead><tbody>${MS.map((m, k) => `<tr><th><button ${act('openmonth', k)}>${m}</button></th>${st.map((r, i) => `<td><span style="background:${alpha(cols[i].color, r[k].of ? r[k].n / r[k].of * 100 : 0)}">${r[k].of ? r[k].n : ''}</span></td>`).join('')}<td><b>${st.some(r => r[k].of) ? st.reduce((a, r) => a + r[k].n, 0) : ''}</b></td></tr>`).join('')}</tbody></table>`;
}
function monthSum(set) {
  const [y, m] = U.ym, cols = C.columns(S.state, set, y, m), s = cols.map(c => C.monthStat(S.state, set, c, y, m, T)), total = s.reduce((a, x) => a + x.n, 0);
  if (!total) return '<p class="empty">เดือนนี้ยังไม่มีบันทึก</p>';
  let full = 0; for (let d = 1; d <= C.monthLen(y, m); d++) { const x = C.ymd(y, m, d); if (x <= T && C.fullDay(S.state, set, cols, x, T)) full++; }
  const top = Math.max(...s.map(x => x.n));
  return `<div class="msum"><h2>ทำบ่อยสุดคือ${e(cols.filter((_, i) => s[i].n === top).map(c => c.name).join(' และ '))}</h2><p>รวม ${total} ครั้ง ครบทุกข้อ ${full} วัน</p>${cols.map((c, i) => `<div class="bar"><span>${e(c.name)}</span><b>${s[i].n} <small>จาก ${s[i].of} วัน</small></b><div><i style="width:${s[i].of ? s[i].n / s[i].of * 100 : 0}%;background:${col(c.color)}"></i></div></div>`).join('')}</div>`;
}
function monthTable(set) {
  const [y, m] = U.ym, cols = C.columns(S.state, set, y, m), n = C.monthLen(y, m), D = Array.from({ length: n }, (_, i) => C.ymd(y, m, i + 1));
  if (!cols.length) return `<p class="empty">${set === 'habits' ? 'เพิ่มนิสัยที่อยากติดตาม เช่น ดื่มน้ำ หรือนอนเร็ว' : 'เดือนนี้ไม่มีเป้าหมาย'}</p>`;
  if (wide.matches) return `<table class="grid"><thead><tr><th>วันที่</th>${D.map((d, i) => `<th class="${d === T ? 'now' : ''}">${i + 1}</th>`).join('')}</tr></thead><tbody>${cols.map(c => `<tr><th>${set === 'habits' && !c.del ? `<button ${act('edithabit', c.id)}>${e(c.name)}</button>` : e(c.name)}</th>${D.map(d => cell(c, d, set)).join('')}</tr>`).join('')}</tbody></table>`;
  return `<table class="month" style="min-width:${66 + cols.length * 56}px"><thead><tr><th>วันที่</th>${cols.map(c => `<th>${colHead(c, set)}</th>`).join('')}</tr></thead><tbody>${D.map((d, i) => `<tr class="${d === T ? 'now' : ''}" ${d === T ? 'id="now"' : ''}><th><span class="dn">${C.fullDay(S.state, set, cols, d, T) ? flower : ''}<b>${i + 1}</b></span><small>${DAY[C.dow(d)]}</small></th>${cols.map(c => cell(c, d, set)).join('')}</tr>`).join('')}</tbody></table>`;
}
function habits() {
  const v = U.view, [y, m] = U.ym, title = v === 'year' ? `สรุปปี ${y}` : `${v === 'sum' ? 'สรุป' : ''}${MF[m]} ${y}`, body = { month: monthTable, sum: monthSum, year: yearTable }[v];
  const nav = `<div class="dhead"><button class="ib" ${act('move', -1)} aria-label="ก่อนหน้า">${icon.back}</button><h1>${title}</h1><button class="ib" ${act('move', 1)} aria-label="ถัดไป">${icon.next}</button></div>`;
  const btn = v === 'month' ? `<button class="sumb" ${act('view', 'sum')}>สรุปเดือนนี้</button><button class="sumb" ${act('view', 'year')}>สรุปทั้งปี</button>` : `<button class="sumb" ${act('view', 'month')}>ปิดสรุป กลับไปตาราง</button>`;
  const add = v === 'month' ? `<button class="link" ${act('newhabit')}>+ เพิ่มนิสัย</button>` : '';
  if (wide.matches) return `<div class="plain lilac wideh">${dseg(true)}<div class="sheet trk"><div class="rowh">${nav}<span class="btns">${btn}</span></div>${habitForm()}<div class="scroll" data-keep="trk"><h2>เป้าหมาย</h2>${body('goals')}<div class="rowh"><h2>นิสัยอื่น ๆ</h2>${add}</div>${body('habits')}</div><p class="hint">แก้ย้อนหลังได้ 2 วัน</p></div></div>`;
  return `<div class="plain lilac">${dseg(true)}${nav}<div class="folders"><button ${act('set', 'goals')} aria-pressed="${U.set === 'goals'}">เป้าหมาย</button><button ${act('set', 'habits')} aria-pressed="${U.set === 'habits'}">นิสัยอื่น ๆ</button>${U.set === 'habits' ? add : ''}</div><div class="trk"><div class="scroll" data-keep="trk-${v}-${U.set}-${y}-${m}" ${v === 'month' ? 'data-now' : ''}>${habitForm()}${body(U.set)}</div></div><div class="sumbar">${v === 'month' ? '<p class="hint">แก้ย้อนหลังได้ 2 วัน</p>' : ''}<div>${btn}</div></div></div>`;
}

// ---------- โค้ช ----------
const ASK = [
  ['มีโรคประจำตัว ยาที่กินประจำ หรือตั้งครรภ์อยู่ไหม', 'ถ้ามี เราจะให้ถามแพทย์ก่อนเริ่มแผน', 'สุขภาพ', ['ไม่มี', 'มี']],
  ['แพ้หรือไม่กินอะไรบ้าง', 'จะได้ไม่ใส่ในแผน', 'แพ้อาหาร', ['ไม่มี', 'นม', 'อาหารทะเล', 'ถั่ว', 'ไข่', 'เนื้อสัตว์']],
  ['ปกติกินข้าวจากไหน', 'แผนต้องทำได้จริงทุกวัน', 'กินข้าว', ['ทำเอง', 'ร้านตามสั่ง', 'ร้านสะดวกซื้อ']],
  ['ตอนนี้เจ็บเข่า หลัง หรือข้อเท้าไหม', 'จะได้เลือกท่าที่ไม่ทำให้เจ็บเพิ่ม', 'อาการเจ็บ', ['ไม่เจ็บ', 'เจ็บอยู่']],
  ['ขยับตัวช่วงไหนสะดวกที่สุด', 'จะได้จัดแผนให้ตรงเวลานั้น', 'เวลา', ['ตอนเช้า', 'ตอนเย็น', 'แล้วแต่วัน']],
  ['อยากติดตามผลแบบไหน', 'เปลี่ยนทีหลังได้เสมอ', 'ติดตามผล', ['ชั่งน้ำหนักสัปดาห์ละครั้ง', 'ดูแค่ความสม่ำเสมอ']]];
// has: สิ่งที่มีในเมนู ใช้ตัดเมนูที่แพ้ออก
const MENU = [
  { at: ['ทำเอง'], meal: 0, t: 'ข้าวต้มไก่ กับกล้วย', has: ['เนื้อสัตว์'] }, { at: ['ทำเอง'], meal: 0, t: 'ข้าวไข่ต้ม กับแตงกวา', has: ['ไข่'] }, { at: ['ทำเอง', 'ร้านสะดวกซื้อ'], meal: 0, t: 'มันหวานต้ม กับกล้วย', has: [] },
  { at: ['ทำเอง'], meal: 1, t: 'ข้าว ผัดผักรวม ไก่ย่าง', has: ['เนื้อสัตว์'] }, { at: ['ทำเอง'], meal: 1, t: 'ข้าว ผัดฟักทองใส่ไข่', has: ['ไข่'] }, { at: ['ทำเอง', 'ร้านตามสั่ง'], meal: 1, t: 'ข้าว ผัดผักรวม กับเห็ด', has: [] },
  { at: ['ทำเอง'], meal: 2, t: 'แกงจืดหมูสับผักกาดขาว กับข้าว', has: ['เนื้อสัตว์'] }, { at: ['ทำเอง'], meal: 2, t: 'ข้าว ไข่เจียวใส่ผัก กับต้มผัก', has: ['ไข่'] }, { at: ['ทำเอง', 'ร้านตามสั่ง'], meal: 2, t: 'ต้มจับฉ่ายไม่ใส่เนื้อ กับข้าว', has: [] },
  { at: ['ร้านตามสั่ง'], meal: 0, t: 'โจ๊กไก่ กับกล้วย', has: ['เนื้อสัตว์'] }, { at: ['ร้านตามสั่ง'], meal: 0, t: 'ข้าวต้มเปล่า กับผัดผัก', has: [] },
  { at: ['ร้านตามสั่ง'], meal: 1, t: 'ข้าวผัดกะเพราไก่ เพิ่มผัก', has: ['เนื้อสัตว์'] }, { at: ['ร้านตามสั่ง'], meal: 1, t: 'ข้าวผัดผักรวมใส่ไข่', has: ['ไข่'] },
  { at: ['ร้านตามสั่ง'], meal: 2, t: 'ก๋วยเตี๋ยวน้ำไก่ ใส่ผักเยอะ', has: ['เนื้อสัตว์'] }, { at: ['ร้านตามสั่ง'], meal: 2, t: 'ข้าว ผัดผักบุ้ง กับไข่ต้ม', has: ['ไข่'] },
  { at: ['ร้านสะดวกซื้อ'], meal: 0, t: 'ข้าวต้มไก่ กับกล้วย', has: ['เนื้อสัตว์'] }, { at: ['ร้านสะดวกซื้อ'], meal: 1, t: 'ข้าวกล่องไก่ย่าง กับสลัดผัก', has: ['เนื้อสัตว์'] }, { at: ['ร้านสะดวกซื้อ'], meal: 1, t: 'ข้าวสวย ข้าวโพดต้ม กับสลัดผัก', has: [] },
  { at: ['ร้านสะดวกซื้อ'], meal: 2, t: 'มันหวาน ไข่ต้ม และผักสด', has: ['ไข่'] }, { at: ['ร้านสะดวกซื้อ'], meal: 2, t: 'ข้าวสวย กับซุปผัก และผลไม้', has: [] }];
const CHIPS = [['วันนี้เหนื่อย ไม่อยากขยับ', 'งั้นเอาแค่ 10 นาทีพอ เดินช้า ๆ ฟังเพลงที่ชอบ ถ้าไม่ไหวจริง ๆ กดพักได้เลย ไม่นับว่าขาด'], ['อยากกินของหวาน', 'กินได้ เลือกชิ้นเล็กที่ชอบจริง ๆ แล้วกินมื้อถัดไปตามปกติ ไม่ต้องงดชดเชยนะ'], ['น้ำหนักไม่ลงเลย', 'น้ำหนักขึ้นลงรายวันเป็นเรื่องปกติ ดูแนวโน้มหลายสัปดาห์แทน ถ้าหลายสัปดาห์แล้วยังกังวล ลองคุยกับนักกำหนดอาหารนะ']];
function coach() {
  const a = (S.state.meta.coach?.a || []).filter(x => typeof x === 'string'), k = a.length, head = `<header class="ch"><div><h1>โค้ชโมจิ</h1><p>เรื่องกิน ขยับตัว และกำลังใจ</p></div>${coachMochi}</header>`;
  const foot = '<p class="hint cfoot">คำแนะนำทั่วไปที่เตรียมไว้ ไม่ใช่คำแนะนำจากแพทย์หรือนักโภชนาการ</p>';
  if (k < ASK.length) {
    const q = ASK[k];
    return `<div class="plain green">${head}<div class="scroll paper" data-keep="coach"><p class="bub">สวัสดี ก่อนวางแผน ขอรู้จักกัน 6 ข้อ แล้วค่อยจัดแผนที่ทำไหวนะ</p><div class="steps" role="img" aria-label="ข้อ ${k + 1} จาก 6">${ASK.map((_, i) => `<i class="${i < k ? 'ok' : i === k ? 'on' : ''}"></i>`).join('')}<b>ข้อ ${k + 1}/6</b></div>${a.map((x, i) => `<div class="ans"><small>${ASK[i][2]}</small><span>${e(x)}</span></div>`).join('')}<div class="bub q"><h2>${q[0]}</h2><p class="hint">${q[1]}</p>${q[3].map(t => `<button ${act('answer', t)}>${t}</button>`).join('')}</div>${k ? `<button class="link" ${act('askback')}>ย้อนกลับข้อก่อน</button>` : ''}</div>${foot}</div>`;
  }
  const sick = a[0] === 'มี', body = C.live(S.state, 'goals').find(g => g.kind === 'body'), n = C.diff(T, '2026-01-01');
  const meal = i => { const c = MENU.filter(m => m.meal === i && m.at.includes(a[2]) && !m.has.includes(a[1])); return c[n % c.length]?.t || 'ข้าว กับผักหลากสี'; };
  const move = a[3] === 'เจ็บอยู่' ? 'ยืดเหยียดเบา ๆ 10 นาที หยุดทันทีถ้าเจ็บ และถามนักกายภาพก่อนเพิ่ม' : `${body?.how || 'เดินเร็ว 30 นาที'} ${a[4] === 'แล้วแต่วัน' ? '' : a[4]}`;
  const mon = C.addDays(T, -C.dow(T)), week = body ? DAY.map((t, i) => { const d = C.addDays(mon, i); return { t, on: C.isDone(S.state, body.id, d), due: C.planned(S.state, body, d, T) }; }) : [];
  const ws = Object.entries(S.state.weights).filter(([, r]) => r.kg).sort((x, y) => x[0] < y[0] ? 1 : -1).slice(0, 5);
  return `<div class="plain green">${head}<div class="scroll paper" data-keep="coach">${body ? `<div class="rowh"><h2>ขยับตัวสัปดาห์นี้</h2><span>${week.filter(w => w.on).length} จาก ${week.filter(w => w.on || w.due).length} วัน</span></div><div class="week">${week.map(w => `<span class="${w.on ? 'on' : ''}">${flower}${w.t}</span>`).join('')}</div>` : ''}
<div class="bub plan"><h2>${sick ? 'ถามแพทย์ก่อนเริ่มนะ' : 'แผนวันนี้ อิ่มพอดี ไม่ต้องอด'}</h2><dl>${(sick ? [['ถามว่า', 'ออกกำลังแบบไหนได้ และหนักได้แค่ไหน'], ['ถามว่า', 'มีอาหารอะไรที่ควรเลี่ยง'], ['แล้ว', 'กลับมาตอบคำถามใหม่ เมื่อแพทย์บอกว่าเริ่มได้']] : [['เช้า', meal(0)], ['กลางวัน', meal(1)], ['เย็น', meal(2)], ['ขยับ', move]]).map(r => `<dt>${r[0]}</dt><dd>${e(r[1])}</dd>`).join('')}</dl>${!sick && a[1] !== 'ไม่มี' ? `<p class="hint">เลี่ยง${e(a[1])}ให้แล้ว แต่เครื่องปรุงแต่ละร้านต่างกัน ถามร้านหรืออ่านฉลากทุกครั้งนะ</p>` : ''}<button class="link" ${act('askagain')}>ตอบคำถามใหม่</button></div>
${!sick && a[5].startsWith('ชั่ง') ? `<div class="sheet kg"><h2>น้ำหนักสัปดาห์นี้</h2><div class="rowh"><label class="grow">กิโลกรัม<input id="kg" inputmode="decimal" value="${e(S.state.weights[mon]?.kg || '')}"></label><button class="big" ${act('savekg', mon)}>จด</button></div>${ws.map(([d, r]) => `<p class="kgr"><span>สัปดาห์ ${th(d)}</span><b>${e(r.kg)} กก.</b></p>`).join('')}</div>` : ''}
${sick ? '' : `<div class="ans"><span></span><span>${CHIPS[U.chip][0]}</span></div><p class="bub">${CHIPS[U.chip][1]}</p><div class="opts">${CHIPS.map((c, i) => `<button ${act('chip', i)} aria-pressed="${U.chip === i}">${c[0]}</button>`).join('')}</div>`}</div>${foot}</div>`;
}

// ---------- แจ้งเตือนและตั้งค่า ----------
function remind() {
  const on = !!S.link.url;
  const rows = C.live(S.state, 'goals').map(g => { const r = g.remind, o = U.open === g.id, n = r.days.filter(Boolean).length;
    return `<div class="rem"><div class="task"><button class="main" ${act('openrem', g.id)} aria-expanded="${o}"><i class="dot" style="background:${col(g.color)}"></i><span class="grow"><b>${e(g.name)}</b><small>${!r.on ? 'ปิดอยู่' : (n === 7 ? 'ทุกวัน' : n ? DAY.filter((_, i) => r.days[i]).join(' ') : 'ยังไม่เลือกวัน') + (r.until ? ` ถึง ${th(r.until)}` : ' ไม่มีวันจบ')}</small></span><b class="time">${e(r.time)}</b></button><button class="sw" role="switch" aria-checked="${!!r.on}" aria-label="เตือน ${e(g.name)}" ${act('remon', g.id)}><i></i></button></div>${o ? `<div class="remf">${dayPick(r.days, 'remday', g.color, g.id)}<div class="two2"><label>เวลา<input type="time" id="r-time" data-r="time" data-g="${e(g.id)}" value="${e(r.time)}"></label><label>เตือนไปจนถึง<input type="date" id="r-until" data-r="until" data-g="${e(g.id)}" value="${e(r.until)}"></label></div></div>` : ''}</div>`; }).join('');
  return `<div class="plain pink"><header class="sub"><a class="ib" href="#home" aria-label="กลับหน้าแรก">${icon.back}</a><h1>ให้โมจิเตือนตอนไหน</h1></header><div class="scroll rems" data-keep="rem"><a class="mailst" href="#settings">${on ? '<b>อีเมล</b> เชื่อมแล้ว แตะเพื่อดูการตั้งค่า' : '<b>อีเมล</b> ยังไม่ได้เชื่อม แตะเพื่อเปิดใช้'}</a><div class="sheet">${rows || '<p class="empty">เพิ่มเป้าหมายก่อน แล้วค่อยตั้งเวลา</p>'}<p class="hint">ข้อที่เช็กแล้วไม่เตือนซ้ำ ถ้าโมจิพักอยู่ จะส่งวันละ 1 ฉบับตอน 09:00 ชวนกลับมาปลุก</p></div></div></div>`;
}
function settings() {
  const s = S.sync, on = !!S.link.url;
  return `<div class="plain pink"><header class="sub"><a class="ib" href="#remind" aria-label="กลับ">${icon.back}</a><h1>ตั้งค่า</h1></header><div class="scroll rems" data-keep="set"><div class="sheet form"><h2>อีเมลเตือน และใช้หลายเครื่อง</h2>${on ? `<p>${s.status === 'error' ? `<span class="err">ซิงก์ไม่สำเร็จ: ${e(s.error)}</span>` : s.at ? `ซิงก์ล่าสุด ${s.at.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.` : 'กำลังซิงก์'}</p><div class="opts"><button ${act('syncnow')}>ซิงก์เดี๋ยวนี้</button><button ${act('mailtest')}>ส่งอีเมลทดสอบ</button><button ${act('unlink')}>เลิกเชื่อมเครื่องนี้</button></div>` : `<p>ใช้บัญชี Google ของคุณเอง ทำครั้งเดียว แล้วใส่ลิงก์กับรหัสเดียวกันในทุกเครื่อง <a href="https://github.com/${e(repo())}" ${repo() ? '' : 'hidden'} target="_blank" rel="noopener">เปิดวิธีทำ</a></p><label>ลิงก์เว็บแอป<input id="s-url" data-x="url" value="${e(U.extra?.url)}" placeholder="https://script.google.com/macros/s/.../exec" autocapitalize="off" autocorrect="off"></label><label>รหัสเชื่อมต่อ<input id="s-token" data-x="token" value="${e(U.extra?.token)}" autocomplete="off" autocapitalize="off" autocorrect="off"></label><button class="big" ${act('link')}>เชื่อม</button>`}${U.note ? `<p class="note2" role="status">${e(U.note)}</p>` : ''}</div>
<div class="sheet form"><h2>สำรองข้อมูล</h2><p>ข้อมูลอยู่ในเครื่องนี้ ถ้ายังไม่เชื่อมอีเมล ควรเก็บไฟล์สำรองไว้เดือนละครั้ง</p><div class="opts"><button ${act('export')}>เก็บไฟล์สำรอง</button><label class="btn">เปิดไฟล์สำรอง<input type="file" id="f-import" accept="application/json,.json"></label></div></div></div></div>`;
}
const repo = () => { const m = location.hostname.match(/^([\w-]+)\.github\.io$/); return m ? `${m[1]}/${location.pathname.split('/')[1]}#readme` : ''; };

// ---------- วาดหน้าจอ ----------
const PAGES = { home, goals, works, diary, habits, coach, remind, settings }, TABS = [['home', 'วันนี้'], ['goals', 'เป้าหมาย'], ['works', 'ผลงาน'], ['diary', 'ไดอารี'], ['coach', 'โค้ช']];
const page = () => { const p = location.hash.slice(1); return Object.hasOwn(PAGES, p) ? p : 'home'; };
let shown = '';
function draw() {
  const p = page(), keep = {}, f = document.activeElement, fk = f && f !== document.body && app.contains(f) ? (f.id ? '#' + f.id : f.dataset.a ? `[data-a="${f.dataset.a}"]${f.dataset.v === undefined ? '' : `[data-v="${CSS.escape(f.dataset.v)}"]`}` : '') : '', sel = f?.id && 'selectionStart' in f ? [f.selectionStart, f.selectionEnd] : null;
  app.querySelectorAll('[data-keep]').forEach(x => { keep[x.dataset.keep] = [x.scrollTop, x.scrollLeft]; });
  const tab = p === 'habits' ? 'diary' : p === 'remind' || p === 'settings' ? 'home' : p;
  app.className = 'p-' + tab;
  app.innerHTML = `<main>${PAGES[p]()}</main><nav class="tabs" aria-label="เมนูหลัก">${TABS.map(t => `<a href="#${t[0]}" class="t-${t[0]}" ${tab === t[0] ? 'aria-current="page"' : ''}>${t[1]}</a>`).join('')}</nav>${U.toast ? `<div class="toast" role="status">${e(U.toast)}</div>` : ''}`;
  app.querySelectorAll('[data-keep]').forEach(x => {
    const k = keep[x.dataset.keep];
    if (k && shown === p) [x.scrollTop, x.scrollLeft] = k;
    else if ('now' in x.dataset) { const r = x.querySelector('#now'); if (r) x.scrollTop = r.offsetTop - x.clientHeight * 0.65; }
  });
  if (fk && shown === p) { const n = app.querySelector(fk); if (n) { n.focus({ preventScroll: true }); if (sel && n.value !== undefined) try { n.setSelectionRange(...sel); } catch { /* ช่องบางชนิดไม่รองรับ */ } } }
  shown = p;
  app.querySelectorAll('img[data-photo]').forEach(async i => { try { const u = await S.getPhoto(i.dataset.photo); if (u) i.src = u; else i.replaceWith('ยังไม่มีรูปในเครื่องนี้'); } catch { i.replaceWith('โหลดรูปไม่ได้'); } });
}
let tt; const toast = m => { U.toast = m; draw(); clearTimeout(tt); tt = setTimeout(() => { U.toast = ''; draw(); }, 2600); };

const G = id => S.state.goals[id], strip = ({ t, id, ...r }) => r; // eslint-disable-line no-unused-vars
const setLog = (id, date, v) => S.save('log', date + '|' + id, { v: v ? 1 : 0 });
const endRest = () => { const r = C.activeRest(S.state); if (r) S.save('rest', r.id, r.from >= T ? { from: r.from, to: r.from, del: 1 } : { from: r.from, to: C.addDays(T, -1) }); };
const toYm = s => [+s.slice(0, 4), +s.slice(5, 7) - 1];
const shift = ([y, m], n) => { const d = new Date(Date.UTC(y, m + n, 1)); return [d.getUTCFullYear(), d.getUTCMonth()]; };
const order = c => Math.max(0, ...Object.values(S.state[c]).map(r => r.order || 0)) + 1;
const flip = (d, i) => d.map((x, k) => k === i ? (x ? 0 : 1) : x);
const closeForm = () => { U.form = null; };
const softDel = (c, id) => S.save(c, id, { ...strip(S.state[c][id]), del: 1 });

const A = {
  done(id) { if (G(id).kind === 'diary' && !C.isDone(S.state, id, T) && !S.state.diary[T]) { U.ddate = T; location.hash = 'diary'; return; } setLog(id, T, !C.isDone(S.state, id, T)); },
  pay(id) { const k = T + '|' + id; S.save('makeup', k, { v: S.state.makeup[k]?.v ? 0 : 1 }); },
  homeview(v) { U.home = v; }, poke() { U.poke = !U.poke; },
  rest() { U.poke = false; U.home = 'day'; S.save('rest', S.newId('r'), { from: T, to: '' }); }, wake() { endRest(); },
  pick(i) { U.pick.has(+i) ? U.pick.delete(+i) : U.pick.add(+i); },
  plant() { STARTERS().forEach((g, i) => { if (U.pick.has(i)) S.save('goals', S.newId('g'), makeGoal(g, i + 1)); }); navigator.storage?.persist?.(); },
  newgoal() { U.form = { type: 'goal', name: '', how: '', color: COLORS[C.live(S.state, 'goals').length % 7], days: ALL, start: T, end: '', which: 'end', ym: toYm(T) }; },
  editgoal(id) { const g = G(id); U.form = { type: 'goal', id, name: g.name, how: g.how, color: g.color, days: C.daysOf(g), start: g.start, end: g.end, which: 'end', ym: toYm(g.end && g.end > T ? g.end : T) }; },
  closeform: closeForm, color(c) { U.form.color = c; }, fday(i) { U.form.days = flip(U.form.days, +i); }, which(w) { U.form.which = w; const d = U.form[w]; if (d && d >= T) U.form.ym = toYm(d); },
  calmove(n) { U.form.ym = shift(U.form.ym, +n); }, noend() { U.form.end = ''; },
  date(s) { const f = U.form; if (f.which === 'end') f.end = s; else { f.start = s; if (f.end && f.end < s) f.end = ''; } },
  savegoal() {
    const f = U.form, name = f.name.trim(); if (!name) { f.err = 'ใส่ชื่อเป้าหมายก่อนนะ'; return; } if (!f.days.some(Boolean)) { f.err = 'เลือกวันที่จะทำอย่างน้อย 1 วัน'; return; }
    const how = f.how.trim();
    if (!f.id) S.save('goals', S.newId('g'), makeGoal({ ...f, name, how }, order('goals')));
    else {
      const g = strip(G(f.id)), same = String(C.daysOf(g)) === String(f.days);
      const start = g.start < T ? g.start : f.start;
      S.save('goals', f.id, { ...g, name, how, color: f.color, start, end: f.end, sched: g.start >= T ? [{ from: start, days: f.days }] : same ? g.sched : C.withDays(g, f.days, T),
        remind: { ...g.remind, days: String(g.remind.days) === String(C.daysOf(g)) ? f.days : g.remind.days, until: g.remind.until === g.end ? f.end : g.remind.until } });
    }
    closeForm(); toast('บันทึกเป้าหมายแล้ว');
  },
  delgoal() { if (!confirm('ลบเป้าหมายนี้? สถิติเดิมยังอยู่ในตารางนิสัย')) return; const id = U.form.id; closeForm(); S.save('goals', id, { ...strip(G(id)), del: T }); },
  newwork() { U.form = { type: 'work', name: '', text: '', kind: KIND[0], date: T }; }, editwork(id) { U.form = { ...S.state.works[id], type: 'work', id }; }, kind(k) { U.form.kind = k; },
  async savework() {
    const f = U.form, name = f.name.trim(); if (!name) { f.err = 'ใส่ชื่อผลงานก่อนนะ'; return; }
    let photo = f.photo || ''; try { if (f.preview) { photo = S.newId('p'); await S.putPhoto(photo, f.preview); } } catch { f.err = 'บันทึกรูปไม่ได้ พื้นที่ในเครื่องอาจเต็ม'; return; }
    S.save('works', f.id || S.newId('w'), { name, text: f.text.trim(), kind: f.kind, date: C.isDate(f.date) ? f.date : T, photo }); closeForm(); toast('แปะลงสมุดแล้ว');
  },
  delwork() { if (confirm('ลบผลงานนี้?')) { softDel('works', U.form.id); closeForm(); } },
  newcontest() { U.form = { type: 'contest', name: '', date: '', kind: CSTAT[0] }; }, editcontest(id) { U.form = { ...S.state.contests[id], type: 'contest', id }; },
  savecontest() { const f = U.form, name = f.name.trim(); if (!name) return; S.save('contests', f.id || S.newId('c'), { name, date: C.isDate(f.date) ? f.date : '', kind: f.kind, order: f.order || order('contests') }); closeForm(); },
  delcontest() { if (confirm('ลบงานแข่งนี้?')) { softDel('contests', U.form.id); closeForm(); } },
  dday(n) { const d = C.addDays(U.ddate, +n); if (d <= T) U.ddate = d; }, mood(i) { U.draft.mood = U.draft.mood === +i ? null : +i; },
  savediary() {
    const d = U.draft, text = d.text.trim(); if (!text && d.mood === null) { toast('เลือกอารมณ์หรือเขียนสักบรรทัดก่อนนะ'); return; }
    S.save('diary', d.date, { mood: d.mood, text, goal: d.goal });
    C.live(S.state, 'goals').filter(g => g.kind === 'diary' && C.inSpan(g, d.date)).forEach(g => setLog(g.id, d.date, true));
    U.draft = null; toast('เก็บลงไดอารีแล้ว');
  },
  letter() { U.letter = !U.letter; }, nextletter() { U.letterN = (U.letterN || 0) + 1; },
  set(v) { U.set = v; closeForm(); }, view(v) { U.view = v; closeForm(); }, move(n) { U.ym = U.view === 'year' ? [U.ym[0] + +n, U.ym[1]] : shift(U.ym, +n); }, openmonth(m) { U.ym = [U.ym[0], +m]; U.view = wide.matches ? 'month' : 'sum'; },
  cell(v) { const [id, date] = v.split('|'); if (C.canEdit(date, T)) setLog(id, date, !C.isDone(S.state, id, date)); },
  newhabit() { U.form = { type: 'habit', name: '', color: COLORS[C.live(S.state, 'habits').length % 7] }; U.focus = '#h-name'; }, edithabit(id) { U.form = { ...S.state.habits[id], type: 'habit', id }; },
  savehabit() { const f = U.form, name = f.name.trim(); if (!name) { f.err = 'ใส่ชื่อนิสัยก่อนนะ'; return; } S.save('habits', f.id || S.newId('h'), { name, color: f.color, start: f.start || T, order: f.order || order('habits') }); closeForm(); },
  delhabit() { if (confirm('ลบนิสัยนี้? สถิติเดิมยังดูได้ในสรุป')) { softDel('habits', U.form.id); closeForm(); } },
  answer(t) { S.save('meta', 'coach', { a: [...(S.state.meta.coach?.a || []), t] }); }, askback() { S.save('meta', 'coach', { a: S.state.meta.coach.a.slice(0, -1) }); }, askagain() { S.save('meta', 'coach', { a: [] }); }, chip(i) { U.chip = +i; },
  savekg(w) { const n = parseFloat(document.getElementById('kg').value.replace(',', '.')); if (!(n > 20 && n < 400)) { toast('ใส่ตัวเลขน้ำหนักเป็นกิโลกรัมนะ'); return; } S.save('weights', w, { kg: Math.round(n * 10) / 10 }); toast('จดแล้ว ชั่งใหม่สัปดาห์หน้านะ'); },
  openrem(id) { U.open = U.open === id ? null : id; }, remon(id) { const g = strip(G(id)); S.save('goals', id, { ...g, remind: { ...g.remind, on: !g.remind.on } }); },
  remday(v) { const [id, i] = v.split(','), g = strip(G(id)); S.save('goals', id, { ...g, remind: { ...g.remind, days: flip(g.remind.days, +i) } }); },
  async link() {
    const url = (U.extra?.url || '').trim(), token = (U.extra?.token || '').trim();
    if (!S.validUrl(url)) { U.note = 'ลิงก์ต้องขึ้นต้นด้วย https://script.google.com/macros/s/ และลงท้ายด้วย /exec'; return; }
    U.note = 'กำลังเชื่อม'; draw();
    try { await S.connect(url, token); U.extra = null; U.note = S.sync.status === 'error' ? '' : 'เชื่อมแล้ว'; } catch (x) { U.note = x instanceof TypeError ? 'ติดต่อไม่ได้ ตรวจลิงก์ และตรวจว่าเลือก Who has access เป็น Anyone' : x.message; }
  },
  async syncnow() { U.note = ''; await S.run(); }, async mailtest() { try { await S.testMail(); U.note = 'ส่งแล้ว ลองดูในกล่องจดหมาย'; } catch (x) { U.note = 'ส่งไม่ได้: ' + x.message; } },
  unlink() { if (confirm('เลิกเชื่อมเครื่องนี้? ข้อมูลในเครื่องยังอยู่')) { S.disconnect(); U.note = ''; } },
  async export() { const b = new Blob([await S.exportAll()], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `mochi-backup-${T}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); }
};

app.addEventListener('click', async ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
  await A[b.dataset.a]?.(b.dataset.v); draw();
  if (U.focus) { app.querySelector(U.focus)?.focus(); U.focus = ''; }
});
app.addEventListener('input', ev => {
  const t = ev.target;
  if (t.dataset.f && U.form) U.form[t.dataset.f] = t.value;
  else if (t.dataset.d) U.draft[t.dataset.d] = t.value;
  else if (t.dataset.x) (U.extra ??= {})[t.dataset.x] = t.value;
});
app.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.dataset.r) { const g = strip(G(t.dataset.g)); if (t.dataset.r === 'time' && !t.value) return draw(); S.save('goals', t.dataset.g, { ...g, remind: { ...g.remind, [t.dataset.r]: t.value } }); }
  if (t.id === 'f-photo' && t.files[0]) { try { U.form.preview = await S.shrink(t.files[0]); U.form.err = ''; } catch { U.form.err = 'เปิดรูปนี้ไม่ได้ ลองรูปอื่นนะ'; } draw(); }
  if (t.id === 'f-import' && t.files[0]) { try { await S.importAll(await t.files[0].text()); toast('ดึงข้อมูลกลับมาแล้ว'); } catch (x) { toast(x instanceof SyntaxError ? 'อ่านไฟล์นี้ไม่ได้' : x.message); } }
});
addEventListener('hashchange', () => { closeForm(); U.poke = false; U.note = ''; draw(); });
wide.addEventListener('change', draw);
function wakeUp() { const n = C.todayStr(); if (n !== T) { if (U.ddate === T) U.ddate = n; T = n; U.ym = toYm(T); draw(); } }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { wakeUp(); S.later(200); } });
addEventListener('online', () => S.later(200));
setInterval(wakeUp, 30000);
// ซิงก์เสร็จระหว่างที่กำลังพิมพ์: ข้อความที่พิมพ์อยู่เก็บไว้ใน U แล้ว วาดใหม่ได้โดยไม่หาย
S.onChange(draw);
draw(); S.run();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
