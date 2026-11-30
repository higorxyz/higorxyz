// Generates assets/header.svg: the animated banner at the top of the README.
// Run with `node scripts/build-header.mjs` after changing the text below.
// No dependencies. SMIL drives the typing so it works inside GitHub's <img>.

import { writeFileSync } from 'node:fs';

const NAME = 'Higor Batista';
const PROMPT = '~/higorxyz $ whoami';
const SUBTITLE = 'Software Engineering @ FIAP · 2024–2027';
const STATUS = 'OPEN TO INTERNSHIP / JUNIOR ROLES';
const LINES = [
  'Software Engineering Student',
  'Web apps & REST APIs',
  'Going deeper into AI & ML'
];

// Palette of the portfolio (Blueprint / Build Log).
const C = {
  bg: '#0b1420',
  surface: '#121d2e',
  line: '#24344a',
  text: '#edf1f7',
  muted: '#8fa1b8',
  signal: '#ff6b35',
  trace: '#4fd1c5'
};

const W = 1200;
const H = 300;
const X = 56;

// Monospace with textLength: every glyph cell is exactly CW wide, whatever
// font the viewer's system picks, so the caret lands where the text ends.
const TYPE_SIZE = 26;
const CW = TYPE_SIZE * 0.6;
const TYPE_X = X + 2 * CW; // after the "> " prefix
const TYPE_Y = 214;

const SLOT = 4.2; // seconds each line stays on screen
const CHAR = 0.055; // seconds per typed character
const TOTAL = Number((SLOT * LINES.length).toFixed(2));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const r = (n) => Number(n.toFixed(4));

// Timeline of visible widths for one line: types in, holds, disappears.
function lineFrames(index) {
  const n = LINES[index].length;
  const start = index * SLOT;
  const frames = [[0, 0]];
  for (let k = 0; k <= n; k += 1) frames.push([start + 0.25 + k * CHAR, k * CW]);
  frames.push([start + SLOT - 0.35, 0]);
  return frames.filter(([t], i, all) => i === 0 || t > all[i - 1][0]);
}

const toSmil = (frames) => ({
  keyTimes: frames.map(([t]) => r(t / TOTAL)).join(';'),
  values: frames.map(([, v]) => r(v)).join(';')
});

const clips = LINES.map((_, i) => {
  const { keyTimes, values } = toSmil(lineFrames(i));
  return `    <clipPath id="type${i}"><rect x="${TYPE_X}" y="${TYPE_Y - TYPE_SIZE}" width="0" height="${TYPE_SIZE + 10}">
      <animate attributeName="width" dur="${TOTAL}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${keyTimes}" values="${values}"/>
    </rect></clipPath>`;
}).join('\n');

// One caret for every line: its x follows whichever line is being typed.
const caretFrames = LINES.flatMap((_, i) => lineFrames(i).slice(i === 0 ? 0 : 1))
  .map(([t, w]) => [t, TYPE_X + w]);
const caret = toSmil(caretFrames);

const typed = LINES.map((text, i) =>
  `  <text x="${TYPE_X}" y="${TYPE_Y}" class="mono" font-size="${TYPE_SIZE}" fill="${C.signal}" textLength="${r(text.length * CW)}" lengthAdjust="spacingAndGlyphs" clip-path="url(#type${i})">${esc(text)}</text>`
).join('\n');

// Little stack diagram on the right: web → api → data, with a pulse running
// along the wires.
const nodes = [
  { label: 'web', x: 874, y: 168 },
  { label: 'api', x: 994, y: 168 },
  { label: 'data', x: 1114, y: 168 }
];
const NODE = 60;
const wire = `M ${nodes[0].x + NODE / 2} ${nodes[0].y} H ${nodes[2].x - NODE / 2}`;
const nodeSvg = nodes.map((n, i) => `  <g>
    <rect x="${n.x - NODE / 2}" y="${n.y - NODE / 2}" width="${NODE}" height="${NODE}" rx="8" fill="${C.surface}" stroke="${C.line}" stroke-width="1.5"/>
    <rect x="${n.x - NODE / 2}" y="${n.y - NODE / 2}" width="${NODE}" height="${NODE}" rx="8" fill="none" stroke="${C.trace}" stroke-width="1.5" class="lit" style="animation-delay:${r(i * 0.6)}s"/>
    <text x="${n.x}" y="${n.y + 5}" class="mono" font-size="14" fill="${C.muted}" text-anchor="middle">${n.label}</text>
  </g>`).join('\n');

