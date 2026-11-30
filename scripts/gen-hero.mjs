#!/usr/bin/env node
/**
 * gen-hero.mjs — يولّد ترويسة البروفايل (EN/AR × فاتح/داكن) كـSVG متحرك.
 * الأرقام تأتي من data/stats.json (gen-stats.mjs) و data/products.json — لا أرقام يدوية.
 * نافذة الطرفية تعرض «نشراً» لمنتج حيّ يتبدّل يومياً.
 * التشغيل: node scripts/gen-hero.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const { products } = JSON.parse(readFileSync('data/products.json', 'utf8'));
const stats = existsSync('data/stats.json') ? JSON.parse(readFileSync('data/stats.json', 'utf8')) : {};

const live = products.filter((p) => !p.private && p.category !== 'company');
const dayIndex = Math.floor(Date.now() / 86400000);
const pick = live[dayIndex % live.length];
const host = new URL(pick.url).host;

const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('en-US'));

const SANS = `'Segoe UI',Inter,system-ui,-apple-system,'Noto Sans Arabic','Noto Sans',sans-serif`;
const MONO = `'JetBrains Mono','Fira Code',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;

const themes = {
  dark: {
    bg0: '#0a0c16', bg1: '#0c1322', grid: '#ffffff', gridOp: 0.045,
    text: '#f0f3f8', sub: '#c3cad6', muted: '#8b93a3',
    a1: '#a78bfa', a2: '#38bdf8', a3: '#34d399', warn: '#fbbf24',
    term: '#0d111b', termBar: '#151b28', termBorder: '#2a3142', chip: '#161c2b', chipBorder: '#2a3142',
  },
  light: {
    bg0: '#fbfaff', bg1: '#eef5fb', grid: '#0f172a', gridOp: 0.05,
    text: '#0f172a', sub: '#334155', muted: '#64748b',
    a1: '#6d4aff', a2: '#0284c7', a3: '#059669', warn: '#b45309',
    term: '#0f1420', termBar: '#1a2130', termBorder: '#d6dce6', chip: '#ffffff', chipBorder: '#d9dfe8',
  },
};

const copy = {
  en: {
    dir: 'ltr',
    kicker: 'FULL-STACK ENGINEER · ISTANBUL',
    name: 'Husam Al-Dhaheri',
    line1: 'I build production web platforms end-to-end —',
    line2: 'from schema and API to the interface, and the server it runs on.',
    chips: ['Arabic-first', 'Self-hosted', 'TypeScript', 'PostgreSQL'],
    stats: [
      [fmt(stats.contributions), 'contributions · last year'],
      [fmt(stats.mergedPRs), 'merged pull requests'],
      [String(live.length), 'products live in production'],
    ],
    label: 'Husam Al-Dhaheri — full-stack engineer building production web platforms end-to-end',
  },
  ar: {
    dir: 'rtl',
    kicker: 'مهندس Full-Stack · إسطنبول',
    name: 'حسام الظاهري',
    line1: 'أبني منصّات ويب إنتاجية من الطرف إلى الطرف —',
    line2: 'من مخطط البيانات والواجهة البرمجية إلى الشاشة، والخادم الذي تعمل عليه.',
    chips: ['عربي أولاً', 'استضافة ذاتية', 'TypeScript', 'PostgreSQL'],
    stats: [
      [fmt(stats.contributions), 'مساهمة · آخر سنة'],
      [fmt(stats.mergedPRs), 'طلب دمج مقبول'],
      [String(live.length), 'منتجاً يعمل في الإنتاج'],
    ],
    label: 'حسام الظاهري — مهندس Full-Stack يبني منصّات ويب إنتاجية من الطرف إلى الطرف',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// أسطر الطرفية: [نص, لون, عمود يمين اختياري]
function termLines(t) {
  return [
    [`$ ship ${pick.id} --prod`, '#e6edf6', ''],
    ['✓ schema migrated', t.a3, '0.8s'],
    ['✓ api built · tests passed', t.a3, '14.2s'],
    ['✓ web built · 0 type errors', t.a3, '31.5s'],
    ['✓ atomic switch · health 200', t.a3, '1.1s'],
    [`● live → ${host}`, t.a2, ''],
  ];
}

function build(lang, mode) {
  const t = themes[mode];
  const c = copy[lang];
  const W = 1200;
  const H = 440;
  const rtl = c.dir === 'rtl';

  // الأعمدة: النص على جهة القراءة، الطرفية على الجهة الأخرى
  const textX = rtl ? W - 64 : 64;
  // داخل direction=rtl تعني start الحافة اليمنى
  const anchor = 'start';
  const termW = 452;
  const termH = 236;
  const termX = rtl ? 56 : W - 56 - termW;
  const termY = 86;

  const lines = termLines(t);
  const CYCLE = 12; // ثوانٍ
  const step = 0.9;
  const kf = [];
  const termText = lines
    .map(([txt, color, right], i) => {
      const y = termY + 76 + i * 26;
      const on = (((0.6 + i * step) / CYCLE) * 100).toFixed(1);
      const on2 = (Number(on) + 2).toFixed(1);
      kf.push(`@keyframes l${i}{0%,${on}%{opacity:0;transform:translateX(-6px)}${on2}%,92%{opacity:1;transform:none}100%{opacity:0}}`);
      const r = right
        ? `<text x="${termX + termW - 24}" y="${y}" text-anchor="end" font-family="${MONO}" font-size="13" fill="${t.muted}">${esc(right)}</text>`
        : '';
      return `<g class="l" style="animation-name:l${i}" direction="ltr"><text x="${termX + 24}" y="${y}" font-family="${MONO}" font-size="14" fill="${color}">${esc(txt)}</text>${r}</g>`;
    })
    .join('\n    ');
  const cursorY = termY + 76 + lines.length * 26 - 14;

  // شرائح صغيرة
  let chipX = textX;
  const chips = c.chips
    .map((label) => {
      const w = Math.round(label.length * (rtl ? 8.2 : 7.6)) + 26;
      const x = rtl ? chipX - w : chipX;
      chipX = rtl ? chipX - w - 10 : chipX + w + 10;
      return `<g><rect x="${x}" y="248" width="${w}" height="30" rx="15" fill="${t.chip}" stroke="${t.chipBorder}"/><text x="${x + w / 2}" y="268" text-anchor="middle" font-family="${SANS}" font-size="13" fill="${t.sub}">${esc(label)}</text></g>`;
    })
    .join('');

  // الأرقام في الأسفل عبر كامل العرض
  const statW = (W - 128) / 3;
  const statsSvg = c.stats
    .map(([n, label], i) => {
      const idx = rtl ? 2 - i : i;
      const x0 = 64 + statW * idx;
      const x = rtl ? x0 + statW - 8 : x0 + 8;
      const colors = [t.a1, t.a2, t.a3];
      return `<text x="${x}" y="384" text-anchor="${anchor}" font-family="${SANS}" font-size="34" font-weight="700" fill="${colors[i]}">${esc(n)}</text>
    <text x="${x}" y="410" text-anchor="${anchor}" font-family="${SANS}" font-size="13" fill="${t.muted}" letter-spacing="${rtl ? 0 : 0.4}">${esc(label)}</text>`;
    })
    .join('\n    ');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.label)}">
  <title>${esc(c.label)}</title>
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t.bg0}"/><stop offset="1" stop-color="${t.bg1}"/></linearGradient>
    <radialGradient id="g1" cx="${rtl ? 85 : 15}%" cy="10%" r="55%"><stop offset="0" stop-color="${t.a1}" stop-opacity="${mode === 'dark' ? 0.28 : 0.14}"/><stop offset="1" stop-color="${t.a1}" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="${rtl ? 15 : 85}%" cy="85%" r="50%"><stop offset="0" stop-color="${t.a2}" stop-opacity="${mode === 'dark' ? 0.22 : 0.12}"/><stop offset="1" stop-color="${t.a2}" stop-opacity="0"/></radialGradient>
    <linearGradient id="acc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.a1}"/><stop offset=".55" stop-color="${t.a2}"/><stop offset="1" stop-color="${t.a3}"/></linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${t.grid}" stroke-opacity="${t.gridOp}"/></pattern>
    <clipPath id="frame"><rect width="${W}" height="${H}" rx="20"/></clipPath>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#000" flood-opacity="${mode === 'dark' ? 0.45 : 0.18}"/></filter>
  </defs>
  <style>
    .l{opacity:0;animation-duration:${CYCLE}s;animation-iteration-count:infinite;animation-timing-function:ease-out}
    ${kf.join('\n    ')}
    .cur{animation:blink 1s steps(1) infinite}
    @keyframes blink{50%{opacity:0}}
    .pulse{animation:pulse 2.4s ease-in-out infinite;transform-origin:center;transform-box:fill-box}
    @keyframes pulse{0%,100%{opacity:.35;transform:scale(1)}50%{opacity:0;transform:scale(2.4)}}
    .sweep{animation:sweep 6s linear infinite}
    @keyframes sweep{from{stroke-dashoffset:0}to{stroke-dashoffset:-240}}
    @media (prefers-reduced-motion: reduce){.l,.cur,.pulse,.sweep{animation:none!important;opacity:1!important}}
  </style>
  <g clip-path="url(#frame)">
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    <rect width="${W}" height="${H}" fill="url(#grid)"/>
    <rect width="${W}" height="${H}" fill="url(#g1)"/>
    <rect width="${W}" height="${H}" fill="url(#g2)"/>
    <rect x="0" y="0" width="${W}" height="4" fill="url(#acc)"/>
  </g>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="20" fill="none" stroke="${t.chipBorder}" stroke-opacity="${mode === 'dark' ? 0.9 : 1}"/>

  <g direction="${c.dir}">
    <circle cx="${rtl ? textX - 5 : textX + 5}" cy="74" r="5" fill="${t.a3}"/>
    <circle class="pulse" cx="${rtl ? textX - 5 : textX + 5}" cy="74" r="5" fill="${t.a3}"/>
    <text x="${rtl ? textX - 18 : textX + 18}" y="79" text-anchor="${anchor}" font-family="${rtl ? SANS : MONO}" font-size="13" fill="${t.muted}" letter-spacing="${rtl ? 0 : 1.6}">${esc(c.kicker)}</text>
    <text x="${textX}" y="148" text-anchor="${anchor}" font-family="${SANS}" font-size="${rtl ? 58 : 56}" font-weight="800" fill="${t.text}" letter-spacing="${rtl ? 0 : -1}">${esc(c.name)}</text>
    <rect x="${rtl ? textX - 120 : textX}" y="166" width="120" height="4" rx="2" fill="url(#acc)"/>
    <text x="${textX}" y="206" text-anchor="${anchor}" font-family="${SANS}" font-size="20" font-weight="600" fill="${t.sub}">${esc(c.line1)}</text>
    <text x="${textX}" y="232" text-anchor="${anchor}" font-family="${SANS}" font-size="${rtl ? 17 : 17}" fill="${t.muted}">${esc(c.line2)}</text>
  </g>
  ${chips}

  <g filter="url(#sh)">
    <rect x="${termX}" y="${termY}" width="${termW}" height="${termH}" rx="14" fill="${t.term}" stroke="${t.termBorder}"/>
  </g>
  <path d="M${termX + 14} ${termY}h${termW - 28}a14 14 0 0 1 14 14v22h-${termW}v-22a14 14 0 0 1 14-14z" fill="${t.termBar}"/>
  <circle cx="${termX + 22}" cy="${termY + 18}" r="5.5" fill="#ff5f57"/><circle cx="${termX + 40}" cy="${termY + 18}" r="5.5" fill="#febc2e"/><circle cx="${termX + 58}" cy="${termY + 18}" r="5.5" fill="#28c840"/>
  <text x="${termX + termW / 2}" y="${termY + 23}" text-anchor="middle" font-family="${MONO}" font-size="12" fill="#8b93a3">deploy — ${esc(host)}</text>
  <g>
    ${termText}
  </g>
  <rect class="cur" x="${termX + 24}" y="${cursorY + 8}" width="9" height="16" fill="${t.a2}"/>

  <line x1="64" y1="330" x2="${W - 64}" y2="330" stroke="${t.chipBorder}"/>
  <line class="sweep" x1="64" y1="330" x2="${W - 64}" y2="330" stroke="url(#acc)" stroke-width="2" stroke-dasharray="80 160"/>
  <g direction="${c.dir}">
    ${statsSvg}
  </g>
</svg>
`;
}

for (const lang of ['en', 'ar']) {
  for (const mode of ['dark', 'light']) {
    const suffix = lang === 'en' ? '' : '-ar';
    writeFileSync(`assets/hero${suffix}-${mode}.svg`, build(lang, mode));
  }
}
console.log('hero ->', JSON.stringify({ featuredToday: pick.id, live: live.length, contributions: stats.contributions }));
