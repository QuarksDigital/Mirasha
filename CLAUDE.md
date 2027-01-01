@AGENTS.md

# Mirasha storefront (this repository: the website)

The full guide is `HANDOFF.md` in this repository. Read the part you need before a bigger change: setup (3), how it all fits together (4), where things live (5), recipes (6), Shopify (7), publishing (9). The API is the second repository, expected next to this one as `../backend`, with its own `CLAUDE.md`.

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind 4, GSAP, Lenis, Three.js.

## Safety
- Develop only against the local API and its local data. `MONGODB_URI` in `backend/.env` must be empty. If it isn't, stop and ask the person before running anything.
- Both repositories are public. Never commit passwords, keys, tokens, the admin address, admin emails or customer details, and never print them in chat.
- A push to `main` goes live by itself. Commit, push or merge only when the person has said yes to that step.
- Don't create accounts, place orders or change data on the live site unless the person asks for exactly that.

## Checks before saying something is done
- `npx tsc --noEmit` and `npx eslint .`
- `npm run build` for anything beyond text or styling (the local API should be running)
- Look at the page itself, at phone width (390) and desktop width, with the browser console open. No errors, no sideways scrolling.
- `npm test` in `../backend` when the API changed

## Rules of this site (the owner asked for each of these)
- Customers never see the word "Shopify", and never see a Shopify page except the payment page. The admin panel may use the word.
- No em dashes, in text or code comments. Use a normal dash, a comma or a full stop.
- Never invent facts the shop would have to keep: delivery or return times, licence numbers, medical claims, reviews. Leave such a field empty; the pages hide empty ones.
- Orders can't be cancelled, returned or refunded. Only an item damaged in shipping or delivered by mistake is exchanged (the client's own text, January 2027). A faulty or expired item can still be reported on the order page: the law may require more than the policy says. The rule is written in `lib/policies.ts` (page, FAQ, `FINAL_SALE` line), `RETURNS` data for Google in `lib/seo.ts`, and `../backend/src/ai/site-guide.js` (the assistant): change all of them together.
- Messages: `toast.success/error/warning/info` and `ask()` from `lib/feedback.ts`, or `<Notice>` inside a page. Never `alert()` or `confirm()`. Green worked, red failed, amber needs care, blue is information.
- Anything that opens or closes goes in `<Presence>` with `<Pop>`, `<Fade>` or `<Expand>` (`components/ui/Motion.tsx`), so it grows out of the button that opened it.
- Icons come from `components/ui/Icon.tsx`: single colour line icons, no emoji. Badges use `components/product/DealTag.tsx`.
- Colours are the tokens at the top of `app/globals.css` (`bg-brand`, `text-gold`, `border-line`, `bg-bone`...). Page width: `container-x`, plus `container-wide` where a section should be wider (home page, footer).
- Text on marketing pages goes through `<T k="page.section.name" d="Default text" />` so admins can edit it on the page. Never rename an existing `k`: the saved text would be lost.
- Searching waits 1.5 seconds after the last key (`lib/debounce.ts`); Enter searches at once.
- "Reduce motion" on the visitor's computer must not break the opening scene: Lenis keeps `respectReducedMotion: false` (`components/providers/SmoothScroll.tsx`), otherwise the scene jumps past in one frame.
- Titles, descriptions and structured data of products are made automatically in `lib/product-seo.ts` and `lib/seo.ts`. New pages use `pageMeta(...)`.
- Dates are shown in Indian time: pass `timeZone: "Asia/Kolkata"`.
- The page has its own scroll bar and smooth scrolling (Lenis). Give inner scrolling areas `data-lenis-prevent`.

## Traps
- A new public page needs its address in the `PAGE` pattern of `lib/track.ts` and `../backend/src/visits.js` (both the same), otherwise its visits aren't counted. Never send the admin address or an order's address to either counter.
- Install packages from inside the folder (`cd mirasha`, then `npm install`), never with `npm --prefix`: on Windows that adds a wrong `"mirasha-store": "file:.."` line to `package.json`.
- Server reads of the API live in `lib/api.ts`, each with `"use cache"` and `cacheTag(CMS_TAG)`. Browser calls use `lib/client-api.ts` (same address, `/api/*`), which also clears that cache after an admin change.
- `lib/semantic.js` and `../backend/src/ai/semantic.js` must stay identical. Change both.
- `lib/catalogue.json` and `lib/content.json` are generated: edit `../backend/src/data/` and run `node scripts/sync-catalogue.mjs`.
- The browser only loads what `CSP` in `next.config.ts` allows. A new outside script, embed or service must be added there.
- A link target from the address bar or the assistant goes through `safePath` (`lib/safe-path.ts`), a CSV cell through `csvCell` (`lib/csv.ts`).
- `proxy.ts` signs the visitor's address for the API. Server reads of the API send `fromSite()` (`lib/api.ts`), otherwise they count as one visitor.
- Photos uploaded by admins need `unoptimized={isUploaded(src)}` on `next/image`.
- `/panel-internal` must keep answering 404 when opened directly. The admin panel opens only at the secret address (`proxy.ts`).
