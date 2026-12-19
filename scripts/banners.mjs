// Draws the animated README banner for each project.
// Usage: node scripts/banners.mjs <output folder>   ->  <id>/banner.svg and <id>/banner-mobile.svg
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { glyphs } = JSON.parse(readFileSync(join(root, 'scripts/shapes.json'), 'utf8'));
const out = process.argv[2];
if (!out) throw new Error('Give an output folder');

const YEL = '#FFC20E', NIGHT = '#0E131B', PALE = '#EEF2F8', SOFT = '#AAB5C4', OK = '#3DDC97';
const n = (v) => +v.toFixed(1);
const width = (s, size, f) => [...s].reduce((w, c) => w + (glyphs[f][c] ?? glyphs[f]['?'])[0], 0) * size / 1000;
const fit = (s, f, w) => w / width(s, 1, f);
function type(s, x, y, size, f, fill, anchor = 'start') {
  const k = size / 1000, w = width(s, size, f); let pen = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x, d = '';
  for (const c of s) {
    const [adv, p] = glyphs[f][c] ?? glyphs[f]['?'];
    d += p.replace(/([MLQC])([^MLQCZ]*)/g, (_, m, a) => m + a.trim().split(/\s+/).map((v, i) => n(i % 2 ? y - v * k : pen + v * k)).join(' '));
    pen += adv * k;
  }
  return `<path fill="${fill}" d="${d}"/>`;
}
const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const tick = (x, y, c = OK, s = 1) => `<path d="M${x} ${y}l${5 * s} ${5 * s} ${10 * s} ${-11 * s}" fill="none" stroke="${c}" stroke-width="${3 * s}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Every scene is drawn in a 380 x 210 box.
const SCENES = {
  // Someone shows a code, the code is checked, and only then does the arm lift.
  nukiepass: (a, b) => [`<path d="M0 182H380" stroke="#3A4859" stroke-width="3"/><path d="${rr(232, 92, 26, 90, 4)}" fill="url(#g)"/><circle class="lampR" cx="245" cy="78" r="8" fill="#F2555A"/><circle class="lampG" cx="245" cy="78" r="8" fill="${OK}"/>
    <g class="arm"><path d="M245 112H118" stroke="${b}" stroke-width="13" stroke-linecap="round"/><path d="M222 112h-20M184 112h-20M146 112h-20" stroke="${NIGHT}" stroke-width="7"/></g>
    <g class="walker"><circle cx="0" cy="104" r="13" fill="${PALE}"/><path d="M-15 182v-34q0-24 15-24t15 24v34z" fill="${a}"/></g>
    <g class="code"><path d="${rr(28, 14, 62, 62, 9)}" fill="#fff"/><path d="M37 23h16v16H37zM65 23h16v16H65zM37 51h16v16H37zM64 50h7v7h-7zM74 59h7v8h-7zM57 41h6v7h-6z" fill="${NIGHT}"/><path class="scan" d="M24 20h70" stroke="${b}" stroke-width="3"/></g><g class="okay">${tick(103, 46, OK, 1.7)}</g>`,
    `.arm{transform-origin:245px 112px;animation:arm 9s ease-in-out infinite}@keyframes arm{0%,38%,92%,100%{transform:none}50%,80%{transform:rotate(68deg)}}
    .walker{transform:translateX(58px);animation:walk 9s ease-in-out infinite}@keyframes walk{0%{transform:translateX(-24px)}15%,48%{transform:translateX(58px)}80%,100%{transform:translateX(410px)}}
    .code{animation:code 9s infinite}@keyframes code{0%,14%{opacity:0}18%,56%{opacity:1}64%,100%{opacity:0}}.scan{animation:scan 9s infinite}@keyframes scan{0%,18%{transform:none}34%,100%{transform:translateY(52px)}}
    .okay,.lampG{animation:ok 9s infinite}@keyframes ok{0%,35%{opacity:0}38%,76%{opacity:1}82%,100%{opacity:0}}.lampR{animation:no 9s infinite}@keyframes no{0%,35%{opacity:1}38%,80%{opacity:0}84%,100%{opacity:1}}`],
  // Loose files drop into the folder they belong in.
  tidymate: (a, b) => {
    const files = [[60, 'PDF', -62, 8, -24, 0], [190, 'JPG', 70, 2, 17, .5], [320, 'MP3', -96, 10, 28, 1], [60, 'PDF', 118, 20, 12, 1.5], [190, 'JPG', -34, 26, -15, 2], [320, 'MP3', -10, 0, -9, 2.5]];
    const folder = (x, l) => `<path d="M${x - 46} 126h30l9 10h53v54h-92z" fill="#5B48E8" stroke="#7A69F5" stroke-width="5" stroke-linejoin="round"/>${type(l, x, 172, 14, 'bold', '#fff', 'middle')}`;
    return [files.map(([x, l, dx, dy, r, d]) => `<g class="f" style="--x:${dx}px;--y:${dy - 70}px;--r:${r}deg;transform-origin:${x}px 104px;animation-delay:${d * .35}s"><path d="${rr(x - 22, 76, 44, 56, 5)}" fill="${l === 'JPG' ? b : '#fff'}"/>${type(l, x, 102, 13, 'bold', NIGHT, 'middle')}</g>`).join('') + folder(60, 'Invoices') + folder(190, 'Photos') + folder(320, 'Music'),
      `.f{animation:f 8s cubic-bezier(.5,0,.2,1) infinite both}@keyframes f{0%,18%{transform:translate(var(--x),var(--y)) rotate(var(--r))}42%,84%{transform:translateY(46px)}100%{transform:translate(var(--x),var(--y)) rotate(var(--r))}}`];
  },
  // Pick a pin: the whole net lights up and the meter shows the reading.
  fixmycircuit: (a, b) => {
    const chip = (x, y, w, h, l) => { let p = ''; for (let i = 0; i < Math.floor(w / 13); i++) p += `M${x + 7 + i * 13} ${y - 6}v6M${x + 7 + i * 13} ${y + h}v6`; return `<path d="${p}" stroke="#8793A3" stroke-width="5"/><path d="${rr(x, y, w, h, 5)}" fill="#1C2735" stroke="#46566A" stroke-width="2"/>${type(l, x + w / 2, y + h / 2 + 5, 13, 'bold', SOFT, 'middle')}`; };
    const net = 'M34 170H92V118H150M214 100H262V52H318M182 138v34h92', dim = 'M60 24v40h90M110 24v22h70v30M330 92v40h-50M20 96h60M240 190h120M318 78h44';
    return [`<path d="${rr(2, 8, 376, 198, 14)}" fill="#0B1118" stroke="#2C3A4B" stroke-width="2"/><path d="${dim}" fill="none" stroke="#31415390" stroke-width="4"/><path d="${net}" fill="none" stroke="#4A3B1C" stroke-width="5" stroke-linejoin="round"/><path class="net" pathLength="100" d="${net}" fill="none" stroke="${a}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      ${chip(150, 82, 64, 50, 'U3100')}${chip(306, 34, 52, 38, 'J3000')}${chip(262, 154, 58, 36, 'L4000')}<circle cx="34" cy="170" r="9" fill="${a}"/><circle class="ring" cx="34" cy="170" r="9" fill="none" stroke="${a}" stroke-width="3"/>
      <g class="probe"><path d="M36 166L78 104l12 8-48 58z" fill="#F2555A"/><path d="M34 170l8-12" stroke="#D7DEE8" stroke-width="3"/></g><g class="read"><path d="${rr(24, 24, 106, 44, 8)}" fill="${NIGHT}" stroke="${b}" stroke-width="2.5"/>${type('0.452 V', 77, 53, 20, 'bold', b, 'middle')}</g>`,
      `.net{stroke-dasharray:100;animation:net 7s ease-in-out infinite}@keyframes net{0%,14%{stroke-dashoffset:100}46%,90%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}.ring{transform-origin:34px 170px;animation:ring 7s infinite}@keyframes ring{0%,10%{transform:none;opacity:1}26%,100%{transform:scale(3.2);opacity:0}}
      .probe{animation:probe 7s ease-in-out infinite}@keyframes probe{0%{transform:translate(24px,-30px)}10%,90%{transform:none}100%{transform:translate(24px,-30px)}}.read{animation:read 7s infinite}@keyframes read{0%,44%{opacity:0}50%,90%{opacity:1}98%,100%{opacity:0}}`];
  },
  // A finding becomes a fix, and the fix is checked again.
  findriva: (a, b) => {
    const rows = ['Address matches everywhere', 'Opening hours published', 'Website can be indexed'];
    return [`<path d="${rr(2, 8, 128, 196, 14)}" fill="#13202A" stroke="#2C3F4B" stroke-width="2"/><path d="M2 70l128 26M2 150l128-34M44 8v196M98 8l-16 196" stroke="#274150" stroke-width="7"/><ellipse class="wave" cx="66" cy="132" rx="40" ry="13" fill="none" stroke="${b}" stroke-width="3"/><path d="M66 132Q34 98 34 76a32 32 0 0 1 64 0q0 22-32 56z" fill="url(#g)"/><circle cx="66" cy="76" r="12" fill="${NIGHT}"/>` +
      rows.map((r, i) => { const y = 12 + i * 65, d = `style="animation-delay:${i * 1.1}s"`; return `<path d="${rr(146, y, 232, 54, 10)}" fill="#17222D" stroke="#2C3F4B" stroke-width="2"/><path d="${rr(157, y + 14, 26, 26, 7)}" fill="${NIGHT}"/><circle class="warn" ${d} cx="170" cy="${y + 27}" r="6" fill="${YEL}"/><g class="done" ${d}>${tick(162.5, y + 27)}</g>${type(r, 194, y + 24, fit('Address matches everywhere', 'bold', 172), 'bold', PALE)}<g class="warn" ${d}>${type('Waiting for approval', 194, y + 42, 12, 'text', YEL)}</g><g class="done" ${d}>${type('Fixed and checked again', 194, y + 42, 12, 'text', OK)}</g>`; }).join(''),
      `.wave{transform-origin:66px 132px;animation:wave 3.5s ease-out infinite}@keyframes wave{0%{transform:scale(.2);opacity:1}70%,100%{transform:scale(1.3);opacity:0}}.done{animation:done 9s infinite both}@keyframes done{0%,16%{opacity:0}20%,90%{opacity:1}96%,100%{opacity:0}}.warn{animation:warn 9s infinite both}@keyframes warn{0%,16%{opacity:1}20%,90%{opacity:0}96%,100%{opacity:1}}`];
  },
  // The price you see, then everything that gets added to it.
  paycal: (a, b) => {
    const parts = [['Exchange rate', 96, a], ['Bank markup', 34, b], ['Card fee', 24, '#A48BFF'], ['Tax', 20, YEL]]; let y = 192, body = '';
    parts.forEach(([l, h, c], i) => { y -= h; body += `<g class="p" style="animation-delay:${i * .45}s"><path d="${rr(196, y + 2, 66, h - 3, 4)}" fill="${c}"/><path d="M266 ${y + h / 2}h12" stroke="${c}" stroke-width="2.5"/>${type(l, 284, y + h / 2 + 5, 14, 'bold', PALE)}</g>`; });
    return [`<g class="coin"><circle cx="66" cy="104" r="46" fill="url(#g)"/><circle cx="66" cy="104" r="37" fill="none" stroke="${NIGHT}" stroke-width="2.5" opacity=".5"/>${type('$', 66, 126, 64, 'bold', NIGHT, 'middle')}</g><path d="M126 104h46" stroke="#3A4859" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><path class="go" d="M126 104h46" stroke="${b}" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round"/><path d="M160 93l13 11-13 11" fill="none" stroke="${b}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${body}<path d="M186 194h88" stroke="#4A5A6D" stroke-width="3" stroke-linecap="round"/>`,
      `.p{animation:p 8s cubic-bezier(.3,0,.2,1) infinite both}@keyframes p{0%,8%{opacity:0;transform:translateY(-26px)}16%,90%{opacity:1;transform:none}97%,100%{opacity:0;transform:none}}.go{animation:go 1s linear infinite}@keyframes go{to{stroke-dashoffset:-11}}.coin{transform-origin:66px 104px;animation:coin 4s ease-in-out infinite}@keyframes coin{50%{transform:translateY(-6px)}}`];
  },
  // The school day, one job after another.
  educorex: (a, b) => {
    const jobs = ['Admissions', 'Results', 'Fees', 'Attendance'];
    return [`<g class="bell"><circle cx="64" cy="156" r="12" fill="${YEL}"/><path d="M64 52q-33 4-35 46-1 30-18 46h106q-17-16-18-46-2-42-35-46z" fill="url(#g)"/></g><path d="M64 34v16" stroke="${a}" stroke-width="8" stroke-linecap="round"/>` +
      jobs.map((j, i) => { const y = 10 + i * 49; return `<path d="${rr(150, y, 226, 41, 9)}" fill="#17222D" stroke="#2C3F4B" stroke-width="2"/>${type(j, 166, y + 26, 16, 'bold', PALE)}<path d="M268 ${y + 21}h66" stroke="#2C3F4B" stroke-width="7" stroke-linecap="round"/><path class="job" style="animation-delay:${i * .6}s" pathLength="100" d="M268 ${y + 21}h66" stroke="${b}" stroke-width="7" stroke-linecap="round"/><g class="jt" style="animation-delay:${i * .6}s">${tick(349, y + 21, OK, .9)}</g>`; }).join(''),
      `.bell{transform-origin:64px 46px;animation:bell 8s ease-in-out infinite}@keyframes bell{0%,24%,100%{transform:none}4%,12%{transform:rotate(12deg)}8%,16%{transform:rotate(-12deg)}20%{transform:rotate(5deg)}}.job{stroke-dasharray:100 200;animation:job 8s ease-in-out infinite both}@keyframes job{0%,8%{stroke-dashoffset:101}28%,90%{stroke-dashoffset:0;opacity:1}98%,100%{stroke-dashoffset:0;opacity:0}}.jt{animation:jt 8s infinite both}@keyframes jt{0%,27%{opacity:0}30%,90%{opacity:1}97%,100%{opacity:0}}`];
  },
};

const PROJECTS = [
  ['nukiepass', 'NUKIEPASS', ['Nobody walks through the gate', 'until the system says yes.'], 'nukiepass.com', '#4B93FF', '#FFD84D'],
  ['tidymate', 'TIDYMATE', ['Messy files. Sorted.', 'Preview first, undo anytime.'], 'tidymate.eratechnologiz.com.ng', '#8B7BFF', YEL],
  ['fixmycircuit', 'FIXMYCIRCUIT', ['Find the fault.', 'Fix with confidence.'], 'Windows workbench for phone repair', '#F2B544', '#37C9E8'],
  ['findriva', 'FINDRIVA', ['Your business deserves', 'to be found.'], 'Audit, approve, fix, check again', '#2DD4BF', '#7CE7F2'],
  ['paycal', 'PAYCAL', ['Know the rate.', 'Know the real cost.'], 'paycal-two.vercel.app', '#7DB5FF', '#6DE3C2'],
  ['educorex', 'EDUCOREX', ['School systems', 'that run themselves.'], 'eratechnologiz.com.ng', '#38BDD8', '#8FE3C8'],
];

function banner([id, name, lines, foot, a, b], mobile) {
  const W = mobile ? 420 : 900, H = mobile ? 440 : 290, m = 7, edge = rr(m, m, W - 2 * m, H - 2 * m, 18), base = H - 44;
  const [scene, css] = SCENES[id](a, b), alt = `${name}. ${lines.join(' ')}`;
  const size = Math.min(mobile ? 46 : 50, fit(name, 'wide', mobile ? 360 : 400));
  const text = mobile
    ? type(name, 28, 68, size, 'wide', 'url(#nm)') + lines.map((l, i) => type(l, 29, 102 + i * 26, 20, 'text', PALE)).join('')
    : type(name, 36, 98, size, 'wide', 'url(#nm)') + lines.map((l, i) => type(l, 38, 144 + i * 32, 25, 'text', PALE)).join('');
  const place = mobile ? 'translate(28 162) scale(.957)' : 'translate(484 26)';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${alt}"><title>${alt}</title><style>.edge{animation:edge 8s linear infinite}@keyframes edge{to{stroke-dashoffset:-100}}${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}.move,.warn,.lampR{display:none}}</style>
    <defs><linearGradient id="e" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W}" y2="${H}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${a}" stop-opacity=".72"/></linearGradient><linearGradient id="nm" gradientUnits="userSpaceOnUse" x1="36" y1="0" x2="${mobile ? 390 : 440}" y2="0"><stop stop-color="#fff"/><stop offset="1" stop-color="${a}"/></linearGradient><linearGradient id="bg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${W / 2}" y2="${H}"><stop stop-color="#1B2531"/><stop offset="1" stop-color="${NIGHT}"/></linearGradient><filter id="blur" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="5"/></filter><clipPath id="card"><path d="${edge}"/></clipPath><clipPath id="sc"><path d="M0-12H380V210H0z"/></clipPath></defs>
    <path d="${edge}" fill="none" stroke="url(#e)" stroke-width="5" filter="url(#blur)" opacity=".6"/><path d="${edge}" fill="url(#bg)"/><g clip-path="url(#card)"><path d="M0 ${base}H${W}V${H}H0z" fill="#243040" opacity=".7"/></g>${text}${type(foot, mobile ? 28 : 38, base + 24, 14.5, 'text', '#C6CFDB')}${type(id === 'nukiepass' ? (mobile ? 'Secure access' : 'Schools, estates, offices, cooperatives') : mobile ? 'ERA Technologiz' : 'ERA Technologiz, Lagos', W - (mobile ? 28 : 38), base + 24, mobile ? 13 : 14.5, 'bold', a, 'end')}
    <g transform="${place}"><g clip-path="url(#sc)">${scene}</g></g><path d="${edge}" fill="none" stroke="url(#e)" stroke-width="2.5"/><path class="edge move" pathLength="100" d="${edge}" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 93"/></svg>\n`;
}

for (const p of PROJECTS) {
  mkdirSync(join(out, p[0]), { recursive: true });
  writeFileSync(join(out, p[0], 'banner.svg'), banner(p, false));
  writeFileSync(join(out, p[0], 'banner-mobile.svg'), banner(p, true));
}
console.log(`Drew ${PROJECTS.length} banners.`);
