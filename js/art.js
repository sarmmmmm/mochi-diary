const INK = '#4A2F3A';

export function mochi(petals, { asleep, blanket, joy }) {
  const n = petals.length || 5, rx = Math.min(23, 78 * Math.sin(Math.PI / Math.max(n, 3)) * 0.62), list = petals.length ? petals : Array(5).fill('#FFF3F5');
  const eyes = asleep ? `<path d="M150 290Q160 302 170 290M220 290Q230 302 240 290"/><path d="M284 238h13l-13 15h13" stroke-width="3.5"/><path d="M308 208h18l-18 21h18"/>`
    : joy ? '<path d="M150 295Q160 282 170 295M220 295Q230 282 240 295"/>' : '';
  return `<svg class="mochi" viewBox="82 52 252 326" role="img" aria-label="${asleep ? 'โมจิกำลังหลับ' : joy ? 'โมจิดอกบานเต็มที่' : 'โมจิ'}">
<ellipse cx="195" cy="358" rx="112" ry="13" fill="#C95676" opacity=".38"/>
<path d="M195 232C191 212 199 196 195 172" fill="none" stroke="#5DA377" stroke-width="8" stroke-linecap="round"/>
<path d="M195 218C170 222 154 208 152 190C176 188 192 200 195 218Z" fill="#7CC596"/><path d="M196 210C218 212 234 200 238 182C214 180 200 192 196 210Z" fill="#94D5AA"/>
<g stroke="${INK}" stroke-width="2.5">${list.map((c, i) => `<ellipse cx="195" cy="92" rx="${rx.toFixed(1)}" ry="31" fill="${c}" transform="rotate(${(360 / n * i).toFixed(2)} 195 132)"/>`).join('')}<circle cx="195" cy="132" r="20" fill="#FFE59A"/></g>
<path d="M195 226C252 226 298 270 298 318C298 352 262 362 195 362C128 362 92 352 92 318C92 270 138 226 195 226Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
<path d="M95 322C102 346 138 351 195 351C252 351 288 346 295 322C295 350 262 360 195 360C128 360 95 350 95 322Z" fill="#F3DDE6"/>
<ellipse cx="136" cy="308" rx="14" ry="9" fill="#F9A9BD"/><ellipse cx="254" cy="308" rx="14" ry="9" fill="#F9A9BD"/>
${eyes ? `<g fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${eyes}</g>` : `<g fill="${INK}"><ellipse cx="160" cy="292" rx="7" ry="9"/><ellipse cx="230" cy="292" rx="7" ry="9"/><circle cx="163" cy="288" r="2.6" fill="#fff"/><circle cx="233" cy="288" r="2.6" fill="#fff"/></g>`}
${blanket ? `<path d="M93 330C130 320 260 320 297 330C296 354 262 363 195 363C128 363 94 354 93 330Z" fill="#CDB4EC" stroke="${INK}" stroke-width="3"/><path d="M93 330C130 320 260 320 297 330L296 340C260 331 130 331 94 340Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/>` : ''}
<path d="M184 304Q189.500 313 195 305Q200.500 313 206 304" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/></svg>`;
}

export const cloth = `<svg class="cloth" aria-hidden="true" viewBox="0 0 390 100" preserveAspectRatio="none"><path d="M0 34Q195 0 390 34V100H0Z" fill="#fff"/></svg>`;

export const coachMochi = `<svg aria-hidden="true" width="128" height="98" viewBox="0 0 128 98"><path d="M64 36C62 28 66 22 64 16" fill="none" stroke="#5DA377" stroke-width="5" stroke-linecap="round"/><path d="M64 24C52 26 44 18 44 8 56 8 64 14 64 24Z" fill="#7CC596" stroke="${INK}" stroke-width="2"/><path d="M64 22C76 24 84 16 84 6 72 6 64 12 64 22Z" fill="#94D5AA" stroke="${INK}" stroke-width="2"/><path d="M64 34C94 34 116 58 116 82 116 94 112 98 100 98H28C16 98 12 94 12 82 12 58 34 34 64 34Z" fill="#fff" stroke="${INK}" stroke-width="2.5"/><path d="M22 57C44 44 84 44 106 57L110 66C84 53 44 53 18 66Z" fill="#F493AD" stroke="${INK}" stroke-width="2"/><circle cx="47" cy="75" r="4.500" fill="${INK}"/><circle cx="81" cy="75" r="4.500" fill="${INK}"/><path d="M58 80q3 5 6 0 3 5 6 0" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/><ellipse cx="34" cy="84" rx="7" ry="4.500" fill="#F9A9BD"/><ellipse cx="94" cy="84" rx="7" ry="4.500" fill="#F9A9BD"/></svg>`;

export const MOODS = [
  ['ดีมาก', '#FFD15C', 'M17 29q3-5 6 0M35 29q3-5 6 0', 'M22 35q7 8 14 0'], ['ภูมิใจ', '#F7A9BD', 'M20 28v1M38 28v1', 'M23 36q6 5 12 0'],
  ['เฉย ๆ', '#FFFFFF', 'M20 28v1M38 28v1', 'M24 38h10'], ['เหนื่อย', '#A9CFF1', 'M17 29h6M35 29h6', 'M25 39q4-3 8 0'], ['ท้อ', '#BDB4E8', 'M17 27q3 4 6 0M35 27q3 4 6 0', 'M23 40q6-6 12 0']];
export const mood = (i, on) => `<svg aria-hidden="true" width="58" height="58" viewBox="0 0 58 58"><path d="M29 7C43 7 53 20 53 33C53 46 43 50 29 50C15 50 5 46 5 33C5 20 15 7 29 7Z" fill="${MOODS[i][1]}" stroke="${on ? '#B02450' : INK}" stroke-width="${on ? 4 : 2}"/><path d="${MOODS[i][2]}" fill="none" stroke="${INK}" stroke-width="3.500" stroke-linecap="round"/><path d="${MOODS[i][3]}" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/></svg>`;

export const tick = (color, on, line = INK, size = 34) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14.500" fill="${on ? color : '#fff'}" stroke="${on ? INK : line}" stroke-width="2"/>${on ? `<path d="M10.500 17.500l4.500 4.500 8.500-9.500" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}</svg>`;
export const flower = `<svg class="fl" aria-hidden="true" viewBox="0 0 36 36"><g fill="#FFD768" stroke="${INK}" stroke-width="1.4"><circle cx="18" cy="8.500" r="6.500"/><circle cx="27" cy="15" r="6.500"/><circle cx="23.500" cy="25.500" r="6.500"/><circle cx="12.500" cy="25.500" r="6.500"/><circle cx="9" cy="15" r="6.500"/></g><circle cx="18" cy="18" r="9" fill="#FFD768"/></svg>`;
const ic = (d, f = 'none') => `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="${f}" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const icon = {
  bell: ic('<path d="M5 17h14c-1.500-2-2-3.500-2-7a5 5 0 0 0-10 0c0 3.500-.5 5-2 7z"/><path d="M10 20.500h4"/>', '#FFE59A'),
  pen: ic('<path d="M4 20l1.200-5L16 4.200 19.800 8 9 18.800z"/><path d="M13.500 6.700l3.800 3.800"/>', '#FFE08A'),
  back: ic('<path d="M15 5l-7 7 7 7"/>'), next: ic('<path d="M9 5l7 7-7 7"/>')
};
export const envelope = `<svg aria-hidden="true" width="66" height="48" viewBox="0 0 66 48"><rect x="2" y="3" width="62" height="42" rx="4" fill="#FFFAF0" stroke="${INK}" stroke-width="2.500"/><path d="M3 6l30 21L63 6" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/><path d="M33 36c-8-5-10-9-8-12.500 2-3 6-2.500 8 .8 2-3.300 6-3.800 8-.8 2 3.500 0 7.500-8 12.500z" fill="#D63C68"/></svg>`;