const statusW = 22 + STATUS.length * 13 * 0.6 + 18;
const statusX = W - X - statusW;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(NAME)}</title>
  <desc id="desc">${esc(`${SUBTITLE}. ${LINES.join('. ')}. ${STATUS}.`)}</desc>
  <style>
    .mono { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', monospace; }
    .blink { animation: blink 1s steps(1) infinite; }
    .pulse { animation: pulse 2s ease-in-out infinite; transform-origin: center; transform-box: fill-box; }
    .wire { stroke-dasharray: 10 230; animation: run 1.8s linear infinite; }
    .lit { opacity: 0; animation: lit 1.8s ease-in-out infinite; }
    .scan { stroke-dasharray: 160 ${W}; animation: scan 6s ease-in-out infinite; }
    @keyframes blink { 50% { opacity: 0; } }
    @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: .35; transform: scale(.7); } }
    @keyframes run { from { stroke-dashoffset: 240; } to { stroke-dashoffset: 0; } }
    @keyframes lit { 0%, 100% { opacity: 0; } 30% { opacity: 1; } 60% { opacity: 0; } }
    @keyframes scan { from { stroke-dashoffset: 160; } to { stroke-dashoffset: -${W}; } }
    @media (prefers-reduced-motion: reduce) {
      .blink, .pulse, .wire, .lit, .scan { animation: none; }
    }
  </style>
  <defs>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${C.line}" stroke-width="1" opacity=".45"/>
    </pattern>
    <linearGradient id="fade" x1="0" x2="1">
      <stop offset="0" stop-color="${C.bg}" stop-opacity=".2"/>
      <stop offset=".55" stop-color="${C.bg}" stop-opacity=".85"/>
      <stop offset="1" stop-color="${C.bg}" stop-opacity=".35"/>
    </linearGradient>
${clips}
  </defs>

  <rect width="${W}" height="${H}" rx="14" fill="${C.bg}"/>
  <rect width="${W}" height="${H}" rx="14" fill="url(#grid)"/>
  <rect width="${W}" height="${H}" rx="14" fill="url(#fade)"/>
  <rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="13.5" fill="none" stroke="${C.line}" stroke-width="1.5"/>

  <text x="${X}" y="80" class="mono" font-size="18" fill="${C.trace}">${esc(PROMPT)}</text>
  <text x="${X}" y="156" class="mono" font-size="64" font-weight="700" fill="${C.text}" textLength="${r(NAME.length * 64 * 0.6)}" lengthAdjust="spacingAndGlyphs">${esc(NAME)}</text>

  <text x="${X}" y="${TYPE_Y}" class="mono" font-size="${TYPE_SIZE}" fill="${C.muted}" textLength="${r(CW)}" lengthAdjust="spacingAndGlyphs">&gt;</text>
${typed}
  <rect class="blink" x="${TYPE_X}" y="${TYPE_Y - TYPE_SIZE + 4}" width="${r(CW * 0.55)}" height="${TYPE_SIZE}" fill="${C.signal}">
    <animate attributeName="x" dur="${TOTAL}s" repeatCount="indefinite" calcMode="discrete" keyTimes="${caret.keyTimes}" values="${caret.values}"/>
  </rect>

  <text x="${X}" y="258" class="mono" font-size="16" fill="${C.muted}">${esc(SUBTITLE)}</text>

  <g>
    <rect x="${r(statusX)}" y="48" width="${r(statusW)}" height="34" rx="17" fill="${C.surface}" stroke="${C.line}" stroke-width="1.5"/>
    <circle class="pulse" cx="${r(statusX + 20)}" cy="65" r="5" fill="${C.signal}"/>
    <text x="${r(statusX + 34)}" y="70" class="mono" font-size="13" fill="${C.text}" textLength="${r(STATUS.length * 13 * 0.6)}" lengthAdjust="spacingAndGlyphs">${esc(STATUS)}</text>
  </g>

  <path d="${wire}" stroke="${C.line}" stroke-width="2" fill="none"/>
  <path d="${wire}" class="wire" stroke="${C.trace}" stroke-width="2.5" stroke-linecap="round" fill="none"/>
${nodeSvg}
  <text x="${nodes[1].x}" y="${nodes[1].y + NODE / 2 + 30}" class="mono" font-size="13" fill="${C.muted}" text-anchor="middle">full-stack, end to end</text>

  <path d="M ${X} ${H - 18} H ${W - X}" class="scan" stroke="${C.signal}" stroke-width="2" stroke-linecap="round" fill="none" opacity=".7"/>
</svg>
`;

writeFileSync(new URL('../assets/header.svg', import.meta.url), svg);
console.log(`assets/header.svg (${svg.length} bytes, ${TOTAL}s cycle)`);
