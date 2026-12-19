// Draws every graphic on the profile and refreshes the "on the bench" list.
// No dependencies, no secrets: GITHUB_TOKEN is the one GitHub gives each Action run.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { glyphs, icons, qr } = JSON.parse(readFileSync(join(root, 'scripts/shapes.json'), 'utf8'));
const LOGIN = 'Everjoegr8';

// Neon glass from teal to violet, with danfo yellow for the things that move.
const TEAL = '#4FE3E8', VIOLET = '#8B6CF6', YEL = '#FFC20E', NIGHT = '#0E131B';
const THEMES = {
  dark: { text: '#EEF2F8', soft: '#98A3B3', line: '#2B3543', panel: '#131A24', panel2: '#1A2330', chip: '#1C2531', head: '#4FE3E8', a: TEAL, b: VIOLET, tile: .22, track: '#263040', langs: ['#4C8DF5', '#9A7BFA', YEL, '#4FE3E8', '#5B6675'] },
  light: { text: '#1B2230', soft: '#586374', line: '#D3DAE4', panel: '#FFFFFF', panel2: '#F3F6FC', chip: '#F4F7FB', head: '#087585', a: '#0E9FB0', b: '#6A48E0', tile: .16, track: '#E3E8F0', langs: ['#2F6FE0', '#7C5CF0', '#E9AE00', '#12A5B5', '#8D97A5'] },
};
const BRAND = { react: '#61DAFB', typescript: '#3178C6', vite: '#9B5CFF', tailwindcss: '#06B6D4', electron: '#5FB3C0', nestjs: '#E0234E', nodedotjs: '#5FA04E', laravel: '#FF2D20', php: '#777BB4', python: '#4B8BBE', postgresql: '#5B85EE', prisma: null, redis: '#FF4438', mysql: '#5C97C2', docker: '#2496ED', githubactions: '#2088FF', erpnext: '#0089FF', arduino: '#00979D', espressif: '#E7352C' };

