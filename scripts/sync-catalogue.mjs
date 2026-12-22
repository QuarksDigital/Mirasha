// Copies the backend's catalogue and default content into the frontend as a fallback, used
// when the API is unreachable (e.g. a frontend-only deploy). Run after editing anything in
// backend/src/data/:  npm run sync:catalogue
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import products, { categories } from "../../backend/src/data/products.js";
import posts from "../../backend/src/data/posts.js";
import { offers, settings, testimonials, videos } from "../../backend/src/data/content.js";

const out = (name) => fileURLToPath(new URL(`../lib/${name}`, import.meta.url));

writeFileSync(out("catalogue.json"), JSON.stringify({ products, categories }, null, 2) + "\n");
console.log(`Wrote ${products.length} products and ${categories.length} categories to mirasha/lib/catalogue.json`);

// Without the popup: its coupon can't be used while the API is down.
const publicSettings = Object.fromEntries(Object.entries(settings).filter(([k]) => k !== "key" && k !== "popup"));
writeFileSync(
  out("content.json"),
  JSON.stringify(
    {
      settings: publicSettings,
      offers: offers.filter((o) => o.active),
      testimonials: testimonials.filter((t) => t.active),
      videos: videos.filter((v) => v.active),
      posts,
    },
    null,
    2
  ) + "\n"
);
console.log(`Wrote ${posts.length} posts, ${offers.length} offers and ${videos.length} videos to mirasha/lib/content.json`);
