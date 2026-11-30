#!/usr/bin/env node
/**
 * gen-cards.mjs — بطاقات مرئية مولّدة محلياً (بدل خدمات خارجية قد تتعطل):
 *   assets/cards/<id>.svg          — لقطة المنتج داخل إطار متصفح (من assets/shots، عبر shoot-products.mjs)
 *   assets/gh-streak-{dark,light}.svg — بطاقة المشروع مفتوح المصدر gh-streak
 * التشغيل: node scripts/gen-cards.mjs
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const { products } = JSON.parse(readFileSync('data/products.json', 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const SANS = `'Segoe UI',Inter,system-ui,-apple-system,'Noto Sans Arabic','Noto Sans',sans-serif`;
const MONO = `'JetBrains Mono','Fira Code',ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;

/* ---------- بطاقات المنتجات ---------- */
mkdirSync('assets/cards', { recursive: true });
const W = 480;
const BAR = 34;
const IMG_H = 300;
const H = BAR + IMG_H;
let made = 0;
for (const p of products.filter((x) => x.featured && !x.private)) {
  const shot = `assets/shots/${p.id}.jpg`;
  if (!existsSync(shot)) {
    console.warn(`skip ${p.id}: no screenshot (run scripts/shoot-products.mjs)`);
    continue;
  }
  const b64 = readFileSync(shot).toString('base64');
  const host = new URL(p.url).host;
  const pillW = Math.min(300, host.length * 7.4 + 44);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(p.name.en)} — ${esc(host)}">
  <title>${esc(p.name.en)} — ${esc(host)}</title>
  <defs>
    <clipPath id="c"><rect width="${W}" height="${H}" rx="12"/></clipPath>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".72" stop-color="#0b0f19" stop-opacity="0"/><stop offset="1" stop-color="#0b0f19" stop-opacity=".55"/></linearGradient>
  </defs>
  <style>.p{animation:p 2.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes p{0%,100%{opacity:.5;transform:scale(1)}50%{opacity:0;transform:scale(2.6)}}@media (prefers-reduced-motion:reduce){.p{animation:none;opacity:0}}</style>
  <g clip-path="url(#c)">
    <rect width="${W}" height="${H}" fill="#131826"/>
    <image x="0" y="${BAR}" width="${W}" height="${IMG_H}" preserveAspectRatio="xMidYMin slice" href="data:image/jpeg;base64,${b64}" xlink:href="data:image/jpeg;base64,${b64}"/>
    <rect y="${BAR}" width="${W}" height="${IMG_H}" fill="url(#fade)"/>
    <rect width="${W}" height="${BAR}" fill="#161c2b"/>
    <line x1="0" y1="${BAR - 0.5}" x2="${W}" y2="${BAR - 0.5}" stroke="#2a3142"/>
  </g>
  <circle cx="18" cy="17" r="4.5" fill="#ff5f57"/><circle cx="33" cy="17" r="4.5" fill="#febc2e"/><circle cx="48" cy="17" r="4.5" fill="#28c840"/>
  <rect x="${(W - pillW) / 2}" y="7" width="${pillW}" height="20" rx="10" fill="#0d111b" stroke="#2a3142"/>
  <circle cx="${(W - pillW) / 2 + 14}" cy="17" r="3.5" fill="#34d399"/>
  <circle class="p" cx="${(W - pillW) / 2 + 14}" cy="17" r="3.5" fill="#34d399"/>
  <text x="${(W - pillW) / 2 + 26}" y="21.5" font-family="${MONO}" font-size="11.5" fill="#c3cad6">${esc(host)}</text>
  <text x="${W - 14}" y="21.5" text-anchor="end" font-family="${SANS}" font-size="10" font-weight="700" fill="#34d399" letter-spacing="1">LIVE</text>
  <rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="12" fill="none" stroke="#2a3142"/>
</svg>
`;
  writeFileSync(`assets/cards/${p.id}.svg`, svg);
  made++;
}

/* ---------- بطاقة gh-streak ---------- */
function repoInfo() {
  try {
    const out = execFileSync('gh', ['api', 'repos/hdsm55/gh-streak', '--jq', '{s:.stargazers_count,f:.forks_count}'], { encoding: 'utf8' });
    let tag = '';
    try {
      tag = execFileSync('gh', ['api', 'repos/hdsm55/gh-streak/releases/latest', '--jq', '.tag_name'], { encoding: 'utf8' }).trim();
    } catch {}
    return { ...JSON.parse(out), tag };
  } catch {
    return { s: 0, f: 0, tag: '' };
  }
}
const info = repoInfo();
const themes = {
  dark: { bg: '#0d111b', border: '#2a3142', text: '#f0f3f8', sub: '#c3cad6', muted: '#8b93a3', a1: '#a78bfa', a2: '#38bdf8', a3: '#34d399', code: '#151b28' },
  light: { bg: '#ffffff', border: '#d9dfe8', text: '#0f172a', sub: '#334155', muted: '#64748b', a1: '#6d4aff', a2: '#0284c7', a3: '#059669', code: '#f3f5f9' },
};
for (const [mode, t] of Object.entries(themes)) {
  const CW = 840;
  const CH = 200;
  // شبكة مساهمات مصغّرة زخرفية مع «سلسلة» متصلة في نهايتها
  const cells = [];
  const cols = 22;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < 7; r++) {
      const seed = Math.sin((c + 1) * 12.9898 + (r + 1) * 78.233) * 43758.5453;
      const v = seed - Math.floor(seed);
      const streak = c >= cols - 5;
      const lvl = streak ? 0.55 + v * 0.45 : v < 0.35 ? 0 : v * 0.8;
      const fill = lvl === 0 ? t.border : t.a3;
      const op = lvl === 0 ? (mode === 'dark' ? 0.6 : 0.7) : Math.max(0.25, lvl).toFixed(2);
      const d = (c * 0.04 + r * 0.02).toFixed(2);
      cells.push(`<rect class="c" style="animation-delay:${d}s" x="${CW - 32 - (cols - c) * 15}" y="${38 + r * 15}" width="11" height="11" rx="2.5" fill="${fill}" fill-opacity="${op}"/>`);
    }
  }
  const meta = [`MIT`, `Node ≥ 18`, `zero deps`, info.tag && `${info.tag}`, info.s ? `★ ${info.s}` : ''].filter(Boolean);
  let mx = 32;
  const metaSvg = meta
    .map((m) => {
      const w = m.length * 7.2 + 22;
      const g = `<rect x="${mx}" y="148" width="${w}" height="24" rx="12" fill="none" stroke="${t.border}"/><text x="${mx + w / 2}" y="164" text-anchor="middle" font-family="${MONO}" font-size="11.5" fill="${t.muted}">${esc(m)}</text>`;
      mx += w + 8;
      return g;
    })
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" role="img" aria-label="gh-streak — track your GitHub contribution streak from public data only">
  <title>gh-streak — track your GitHub contribution streak from public data only</title>
  <defs><linearGradient id="acc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.a1}"/><stop offset=".55" stop-color="${t.a2}"/><stop offset="1" stop-color="${t.a3}"/></linearGradient></defs>
  <style>.c{animation:c .5s ease-out both}@keyframes c{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.c{animation:none}}</style>
  <rect x=".5" y=".5" width="${CW - 1}" height="${CH - 1}" rx="14" fill="${t.bg}" stroke="${t.border}"/>
  <rect x="14" y="0" width="${CW - 28}" height="3" rx="1.5" fill="url(#acc)"/>
  <text x="32" y="50" font-family="${MONO}" font-size="12" fill="${t.muted}" letter-spacing="1.4">OPEN SOURCE · CLI</text>
  <text x="32" y="86" font-family="${SANS}" font-size="28" font-weight="800" fill="${t.text}">gh-streak</text>
  <text x="32" y="112" font-family="${SANS}" font-size="14.5" fill="${t.sub}">Track your GitHub contribution streak — public data only.</text>
  <text x="32" y="132" font-family="${SANS}" font-size="14.5" fill="${t.sub}">No auth, no keys, no dependencies.</text>
  ${metaSvg}
  <rect x="${CW - 32 - cols * 15 - 4}" y="152" width="${cols * 15}" height="26" rx="7" fill="${t.code}"/>
  <text x="${CW - 32 - cols * 15 + 8}" y="169" font-family="${MONO}" font-size="12.5" fill="${t.text}"><tspan fill="${t.a3}">$</tspan> npx gh-streak &lt;username&gt;</text>
  ${cells.join('')}
</svg>
`;
  writeFileSync(`assets/gh-streak-${mode}.svg`, svg);
}
console.log('cards ->', JSON.stringify({ products: made, ghStreak: info }));