/* ---------- lettering as outlines (GitHub blocks web fonts inside images) ---------- */
const n = (v) => +v.toFixed(1);
const glyph = (font, c) => glyphs[font][c] ?? glyphs[font]['?'];
const width = (s, size, font) => [...s].reduce((w, c) => w + glyph(font, c)[0], 0) * size / 1000;
const fit = (s, font, w) => w / width(s, 1, font);
function outline(s, x, y, size, font) {
  const k = size / 1000; let pen = x, d = '';
  for (const c of s) {
    const [adv, p] = glyph(font, c);
    d += p.replace(/([MLQC])([^MLQCZ]*)/g, (_, cmd, nums) =>
      cmd + nums.trim().split(/\s+/).map((v, i) => n(i % 2 ? y - v * k : pen + v * k)).join(' '));
    pen += adv * k;
  }
  return d;
}
function type(s, x, y, size, font, fill, anchor = 'start') {
  const w = width(s, size, font);
  return `<path fill="${fill}" d="${outline(s, anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, y, size, font)}"/>`;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (w, h, title, body, css = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>` +
  (css ? `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}.move{display:none}.still{display:inline!important}}</style>` : '') + body + '</svg>\n';
const save = (name, s) => writeFileSync(join(root, 'assets', name), s);
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

/* ---------- glass ---------- */
const grad = (id, x1, y1, x2, y2, a, b) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
// A panel whose edge carries a light that runs round it, then rests.
const glassDefs = (W, H, t) => `<defs>${grad('e', 0, 0, W, H, t.a, t.b)}${grad('p', 0, 0, W * .4, H, t.panel2, t.panel)}</defs>`;
const glass = (W, H, t, delay = 0, r = 12) => `<path d="${rr(1.5, 1.5, W - 3, H - 3, r)}" fill="url(#p)" stroke="${t.line}" stroke-width="1.5"/>` +
  `<path class="run move" style="animation-delay:${delay.toFixed(1)}s" pathLength="100" d="${rr(1.5, 1.5, W - 3, H - 3, r)}" fill="none" stroke="url(#e)" stroke-width="2.5" stroke-dasharray="0 100"/>`;
const runCss = '.run{animation:run 9s ease-in-out infinite both}@keyframes run{0%{stroke-dasharray:0 100;stroke-dashoffset:0}12%{stroke-dasharray:26 100;stroke-dashoffset:-10}32%,100%{stroke-dasharray:0 100;stroke-dashoffset:-100}}';

/* ---------- the pass ---------- */
// Guilloche: the fine rosette printed on banknotes and security passes.
function rosette(R, petals, depth, turns) {
  let d = '';
  for (let t = 0; t < turns; t++) {
    const shift = t * 2 * Math.PI / turns / petals;
    for (let i = 0; i <= 180; i++) {
      const a = i / 180 * 2 * Math.PI, r = R * (1 - depth + depth * Math.cos(petals * (a + shift)));
      d += (i ? 'L' : 'M') + n(r * Math.cos(a)) + ' ' + n(r * Math.sin(a));
    }
    d += 'Z';
  }
  return d;
}
const ROLES = ['Systems architect', 'Mechatronics engineer', 'Software engineer', 'IT consultant', 'Full-stack developer', 'Founder, ERATechnologiz'];
function typing(x, y, size) {
  const font = 'bold', each = 3.6, total = each * ROLES.length; let defs = '', out = '';
  ROLES.forEach((role, r) => {
    const times = [0], vals = [0], at = (s) => +(s / total).toFixed(4), start = r * each; let w = 0;
    if (r) { times.push(at(start)); vals.push(0); }
    const chars = [...role], stepIn = Math.min(0.055, 1.3 / chars.length);
    chars.forEach((c, i) => { w += glyph(font, c)[0] * size / 1000; times.push(at(start + (i + 1) * stepIn)); vals.push(n(w + 5)); });
    const keep = vals.slice(-chars.length);
    for (let i = 1; i <= chars.length; i++) { times.push(at(start + each - 0.5 + i * 0.45 / chars.length)); vals.push(i === chars.length ? 0 : keep[chars.length - 1 - i]); }
    const anim = (attr, v) => `<animate attributeName="${attr}" dur="${total.toFixed(1)}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${times.join(';')}" values="${v.join(';')}"/>`;
    defs += `<clipPath id="r${r}"><rect x="${x - 1}" y="${y - size}" width="0" height="${size * 1.4}">${anim('width', vals)}</rect></clipPath>`;
    out += `<g clip-path="url(#r${r})">${type(role, x, y, size, font, TEAL)}<rect y="${n(y - size * .82)}" width="2.5" height="${size}" fill="${YEL}" x="${x}">${anim('x', vals.map((v) => n(x + Math.max(0, v - 4))))}</rect></g>`;
  });
  return `<defs>${defs}</defs><g class="move">${out}</g><g class="still" style="display:none">${type(ROLES[0], x, y, size, font, TEAL)}</g>`;
}
// Dark squares on white: a light-on-dark code looks slicker but many phones refuse it.
function qrCode(x, y, size) {
  const pad = size * .085, u = (size - 2 * pad) / qr.length, g = 11, L = 24, e = size + g; let d = '';
  qr.forEach((row, j) => { for (const m of row.matchAll(/1+/g)) d += `M${(x + pad + m.index * u).toFixed(2)} ${(y + pad + j * u).toFixed(2)}h${(m[0].length * u).toFixed(2)}v${(u + .04).toFixed(2)}h${(-m[0].length * u).toFixed(2)}z`; });
  const brackets = `M${x - g} ${y - g + L}v${8 - L}q0-8 8-8h${L - 8}M${x + e - L} ${y - g}h${L - 8}q8 0 8 8v${L - 8}M${x + e} ${y + e - L}v${L - 8}q0 8-8 8h${8 - L}M${x - g + L} ${y + e}h${8 - L}q-8 0-8-8v${8 - L}`;
  return `<path d="${rr(x, y, size, size, 8)}" fill="#fff"/><path d="${d}" fill="${NIGHT}"/><path class="lock" style="transform-origin:${x + size / 2}px ${y + size / 2}px" d="${brackets}" fill="none" stroke="url(#e)" stroke-width="3.5" stroke-linecap="round"/>` +
    `<g class="beam move" style="--s:${size - 8}px"><rect x="${x - 6}" y="${y + 3}" width="${size + 12}" height="3" rx="1.5" fill="${YEL}"/><rect x="${x}" y="${y - 19}" width="${size}" height="22" fill="url(#glow)"/></g>`;
}
function stamp(cx, cy, k) {
  const ink = `<rect x="-82" y="-33" width="164" height="66" rx="9" fill="none" stroke="url(#st)" stroke-width="4"/><rect x="-75" y="-26" width="150" height="52" rx="5" fill="none" stroke="url(#st)" stroke-width="1.5"/>${type('CLEARED', 0, -3, 21, 'wide', 'url(#st)', 'middle')}${type('TO BUILD', 0, 18, 18, 'wide', 'url(#st)', 'middle')}`;
  return `<g transform="translate(${cx} ${cy}) rotate(-9) scale(${k})"><g class="stamp"><g filter="url(#blur)" opacity=".55">${ink}</g>${ink}</g></g>`;
}
// A small danfo, 46 wide, wheels on y=0, headlight on.
const wheel = (x) => `<circle cx="${x}" cy="-3" r="4.5" fill="#fff" stroke="${NIGHT}" stroke-width="2.5"/>`;
const bus = `<path class="lamp" d="M45-9l44-9v20z" fill="url(#lamp)"/><path d="M3-25h33q5 0 7 5l3 8v8H0v-18q0-3 3-3z" fill="${YEL}"/><path d="M0-12h46v2.4H0zM0-8h46v2.4H0z" fill="${NIGHT}"/><path d="M4-22h8v7H4zM14-22h8v7h-8zM24-22h8v7h-8zM34-22h2q3 0 4 3l1.5 4H34z" fill="${NIGHT}"/>${wheel(10)}${wheel(36)}`;
function route(x1, x2, y, size) {
  const stops = [x1, (x1 + x2) / 2, x2], words = ['Concept', 'Architecture', 'Deployment'], line = `M${x1} ${y}H${x2}`;
  return `<path d="${line}" stroke="#34404F" stroke-width="3" stroke-dasharray="6 6"/><path class="trail" pathLength="100" d="${line}" stroke="url(#rt)" stroke-width="3.5" stroke-dasharray="100 100"/>` +
    stops.map((s, i) => `<circle cx="${s}" cy="${y}" r="6" fill="${NIGHT}" stroke="${[TEAL, '#6DA8EF', VIOLET][i]}" stroke-width="3"/>` + type(words[i], i === 0 ? s - 7 : i === 2 ? s + 7 : s, y + size + 14, size, 'bold', '#EEF2F8', ['start', 'middle', 'end'][i])).join('') +
    `<g class="bus" style="--a:${x1 - 6}px;--b:${stops[1] - 23}px;--c:${x2 - 40}px"><g transform="translate(0 ${y - 5})">${bus}</g></g>`;
}
const passCss = `.spin{animation:spin 140s linear infinite}.back{animation-direction:reverse;animation-duration:190s}@keyframes spin{to{transform:rotate(360deg)}}
.edge{animation:edge 7s linear infinite}@keyframes edge{to{stroke-dashoffset:-100}}
.shine{animation:shine 9s ease-in-out 1s infinite both}@keyframes shine{0%{transform:translateX(-260px) skewX(-18deg)}22%,100%{transform:translateX(1150px) skewX(-18deg)}}
.name{animation:name .9s cubic-bezier(.2,.7,.2,1) both}@keyframes name{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.lock{animation:lock 3s ease-in-out infinite}@keyframes lock{50%{transform:scale(1.025);opacity:.65}}
.beam{animation:beam 9s ease-in-out .5s infinite both}@keyframes beam{0%{transform:none;opacity:0}2%{opacity:1}13%{transform:translateY(var(--s));opacity:1}15%,100%{transform:translateY(var(--s));opacity:0}}
.stamp{animation:stamp .34s cubic-bezier(.3,0,.2,1) 2s both}@keyframes stamp{0%{transform:scale(2.1);opacity:0}70%{transform:scale(.95);opacity:1}100%{transform:none;opacity:1}}
.bus{transform:translateX(var(--a));animation:bus 14s cubic-bezier(.5,0,.3,1) 2.5s infinite}@keyframes bus{0%,5%{transform:translateX(var(--a));opacity:1}32%,42%{transform:translateX(var(--b))}70%,93%{transform:translateX(var(--c));opacity:1}96%{transform:translateX(var(--c));opacity:0}97%{transform:translateX(var(--a));opacity:0}100%{transform:translateX(var(--a));opacity:1}}
.trail{animation:trail 14s cubic-bezier(.5,0,.3,1) 2.5s infinite both}@keyframes trail{0%,5%{stroke-dashoffset:100;opacity:1}32%,42%{stroke-dashoffset:50}70%,93%{stroke-dashoffset:0;opacity:1}96%{stroke-dashoffset:0;opacity:0}97%,100%{stroke-dashoffset:100;opacity:0}}
.lamp{animation:lamp 14s linear 2.5s infinite both}@keyframes lamp{0%,4%{opacity:0}8%,30%{opacity:1}33%,41%{opacity:.3}45%,69%{opacity:1}72%,100%{opacity:0}}`;
function pass(mobile) {
  const W = mobile ? 400 : 840, H = mobile ? 552 : 330, foot = H - 46, m = 7, shape = rr(m, m, W - 2 * m, H - 2 * m, 18);
  const [rx, ry, rR] = mobile ? [270, 230, 230] : [610, 120, 270], pale = '#C6CFDB';
  const alt = 'Gate pass for Everjoe, Egwu Joseph Nnanna, mechatronics engineer and systems architect in Lagos, Nigeria. Route: concept, architecture, deployment. The QR code opens his portfolio.';
  const shell = `<defs>${grad('e', 0, 0, W, H, TEAL, VIOLET)}${grad('rt', 40, 0, mobile ? 366 : 560, 0, TEAL, VIOLET)}${grad('st', -80, 0, 80, 0, TEAL, '#A48BFF')}${grad('bg', 0, 0, W * .5, H, '#1B2531', NIGHT)}${grad('nm', 30, 0, mobile ? 370 : 440, 0, '#FFFFFF', '#CFE9FF')}` +
    `<linearGradient id="glow" x2="0" y2="1"><stop stop-color="${YEL}" stop-opacity="0"/><stop offset="1" stop-color="${YEL}" stop-opacity=".4"/></linearGradient><linearGradient id="lamp"><stop stop-color="${YEL}" stop-opacity=".75"/><stop offset="1" stop-color="${YEL}" stop-opacity="0"/></linearGradient><linearGradient id="sh"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<filter id="blur" x="-20%" y="-30%" width="140%" height="160%"><feGaussianBlur stdDeviation="5"/></filter><clipPath id="card"><path d="${shape}"/></clipPath></defs>` +
    `<path d="${shape}" fill="none" stroke="url(#e)" stroke-width="5" filter="url(#blur)" opacity=".7"/><path d="${shape}" fill="url(#bg)"/>` +
    `<g clip-path="url(#card)"><g transform="translate(${rx} ${ry})" fill="none" stroke="url(#st)" stroke-width=".8" opacity=".26"><g class="spin"><path d="${rosette(rR, 12, .17, 7)}"/></g><g class="spin back"><path d="${rosette(rR * .62, 8, .26, 6)}"/></g></g><path d="M0 ${foot}H${W}V${H}H0z" fill="#243040" opacity=".75"/><path d="M0 ${foot}H${W}" stroke="#3A4859"/></g>`;
  const over = `<g clip-path="url(#card)" class="move"><rect class="shine" width="150" height="${H}" fill="url(#sh)"/></g><path d="${shape}" fill="none" stroke="url(#e)" stroke-width="2.5"/><path class="edge move" pathLength="100" d="${shape}" fill="none" stroke="#E9FBFF" stroke-width="3" stroke-linecap="round" stroke-dasharray="9 91"/>`;
  const name = (x, y, w) => `<g class="name">${type('EVERJOE', x, y, fit('EVERJOE', 'wide', w), 'wide', 'url(#nm)')}</g>`;
  const inner = mobile
    ? name(26, 78, 344) + type('Egwu Joseph Nnanna', 27, 112, 20, 'text', '#B4BECC') + typing(27, 144, 20) + qrCode(40, 182, 186) + stamp(318, 278, .76) +
      route(36, 364, 440, 15) + type('Issued in Lagos, Nigeria', 27, foot + 25, 14, 'text', pale) + type('Scan for portfolio', 373, foot + 25, 14, 'text', pale, 'end')
    : name(34, 88, 350) + type('Egwu Joseph Nnanna', 36, 124, 22, 'text', '#B4BECC') + typing(36, 158, 22) + qrCode(626, 40, 172) + stamp(500, 86, .95) +
      route(44, 560, 222, 17) + type('Issued in Lagos, Nigeria', 36, foot + 25, 14.5, 'text', pale) + type('everjoe-dev-portfolio.vercel.app', 804, foot + 25, 14.5, 'text', pale, 'end');
  return svg(W, H, alt, shell + inner + over, passCss);
}

/* ---------- section headings ---------- */
const HEADS = {
  about: ['About me', '<rect x="2" y="3" width="20" height="18" rx="3"/><path d="M7 9l3 3-3 3M13 15h4"/>'],
  built: ["What I've built", '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>'],
  bench: ['On the bench now', '<path opacity=".35" d="M1 12h5l3-8 5 16 3-8h6"/><path class="pulse" pathLength="100" d="M1 12h5l3-8 5 16 3-8h6"/>'],
  tools: ['What I work with', '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.900-6.900a6 6 0 0 1 7.900-7.900z"/>'],
  year: ['A year of work', '<rect x="3" y="4" width="18" height="17" rx="2.5"/><path d="M3 10h18M8 1.5V6M16 1.5V6"/>'],
  touch: ['Get in touch', '<rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="M3 6l9 7 9-7"/>'],
};
const heading = ([label, icon], t) => svg(Math.ceil(38 + width(label, 21, 'bold')), 30, label, `<g transform="translate(1 3)" fill="none" stroke="${t.head}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${icon}</g>${type(label, 35, 22, 21, 'bold', t.head)}`,
  '.pulse{stroke-dasharray:100;animation:pulse 4s ease-in-out infinite}@keyframes pulse{0%{stroke-dashoffset:100}45%,80%{stroke-dashoffset:0}100%{stroke-dashoffset:-100}}');

