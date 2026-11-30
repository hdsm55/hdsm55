#!/usr/bin/env node
/**
 * build-readme.mjs — يولّد كتلة المنتجات في README.md و README.ar.md من data/products.json.
 * يستبدل فقط ما بين <!-- BEGIN:products --> و <!-- END:products --> — باقي الملف يُحرَّر يدوياً.
 * التشغيل: node scripts/build-readme.mjs   (--check: يفشل إن كان الملف غير محدَّث، مفيد في CI)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const { products, categories } = JSON.parse(readFileSync('data/products.json', 'utf8'));
const check = process.argv.includes('--check');

const t = {
  en: {
    count: (n) => `**${n} products live in production** — each one designed, built, deployed and operated by me.`,
    more: (n) => `More live products (${n})`,
    privateBeta: 'private beta',
  },
  ar: {
    count: (n) => `**${n} منتجاً يعمل في الإنتاج** — كلٌّ منها صمّمته وبنيته ونشرته وأشغّله بنفسي.`,
    more: (n) => `منتجات حيّة أخرى (${n})`,
    privateBeta: 'نسخة تجريبية خاصة',
  },
};

const host = (u) => new URL(u).host;
const live = products.filter((p) => !p.private && p.category !== 'company');

function block(lang) {
  const L = t[lang];
  const featured = products.filter((p) => p.featured && !p.private && existsSync(`assets/cards/${p.id}.svg`));
  const featuredIds = new Set(featured.map((p) => p.id));
  const out = [L.count(live.length), '', '<table>'];

  for (let i = 0; i < featured.length; i += 2) {
    out.push('<tr>');
    for (const p of featured.slice(i, i + 2)) {
      out.push(
        `<td width="50%" valign="top">`,
        `<a href="${p.url}"><img src="assets/cards/${p.id}.svg" width="100%" alt="${p.name[lang]} — ${host(p.url)}" /></a>`,
        '',
        `**[${p.name[lang]}](${p.url})** · _${categories[p.category][lang]}_<br />`,
        p.desc[lang],
        '',
        `</td>`,
      );
    }
    out.push('</tr>');
  }
  out.push('</table>', '');

  const rest = products.filter((p) => !featuredIds.has(p.id));
  out.push('<details>', `<summary><b>${L.more(rest.length)}</b></summary>`, '');
  for (const [cat, label] of Object.entries(categories)) {
    const items = rest.filter((p) => p.category === cat);
    if (!items.length) continue;
    out.push(`**${label[lang]}**`, '');
    for (const p of items) {
      const name = p.private ? `${p.name[lang]} · <sub>${L.privateBeta}</sub>` : `[${p.name[lang]}](${p.url})`;
      out.push(`- ${p.emoji} ${name} — ${p.desc[lang]}`);
    }
    out.push('');
  }
  out.push('</details>');
  return out.join('\n');
}

let stale = false;
for (const [file, lang] of [['README.md', 'en'], ['README.ar.md', 'ar']]) {
  const src = readFileSync(file, 'utf8');
  const re = /(<!-- BEGIN:products -->)[\s\S]*?(<!-- END:products -->)/;
  if (!re.test(src)) throw new Error(`${file}: products markers not found`);
  const next = src.replace(re, (_, a, b) => `${a}\n${block(lang)}\n${b}`);
  if (next !== src) {
    stale = true;
    if (!check) writeFileSync(file, next);
  }
  console.log(`${file}: ${next === src ? 'up to date' : check ? 'STALE' : 'updated'}`);
}
if (check && stale) process.exit(1);
