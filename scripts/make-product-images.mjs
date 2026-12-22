// Generates 1000×1200 images that don't come from photography:
//  - combo products: their items' photos arranged as cards on a cream background
//  - products without a photo yet (Sugar Free Powder): a branded placeholder
// Run from the folder that holds mirasha/ and backend/, after adding combos:  npm run product-images
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import products from "../../backend/src/data/products.js";

const require = createRequire(fileURLToPath(new URL("../package.json", import.meta.url)));
const sharp = require("sharp");
sharp.cache(false);

const W = 1000;
const H = 1200;
const OUT = fileURLToPath(new URL("../public/products/", import.meta.url));
const LOGO = fileURLToPath(new URL("../public/brand/mirasha-logo.png", import.meta.url));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

async function card(slug, w) {
  const h = Math.round(w * 1.2);
  const img = await sharp(readFileSync(`${OUT}${slug}.jpg`)).resize(w, h).toBuffer();
  const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${Math.round(w * 0.07)}"/></svg>`);
  return { buf: await sharp(img).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer(), w, h };
}

async function shadow(w, h) {
  const svg = Buffer.from(`<svg width="${w + 80}" height="${h + 80}"><rect x="40" y="52" width="${w}" height="${h}" rx="${Math.round(w * 0.07)}" fill="rgba(40,30,10,0.28)"/></svg>`);
  return sharp(svg).blur(18).png().toBuffer();
}

async function makeCombo(p) {
  const slugs = p.components.map((c) => c.slug);
  const n = slugs.length;
  const cw = n === 2 ? 470 : 380;
  const cards = await Promise.all(slugs.map((s) => card(s, cw)));
  const sh = await shadow(cards[0].w, cards[0].h);
  // two items: overlapping pair; three or four: 2×2 grid
  const spots =
    n === 2
      ? [
          { left: 50, top: 150 },
          { left: W - 50 - cw, top: 250 },
        ]
      : [
          { left: 100, top: 90 },
          { left: W - 100 - cw, top: 90 },
          { left: 100, top: 90 + cards[0].h + 40 },
          { left: W - 100 - cw, top: 90 + cards[0].h + 40 },
        ].slice(0, n);
  const layers = [];
  cards.forEach((c, i) => {
    layers.push({ input: sh, left: spots[i].left - 40, top: spots[i].top - 40 });
    layers.push({ input: c.buf, left: spots[i].left, top: spots[i].top });
  });
  const bg = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="g" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#fbf7ee"/><stop offset="1" stop-color="#ece3cf"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#g)"/>
      <rect x="0" y="${H - 150}" width="${W}" height="150" fill="#1a4331"/>
      <text x="60" y="${H - 85}" font-family="Georgia, serif" font-size="46" fill="#f3e7c8">${esc(p.name)}</text>
      <text x="60" y="${H - 42}" font-family="Arial, sans-serif" font-size="20" letter-spacing="5" fill="#c9a45c">MIRASHA COMBO · ${n} PRODUCTS</text>
    </svg>`
  );
  await sharp(bg).composite(layers).jpeg({ quality: 88, mozjpeg: true }).toFile(`${OUT}${p.slug}.jpg`);
  console.log("combo", p.slug);
}

async function makePlaceholder(p) {
  const logo = await sharp(LOGO).resize(480).toBuffer();
  const meta = await sharp(logo).metadata();
  const gold = await sharp({ create: { width: meta.width, height: meta.height, channels: 4, background: "#c9a45c" } })
    .composite([{ input: logo, blend: "dest-in" }])
    .png()
    .toBuffer();
  const text = Buffer.from(
    `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <text x="500" y="720" text-anchor="middle" font-family="Georgia, serif" font-size="64" fill="#efe3c4">${esc(p.name)}</text>
      <line x1="430" y1="768" x2="570" y2="768" stroke="#c9a45c" stroke-width="2"/>
      <text x="500" y="828" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" letter-spacing="7" fill="#c9a45c">IMAGE COMING SOON</text>
    </svg>`
  );
  await sharp({ create: { width: W, height: H, channels: 3, background: "#16352a" } })
    .composite([
      { input: gold, left: Math.round((W - meta.width) / 2), top: 400 },
      { input: text, left: 0, top: 0 },
    ])
    .jpeg({ quality: 90 })
    .toFile(`${OUT}${p.slug}.jpg`);
  console.log("placeholder", p.slug);
}

for (const p of products) {
  if (p.isCombo) await makeCombo(p);
  else if (p.slug === "sugar-free-powder") await makePlaceholder(p);
}