/* ---------- product cards ---------- */
const I = 'url(#i)', s = `fill="none" stroke="${I}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
const PRODUCTS = [
  { id: 'nukiepass', name: 'NukiePass', lines: ['Decides who walks through the', 'gate at schools, estates, offices.'], foot: 'nukiepass.com',
    art: () => `<path d="M20 94h78" ${s}/><path d="M26 92V50h17v42z" fill="${I}"/><g class="a" style="transform-origin:35px 58px"><path d="M35 58h60" stroke="${I}" stroke-width="11" stroke-linecap="round"/><path d="M53 58h10M73 58h10" stroke="${YEL}" stroke-width="7"/></g>`,
    css: '@keyframes k{0%,20%,90%,100%{transform:none}35%,72%{transform:rotate(-48deg)}}.a{animation:k 7s ease-in-out infinite}' },
  { id: 'tidymate', name: 'TidyMate', lines: ['Sorts messy folders on your PC.', 'Preview first, undo anytime.'], foot: 'tidymate.eratechnologiz.com.ng',
    art: (t) => `<g class="a p1"><rect x="42" y="28" width="28" height="36" rx="3" fill="${YEL}"/></g><g class="a p2"><rect x="50" y="24" width="28" height="36" rx="3" fill="${t.text}"/></g><path d="M22 52h26l8 9h42v40H22z" fill="${I}" stroke="${I}" stroke-width="4" stroke-linejoin="round"/>`,
    css: '@keyframes k{0%,12%,100%{transform:var(--m)}40%,85%{transform:translateY(16px)}}.a{transform-origin:60px 46px;animation:k 7s ease-in-out infinite}.p1{--m:translate(-14px,-2px) rotate(-18deg)}.p2{--m:translate(14px,-3px) rotate(19deg);animation-delay:.15s}' },
  { id: 'educorex', name: 'EduCoreX', lines: ['Admissions, results, fees and', 'attendance for Nigerian schools.'], foot: 'In daily use in two schools',
    art: () => `<g class="a"><circle cx="59" cy="94" r="9" fill="${YEL}"/><path d="M59 30q-22 2-23 28-1 18-11 28h68q-10-10-11-28-1-26-23-28z" fill="${I}" stroke="${I}" stroke-width="4" stroke-linejoin="round"/></g><path d="M59 20v9" ${s}/>`,
    css: '@keyframes k{0%,60%,100%{transform:none}8%,24%,40%{transform:rotate(13deg)}16%,32%{transform:rotate(-13deg)}50%{transform:rotate(-5deg)}}.a{transform-origin:59px 26px;animation:k 6s ease-in-out infinite}' },
  { id: 'fixmycircuit', name: 'FixMyCircuit', lines: ['Offline workbench for phone', 'repair: boardviews, nets, faults.'], foot: 'Source on GitHub',
    art: () => `<rect x="38" y="45" width="42" height="42" rx="5" fill="${I}"/><path d="M38 56H23V36M38 76H27v24M80 56h16V34M80 76h12v24M59 45V26M59 87v18" ${s}/><path class="a" pathLength="100" d="M38 56H23V36M80 76h12v24" fill="none" stroke="${YEL}" stroke-width="6" stroke-linecap="round" stroke-dasharray="16 100"/><rect x="50" y="57" width="18" height="18" rx="2" fill="${YEL}"/>`,
    css: '@keyframes k{from{stroke-dashoffset:16}to{stroke-dashoffset:-100}}.a{animation:k 3s linear infinite}' },
  { id: 'findriva', name: 'Findriva', lines: ['Gets a business found online,', 'then checks every fix worked.'], foot: 'Source on GitHub',
    art: () => `<ellipse class="a" cx="59" cy="98" rx="38" ry="11" fill="none" stroke="${YEL}" stroke-width="4"/><path d="M59 98Q32 70 32 50a27 27 0 0 1 54 0q0 20-27 48z" fill="${I}"/><circle cx="59" cy="50" r="11" fill="${YEL}"/>`,
    css: '@keyframes k{0%{transform:scale(.2);opacity:1}60%,100%{transform:scale(1.1);opacity:0}}.a{transform-origin:59px 98px;animation:k 3.5s ease-out infinite}' },
  { id: 'paycal', name: 'PayCal', lines: ['Shows what a foreign payment', 'really costs in naira.'], foot: 'paycal-two.vercel.app',
    art: () => `<g class="a"><circle cx="44" cy="48" r="26" fill="${I}"/>${type('$', 44, 61, 37, 'bold', NIGHT, 'middle')}</g><g class="b"><circle cx="75" cy="80" r="26" fill="${YEL}"/>${type('N', 75, 91, 31, 'bold', NIGHT, 'middle')}<path d="M59 77h32M59 84h32" stroke="${NIGHT}" stroke-width="3"/></g>`,
    css: '@keyframes k{0%,35%,100%{transform:none}50%,85%{transform:translate(31px,0)}}@keyframes j{0%,35%,100%{transform:none}50%,85%{transform:translate(-31px,0)}}.a{animation:k 8s ease-in-out infinite}.b{animation:j 8s ease-in-out infinite}' },
  { id: 'cheta', name: 'Cheta', lines: ["Keeps a family's tree, photos", 'and voices for generations.'], foot: 'cheta.com.ng',
    art: () => `<path d="M59 40V60M32 78V60H86V78" ${s}/><circle class="a" cx="59" cy="33" r="15" fill="${YEL}"/><circle cx="32" cy="88" r="14" fill="${I}"/><circle cx="86" cy="88" r="14" fill="${I}"/>`,
    css: '@keyframes k{0%,100%{transform:none}50%{transform:scale(1.18)}}.a{transform-origin:59px 33px;animation:k 3.5s ease-in-out infinite}' },
];
function card(p, t, i) {
  const W = 274, H = 142, tile = rr(15, 14, 52, 52, 11);
  return svg(W, H, `${p.name}. ${p.lines.join(' ')}`, glassDefs(W, H, t) + `<defs>${grad('i', 20, 20, 98, 105, t.a, t.b)}${grad('te', 15, 14, 67, 66, t.a, t.b)}<clipPath id="tl"><path d="${tile}"/></clipPath></defs>` + glass(W, H, t, i * .7) +
    `<g clip-path="url(#tl)"><path d="${tile}" fill="url(#te)" opacity="${t.tile}"/><g transform="translate(14.5 12.5) scale(.45)">${p.art(t)}</g></g><path d="${tile}" fill="none" stroke="url(#te)" stroke-width="1.5"/>` +
    type(p.name, 80, 37, 19, 'bold', t.text) + type(p.foot, 80, 57, Math.min(13, fit(p.foot, 'text', 182)), 'text', t.soft) + p.lines.map((l, j) => type(l, 16, 93 + j * 20, 15, 'text', t.text)).join(''), runCss + p.css);
}

// Cheta spans the row under the other six: the family lights up generation by generation, then a recorded voice plays.
function familyCard(p, t, i) {
  const W = 840, H = 142, tile = rr(22, 19, 58, 58, 12), alt = `${p.name}. ${p.lines.join(' ')}`;
  const people = [[404, 71, 19, 0], [490, 40, 14, 1], [490, 102, 14, 1], [570, 24, 10.5, 2], [570, 56, 10.5, 2], [570, 86, 10.5, 2], [570, 118, 10.5, 2]];
  const ties = [['M423 71H450V40H476M450 71V102H476', 1], ['M504 40H532V24H559M532 40V56H559', 2], ['M504 102H532V86H559M532 102V118H559', 2]];
  const person = ([x, y, r, g]) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${t.chip}" stroke="${t.line}" stroke-width="2"/><g class="who" style="animation-delay:${g * .6}s"><circle r="${r}" fill="${t.panel2}" stroke="${g ? 'url(#i)' : YEL}" stroke-width="2.5"/><circle cy="${n(-r * .26)}" r="${n(r * .3)}" fill="${g ? t.text : YEL}"/><path d="M${n(-r * .52)} ${n(r * .56)}q0 ${n(-r * .5)} ${n(r * .52)} ${n(-r * .5)}t${n(r * .52)} ${n(r * .5)}z" fill="${g ? t.text : YEL}"/></g></g>`;
  let voice = '';
  for (let b = 0; b < 17; b++) { const h = 6 + 26 * Math.abs(Math.sin(b * 1.7) * Math.cos(b * .6)); voice += `<path class="bar" style="animation-delay:${n((b * 37 % 10) * -.12)}s;transform-origin:0 71px" d="M${n(672 + b * 7.8)} ${n(71 - h / 2)}v${n(h)}" stroke="${b % 5 ? 'url(#v)' : YEL}" stroke-width="3.5" stroke-linecap="round"/>`; }
  return svg(W, H, alt, glassDefs(W, H, t) + `<defs>${grad('i', 400, 0, 590, 142, t.a, t.b)}${grad('v', 660, 0, 810, 0, t.a, t.b)}${grad('te', 22, 19, 80, 77, t.a, t.b)}${grad('ti', 20, 20, 98, 105, t.a, t.b)}<clipPath id="tl"><path d="${tile}"/></clipPath></defs>` + glass(W, H, t, i * .7) +
    `<g clip-path="url(#tl)"><path d="${tile}" fill="url(#te)" opacity="${t.tile}"/><g transform="translate(21.5 18) scale(.5)">${p.art(t).replaceAll(I, 'url(#ti)')}</g></g><path d="${tile}" fill="none" stroke="url(#te)" stroke-width="1.5"/>` +
    type(p.name, 94, 45, 22, 'bold', t.text) + type(p.foot, 94, 66, 14, 'text', t.soft) + p.lines.map((l, j) => type(l, 23, 102 + j * 20, 15.5, 'text', t.text)).join('') +
    ties.map(([d]) => `<path d="${d}" fill="none" stroke="${t.line}" stroke-width="2.5"/>`).join('') + ties.map(([d, g]) => `<path class="tie" pathLength="100" style="animation-delay:${n(g * .6 - .4)}s" d="${d}" fill="none" stroke="url(#i)" stroke-width="2.5"/>`).join('') + people.map(person).join('') +
    `<path d="${rr(622, 46, 194, 50, 25)}" fill="${t.chip}" stroke="${t.line}" stroke-width="1.5"/><circle cx="647" cy="71" r="14" fill="${YEL}"/><path d="M643 64l10.5 7-10.5 7z" fill="${NIGHT}"/>${voice}`,
    runCss + p.css + `.who{animation:who 9s infinite both}@keyframes who{0%,3%{opacity:0}9%,92%{opacity:1}99%,100%{opacity:0}}.tie{stroke-dasharray:100 200;animation:tie 9s ease-out infinite both}@keyframes tie{0%,3%{stroke-dashoffset:101}12%,92%{stroke-dashoffset:0;opacity:1}99%,100%{stroke-dashoffset:0;opacity:0}}.bar{animation:bar 1.1s ease-in-out infinite}@keyframes bar{50%{transform:scaleY(.3)}}`);
}

/* ---------- stack board ---------- */
const STACK = [
  ['Screens', [['react', 'React'], ['typescript', 'TypeScript'], ['vite', 'Vite'], ['tailwindcss', 'Tailwind'], ['electron', 'Electron']]],
  ['Services', [['nestjs', 'NestJS'], ['nodedotjs', 'Node.js'], ['laravel', 'Laravel'], ['php', 'PHP'], ['python', 'Python']]],
  ['Data', [['postgresql', 'PostgreSQL'], ['prisma', 'Prisma'], ['redis', 'Redis'], ['mysql', 'MySQL']]],
  ['Delivery', [['docker', 'Docker'], ['githubactions', 'GitHub Actions'], ['erpnext', 'ERPNext']]],
  ['Hardware', [['arduino', 'Arduino'], ['espressif', 'ESP32']]],
];
function stack(t, mobile) {
  const W = mobile ? 400 : 840, x0 = mobile ? 18 : 128; let y = 18, out = '', k = 0;
  for (const [group, items] of STACK) {
    let x = x0;
    if (mobile) { out += type(group, 18, y + 15, 17, 'bold', t.head); y += 26; } else out += type(group, 22, y + 22, 17, 'bold', t.head);
    for (const [id, label] of items) {
      const w = 45 + width(label, 15.5, 'text'); if (x + w > W - 14) { x = x0; y += 40; }
      const fill = (t === THEMES.light && id === 'react' ? '#0A8FB8' : BRAND[id]) ?? t.text;
      out += `<g class="chip" style="animation-delay:${(k++ * .05).toFixed(2)}s"><path d="${rr(n(x), y, n(w), 32, 8)}" fill="${t.chip}" stroke="${t.line}"/><g transform="translate(${n(x + 10)} ${y + 7}) scale(.75)"><path fill="${fill}" d="${icons[id]}"/></g>${type(label, x + 35, y + 21.5, 15.5, 'text', t.text)}</g>`;
      x += w + 8;
    }
    y += mobile ? 48 : 44;
  }
  const H = y + (mobile ? 2 : 6);
  return svg(W, H, 'Tools I work with. ' + STACK.map(([g, i]) => `${g}: ${i.map((x) => x[1]).join(', ')}`).join('. ') + '.', glassDefs(W, H, t) + glass(W, H, t, 2) + out,
    runCss + '.chip{animation:chip .5s cubic-bezier(.2,.7,.2,1) both}@keyframes chip{from{opacity:.3;transform:translateX(-10px)}}');
}

/* ---------- activity ---------- */
function activity(d, t, mobile) {
  const W = mobile ? 400 : 840, p = mobile ? 18 : 24, big = d.total.toLocaleString('en-GB'), IW = W - 2 * p;
  const facts = [[d.active, 'active days'], [d.longest, 'day best streak'], d.current > 1 ? [d.current, 'day streak now'] : [d.busiest, 'on the busiest day']];
  let out = type(big, p, 62, 44, 'wide', 'url(#big)') + type('contributions in the last year', p, 88, 16, 'text', t.soft), fx = p;
  facts.forEach(([v, l], i) => {
    if (i) out += `<path d="M${n(fx - 14)} 110v40" stroke="${t.line}" stroke-width="1.5"/>`;
    out += type(String(v), fx, 130, 23, 'bold', t.text) + type(l, fx, 149, 13.5, 'text', t.soft); fx += width(l, 13.5, 'text') + 28;
  });
  const cx = mobile ? p : 420, cw = W - p - cx, base = mobile ? 276 : 150, ch = mobile ? 100 : 122, step = cw / d.weeks.length, max = Math.max(...d.weeks.map((w) => w.n), 1);
  let lastLabel = -99;
  d.weeks.forEach((w, i) => {
    const h = w.n ? Math.max(4, w.n / max * ch) : 2, x = cx + i * step, gap = mobile ? 9 : 6, now = i === d.weeks.length - 1;
    out += `<rect class="${w.n ? 'g' : ''}" style="animation-delay:${(i * .022).toFixed(2)}s" x="${n(x)}" y="${n(base - h)}" width="${n(step * .68)}" height="${n(h)}" rx="1.5" fill="${now && w.n ? YEL : w.n ? 'url(#bar)' : t.track}"/>`;
    const crowded = i === 0 && d.weeks.slice(1, gap).some((v) => v.month);
    if (w.month && !crowded && i - lastLabel >= gap && i < d.weeks.length - 2) { out += type(w.month, x, base + 19, 13, 'text', t.soft); lastLabel = i; }
  });
  const ly = mobile ? 318 : 192; let x = p;
  out += '<g class="lang">';
  d.langs.forEach((l, i) => { const w = l.share * IW; out += `<rect x="${n(x)}" y="${ly}" width="${n(Math.max(2, w - 3))}" height="9" rx="3" fill="${t.langs[i]}"/>`; x += w; });
  out += '</g>';
  let kx = p, ky = ly + 34;
  d.langs.forEach((l, i) => {
    const label = `${l.name} ${Math.round(l.share * 100)}%`, w = 18 + width(label, 14.5, 'text') + 20;
    if (kx + w - 20 > W - p) { kx = p; ky += 24; }
    out += `<rect x="${n(kx)}" y="${ky - 10}" width="11" height="11" rx="3" fill="${t.langs[i]}"/>` + type(label, kx + 18, ky, 14.5, 'text', t.text); kx += w;
  });
  const H = ky + 24;
  return svg(W, H, `${big} contributions in the last year, ${facts.map((f) => f.join(' ')).join(', ')}. Languages in public repositories: ${d.langs.map((l) => `${l.name} ${Math.round(l.share * 100)}%`).join(', ')}.`,
    glassDefs(W, H, t) + `<defs>${grad('bar', 0, base - ch, 0, base, t.a, t.b)}${grad('big', p, 0, p + 160, 0, t.a, t.b)}</defs>` + glass(W, H, t, 3) + out,
    runCss + `.g{transform-box:fill-box;transform-origin:bottom;animation:g .8s cubic-bezier(.2,.7,.2,1) both}@keyframes g{from{transform:scaleY(0)}}.lang{transform-origin:${p}px 0;animation:lang 1.2s cubic-bezier(.2,.7,.2,1) .4s both}@keyframes lang{from{transform:scaleX(0)}}`);
}

/* ---------- contact buttons ---------- */
const stroked = (d) => `<g fill="none" stroke="CUR" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`, solid = (id) => `<path fill="CUR" d="${icons[id]}"/>`;
const CONTACTS = {
  email: ['Email', stroked(HEADS.touch[1])], whatsapp: ['WhatsApp', solid('whatsapp')], linkedin: ['LinkedIn', solid('linkedin')],
  portfolio: ['Portfolio', stroked('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2q8 10 0 20M12 2q-8 10 0 20"/>')], era: ['ERATechnologiz', stroked(HEADS.built[1])],
  facebook: ['Facebook', solid('facebook')], x: ['X', solid('x')],
};
function button([label, icon], t, i, strong) {
  const W = 166, H = 46, size = Math.min(16, fit(label, 'bold', 112)), w = 29 + width(label, size, 'bold'), x = (W - w) / 2, c = strong ? NIGHT : t.text, ic = strong ? NIGHT : t.head, shape = rr(1.5, 1.5, W - 3, H - 3, 11);
  return svg(W, H, label, glassDefs(W, H, t) + (strong ? `<path d="${shape}" fill="${YEL}"/>` : `<path d="${shape}" fill="url(#p)" stroke="url(#e)" stroke-width="2"/>`) +
    `<path class="run move" style="animation-delay:${(i * .5).toFixed(1)}s" pathLength="100" d="${shape}" fill="none" stroke="${strong ? '#FFF3C4' : YEL}" stroke-width="2.5" stroke-dasharray="0 100"/><g transform="translate(${n(x)} 13) scale(.83)">${icon.replaceAll('CUR', ic)}</g>${type(label, x + 29, 28.5, size, 'bold', c)}`, runCss);
}

/* ---------- data ---------- */
async function load() {
  if (process.env.PROFILE_DATA) return JSON.parse(readFileSync(process.env.PROFILE_DATA, 'utf8'));
  const query = `{user(login:"${LOGIN}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
    repositories(first:100,privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{name url description pushedAt isEmpty isPrivate languages(first:10,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify({ query }) });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json;
}
function digest({ data: { user } }) {
  const cal = user.contributionsCollection.contributionCalendar, days = cal.weeks.flatMap((w) => w.contributionDays);
  let run = 0, longest = 0; for (const d of days) { run = d.contributionCount ? run + 1 : 0; longest = Math.max(longest, run); }
  let i = days.length - 1, current = 0; if (!days[i].contributionCount) i--; // today may not have started yet
  while (i >= 0 && days[i].contributionCount) { current++; i--; }
  let prev = '';
  const weeks = cal.weeks.map((w) => {
    const m = new Date(w.contributionDays[0].date).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }), month = m !== prev ? m : ''; prev = m;
    return { n: w.contributionDays.reduce((a, d) => a + d.contributionCount, 0), month };
  });
  const repos = user.repositories.nodes.filter((r) => !r.isPrivate && !r.isEmpty && r.name !== LOGIN), bytes = {};
  for (const r of repos) for (const e of r.languages.edges) bytes[e.node.name] = (bytes[e.node.name] ?? 0) + e.size;
  const sum = Object.values(bytes).reduce((a, b) => a + b, 0) || 1, top = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
  const langs = top.slice(0, 4).map(([name, b]) => ({ name, share: b / sum })), rest = 1 - langs.reduce((a, l) => a + l.share, 0);
  if (rest > .005) langs.push({ name: 'Other', share: rest });
  return { total: cal.totalContributions, active: days.filter((d) => d.contributionCount).length, busiest: Math.max(...days.map((d) => d.contributionCount)), longest, current, weeks, langs, repos };
}

/* ---------- run ---------- */
const data = digest(await load());
mkdirSync(join(root, 'assets'), { recursive: true });
save('pass.svg', pass(false)); save('pass-mobile.svg', pass(true));
for (const [name, t] of Object.entries(THEMES)) {
  PRODUCTS.forEach((p, i) => p.id !== 'cheta' && save(`${p.id}-${name}.svg`, card(p, t, i)));
  save(`cheta-wide-${name}.svg`, familyCard(PRODUCTS.find((p) => p.id === 'cheta'), t, 6));
  // On phones the picture fills the column, so the card gets clear margins to match the size of the others.
  save(`cheta-mobile-${name}.svg`, card(PRODUCTS.find((p) => p.id === 'cheta'), t, 6).replace('width="274" height="142" viewBox="0 0 274 142"', 'width="308" height="142" viewBox="-17 0 308 142"'));
  Object.entries(HEADS).forEach(([id, h]) => save(`head-${id}-${name}.svg`, heading(h, t)));
  Object.entries(CONTACTS).forEach(([id, c], i) => save(`link-${id}-${name}.svg`, button(c, t, i, i < 2)));
  save(`stack-${name}.svg`, stack(t, false)); save(`stack-mobile-${name}.svg`, stack(t, true));
  save(`activity-${name}.svg`, activity(data, t, false)); save(`activity-mobile-${name}.svg`, activity(data, t, true));
}

// Only public, non-fork repositories ever reach this list.
const md = (v) => esc(v).replace(/[\[\]()*_`|#!\\]/g, '\\$&').replace(/\s+/g, ' ').trim();
const blurb = (r) => { const line = md((r.description ?? '').split(/(?<=[.!?])\s/)[0]); return line ? `: ${line.replace(/^\w+:\s*/, '')}` : ''; };
const when = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const list = data.repos.slice(0, 3).map((r) => `- **[${md(r.name)}](${r.url})**${blurb(r)} <sub>Last pushed ${when(r.pushedAt)}</sub>`).join('\n');
const file = join(root, 'README.md'), readme = readFileSync(file, 'utf8');
const next = readme.replace(/(<!-- bench:start -->)[\s\S]*?(<!-- bench:end -->)/, (_, a, b) => `${a}\n${list}\n${b}`);
if (!next.includes('<!-- bench:start -->')) throw new Error('README markers are missing');
writeFileSync(file, next);
console.log(`Drew the profile: ${data.total} contributions, ${data.repos.length} public repositories.`);
