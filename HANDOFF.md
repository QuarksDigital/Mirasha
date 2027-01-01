# Mirasha: handoff guide

Everything needed to keep changing [www.mirasha.in](https://www.mirasha.in) with your own Claude account. Written on 23 December 2026.

This file is in a public repository, so it contains no passwords, keys, admin emails or the admin address. You don't need any of them to work: your computer gets its own copy of the site with its own data.

**Contents**

1. [For the owner: before she starts](#1-for-the-owner-before-she-starts)
2. [The project in two minutes](#2-the-project-in-two-minutes)
3. [Set up your computer](#3-set-up-your-computer)
4. [How it all fits together](#4-how-it-all-fits-together)
5. [Where things live](#5-where-things-live)
6. [How to make common changes](#6-how-to-make-common-changes)
7. [Shopify](#7-shopify)
8. [Checking your work](#8-checking-your-work)
9. [Publishing](#9-publishing)
10. [Working with Claude on this project](#10-working-with-claude-on-this-project)
11. [When something goes wrong](#11-when-something-goes-wrong)
12. [What is unfinished](#12-what-is-unfinished)
13. [All settings (environment variables)](#13-all-settings-environment-variables)
14. [Handing it back](#14-handing-it-back)

---

## 1. For the owner: before she starts

- [ ] **Give her the latest work**: push both repositories, or send her the handoff zip.
- [ ] **Invite her GitHub account** to both repositories with write access: on GitHub, open the repository, then Settings, Collaborators (for a repository in an organisation: Collaborators and teams).
  - Website: `QuarksDigital/Mirasha`
  - API: `SkSin19/Mirasha-Backend`
- [ ] **Decide who publishes.** A push to `main` changes the live site within minutes. The safest arrangement: she works on branches and opens pull requests, and you merge them.
- [ ] **Optional: admin access to the live site**, so she can edit products and text there without code. Give her an admin account of her own, and send its password and the admin address privately (a password manager or a call, not a group chat). Never through GitHub.
- [ ] **Optional: Shopify access** as a staff member or collaborator, only if she will work in the shop itself.

**She does not need:** your Claude account, the database address, the Render or Vercel login, Shopify keys, or your `.env` files. Don't send those files: they open the live database and the shop.

**While she is working,** don't both change the same files. Agree who does what, and pull before you start (section 9).

---

## 2. The project in two minutes

Mirasha is an online shop for Ayurvedic and wellness products in India. It has two programs:

| | Website | API |
|---|---|---|
| What it does | The pages customers and admins see | Data, sign-in, orders, Shopify, the assistant |
| Folder | `mirasha` | `backend` |
| Repository | `QuarksDigital/Mirasha` | `SkSin19/Mirasha-Backend` |
| Made with | Next.js 16, React 19, TypeScript, Tailwind 4 | Node 22, Express 5, JavaScript |
| Runs live on | Vercel, `www.mirasha.in` | Render, `mirasha-backend-5ujb.onrender.com` |
| On your computer | http://localhost:3000 | http://localhost:4000 |

Around them:

- **MongoDB Atlas** holds the live data: products, customers, orders, texts, uploaded photos.
- **Shopify** takes the payments and is where the shop owner manages products, stock, coupons and orders. The client requires it. Customers only ever see its payment page.
- **Claude API** powers Mira, the assistant on the site. Without a key it gives simpler built-in answers.
- **MSG91** sends sign-in codes by SMS. Without its keys, sign-in works with email and password.

What a visitor can do: browse and search products, read the journal, use offers and coupons, create an account, save addresses, pay, follow orders, report a damaged or wrong item, write reviews with photos, chat with Mira.

What an admin can do: everything in the admin panel, and edit text and pictures directly on the pages with **Edit site**.

---

## 3. Set up your computer

You need, once:

- [Node.js](https://nodejs.org) 22 or newer (`node -v` shows the version)
- [Git](https://git-scm.com), signed in to your GitHub account
- [Claude Code](https://code.claude.com/docs), as the desktop app, in the terminal or in your editor, signed in with **your own** Claude account

**Did you get this guide in a zip file?** Then run the first four commands below, unzip the file into `mirasha-project` and choose to replace files when asked, and go on with the fifth command. The zip has files that are not on GitHub yet. Put them in your first commit, on a branch (section 9).

Then run these in a terminal, one after the other. The folder names `mirasha` and `backend` matter.

```
mkdir mirasha-project
cd mirasha-project
git clone https://github.com/QuarksDigital/Mirasha.git mirasha
git clone https://github.com/SkSin19/Mirasha-Backend.git backend
node mirasha/scripts/setup-workspace.mjs
npm install
npm run install:all
npm run dev
```

Open http://localhost:3000. The first load takes a little longer, because pages are built when you open them.

What the setup script made:

| File | What it is |
|---|---|
| `backend/.env`, `mirasha/.env.local` | Local settings with random secrets of your own |
| `package.json` | The commands `npm run dev`, `npm test` and so on for both programs |
| `CLAUDE.md` | Tells Claude to read the rules of both repositories |
| `.claude/launch.json` | Lets Claude start both programs in its preview |

**Your local admin:** the `ADMIN_ACCOUNTS` line in `backend/.env` has the email and password, separated by a colon. Sign in at http://localhost:3000/login, open My account, then **Admin panel**.

**Your local data** starts with the products and texts in `backend/src/data`. It is not a copy of the live site, so prices, texts and products there can differ. To start again from the beginning, stop the server, delete the folder `backend/.data` and start it again.

**What works differently on your computer:**

- There is no Shopify, so checkout is the site's own simple form and nothing is charged. Order IDs look like `#MWT00001`.
- SMS codes are not sent. Creating an account asks for one: it is printed in the terminal, in a line that starts with `[otp] TEST code`. Use any made-up Indian mobile number (10 digits, starting with 6 to 9).
- Mira gives the built-in answers.

> **Never** put the live `MONGODB_URI` or the `SHOPIFY_...` keys in your local settings. Your computer would then change the real shop, starting the moment the server starts.

---

## 4. How it all fits together

**A page is opened.** Next.js on Vercel builds it with data from the API (`mirasha/lib/api.ts`) and keeps the result for some minutes. If the API can't be reached, it uses a built-in copy of the products and texts (`lib/catalogue.json`, `lib/content.json`), so the site doesn't go blank.

**The browser needs something** (cart prices, sign-in, orders). It calls `/api/...` on the website's own address, and Next.js passes that on to the API (`next.config.ts`). That way the sign-in cookie belongs to the website.

**An admin changes something.** The API saves it, writes it to the activity log, sends product and coupon changes to Shopify, and the website's kept pages are cleared so that everybody sees the change.

**Someone changes something in Shopify.** Shopify notifies the API, which copies the change to the website within seconds. A check every five minutes catches anything that was missed.

**A customer pays.**

1. The cart is priced by the API. The browser's prices are never trusted.
2. The API creates a Shopify cart, and the customer goes to the payment page.
3. After payment, Shopify notifies the API (a "webhook").
4. The API saves the order with Shopify's order ID and links it to the customer's account.
5. Packing, shipping and cancelling happen in Shopify and arrive the same way.

**Signing in.** Passwords are stored scrambled (scrypt). The session is a cookie that scripts can't read, valid for 7 days. Changing the password signs out all other devices.

**The admin panel** opens only at a secret address (`ADMIN_PATH`), and every admin request is checked on the server. Other people get "not found".

**What protects the site.**

- Every request with data is cleaned first (`backend/src/validate.js`): hidden characters go, database commands and odd nesting are refused. What admins save is checked field by field against the `SAVED` list there. **A field that isn't in that list is not saved.** On your computer the API then prints a `[validate]` line.
- Limits per visitor (`backend/src/limits.js`): 600 reads and 120 changes a minute in general, and much less for sign-in, codes, orders, coupons, uploads and the chat. The website passes the visitor's address on, signed with `ADMIN_PATH` (`mirasha/proxy.ts`, checked in `backend/src/client-ip.js`). If that value differs between Vercel and Render, all visitors share one limit.
- The browser only loads what the list in `mirasha/next.config.ts` allows (`CSP`). Photos and videos may come from any https address. A new outside script, embedded page or service must be added there, otherwise it stays blank and the console says "Content Security Policy".
- An address that comes from a link or from the assistant goes through `safePath` (`mirasha/lib/safe-path.ts`). Cells of CSV files go through `csvCell` (`mirasha/lib/csv.ts`).
- Two requests at the same moment can't both create the same account, review, request or order number: such steps wait in a `queue()` (`backend/src/turn.js`). It works inside one running server, so keep the API on one instance in Render.
- Signing out ends the session on the server too, and removes the payment link and delivery address from the browser (`PERSONAL` in `mirasha/components/providers/AuthProvider.tsx`). Anything new that is kept in the browser about a person belongs in that list.
- Answers of the API are never cached by browsers or hosts (`Cache-Control: private, no-store`), except uploaded photos and videos.
- The live API stops when it can't reach its database or has no `JWT_SECRET`. It never carries on with local files.

**Order IDs** are the same text on the website, in the database and in Shopify: `#` and 8 characters, such as `#MW001017`. Shopify makes the number; the text in front of it is set in Shopify under Settings, General, Order ID. The number grows and the letters give way, so the length stays the same:

| Order number | Prefix to set in Shopify | Example |
|---|---|---|
| up to 9,999 | `#MW00` | `#MW001017` |
| up to 99,999 | `#MW0` | `#MW010000` |
| up to 999,999 | `#MW` | `#MW100000` |
| up to 9,999,999 | `#M` | `#M1000000` |
| up to 99,999,999 | `#` | `#10000000` |

---

## 5. Where things live

### Website (`mirasha/`)

| Path | What is there |
|---|---|
| `app/` | One folder per page address. `app/page.tsx` is the home page, `app/layout.tsx` wraps every page |
| `app/globals.css` | Colours, page width, buttons, animations. Colours are at the top |
| `app/panel-internal/` | The admin panel's page (hidden, see `proxy.ts`) |
| `components/home/` | The sections of the home page, in the order listed in `app/page.tsx` |
| `components/hero/` | The 3D opening scene |
| `components/layout/` | Header, footer, search box, cart drawer, chat and WhatsApp buttons, loading screen |
| `components/product/` | Product card and row, photos, reviews, badges |
| `components/shop/` | Shop page with filters. Each category has its own page, `/shop/<category>` |
| `components/cart/` | Cart, coupons, both checkouts |
| `components/account/` | Sign-in and everything in My account. The first tab is `Overview` and `OverviewMore` in `AccountSections.tsx` |
| `components/admin/` | Admin panel. `schemas.ts` lists the fields of each form |
| `components/edit/` | Editing on the page: `T.tsx` (texts), `ItemEditor.tsx` (products, offers and so on) |
| `components/ui/` | Building blocks: `Icon`, `Motion` (opening and closing), `Notice`, `Feedback` |
| `components/providers/` | Who is signed in, the cart, smooth scrolling |
| `lib/api.ts` | Reading from the API while building pages |
| `lib/client-api.ts` | Calling the API from the browser |
| `lib/types.ts` | The shape of products, orders, settings |
| `lib/policies.ts` | The website's own policy texts |
| `lib/seo.ts`, `lib/product-seo.ts`, `app/sitemap.ts`, `app/robots.ts` | Search engines and link previews, see "Search engines and AI assistants" in section 6 |
| `app/feeds/google.xml/`, `app/llms.txt/`, `app/llms-full.txt/` | The product list for Google Merchant Center, and the shop in plain text for AI assistants |
| `lib/semantic.js` | Search that understands everyday and Hindi words. **Same file as in the API** |
| `public/` | Logo, cursors, product photos |
| `scripts/` | Workspace setup, the built-in copy, combo pictures |

### API (`backend/`)

| Path | What is there |
|---|---|
| `src/server.js` | Start-up: connects everything and runs the start-up steps |
| `src/routes/` | The addresses: `products`, `orders` (cart prices, coupons), `account`, `auth`, `content`, `admin`, `chat`, `newsletter`, `shopify` (checkout and webhooks) |
| `src/store/index.js` | Reading and writing data, the same for MongoDB and local files |
| `src/data/` | The first products, texts, coupons and articles |
| `src/auth.js`, `src/otp.js` | Sign-in, admin rights, SMS codes |
| `src/orders.js`, `src/reviews.js`, `src/addresses.js` | Rules for orders and order IDs, reviews, addresses |
| `src/validate.js`, `src/limits.js`, `src/client-ip.js` | What may come in, how often, and from whom. See section 4 |
| `src/uploads.js` | Uploaded photos and videos |
| `src/audit.js` | The activity log |
| `src/shopify*.js` | Everything about Shopify, see section 7 |
| `src/site-refresh.js` | Tells the website to drop its kept pages |
| `src/whatsapp.js`, `src/whatsapp-menu.js` | The WhatsApp bot, see "WhatsApp bot" in section 6 |
| `src/visits.js` | Counts visits per day and makes the Website report, see "Visitors and reports" in section 6 |
| `src/indexnow.js` | Tells Bing and other search engines about new and changed pages |
| `src/ai/` | Mira: the conversation (`mira`), what she can look up (`tools`), what she knows about the site (`site-guide`), the buttons she may show (`pages`), answers without a key (`basic`) |
| `tests/` | The automatic checks, see section 8 |

### Data collections

`products`, `categories`, `offers`, `coupons`, `posts` (journal), `testimonials`, `videos`, `knowledge` (extra texts for Mira), `settings`, `page_content` (texts edited on the page), `users`, `orders`, `reviews`, `review_photos`, `subscribers`, `audit_logs`, `chat_logs`, `whatsapp_chats`, `search_notices` (what search engines were told), `otps`, and for the sync `shopify_sync`, `shopify_coupons`, `removed_orders`.

---

## 6. How to make common changes

### First ask: does it need code at all?

| Change | Where |
|---|---|
| Product name, price, stock, photos, description | Admin panel or Shopify. They keep each other up to date |
| Coupons, categories, product order on the home page | Admin panel or Shopify |
| A headline or sentence on a page | Live site, signed in as admin: **Edit site** |
| Offers in the moving bar, popup, journal, videos, testimonials | Admin panel |
| Delivery times, time to report damage, business name, address, GSTIN, FSSAI, WhatsApp number | Admin panel, Settings |
| Policy texts | Shopify, Settings, Policies, or **Edit site** on the policy page |

Changing `backend/src/data` does **not** change the live site. Those files only fill an empty database.

### Change the look

- Colours: the tokens at the top of `mirasha/app/globals.css`. The whole site follows.
- One section: find it in `components/home/` or the matching folder.
- Page width: `container-x` in `globals.css` (1200 px). The home page sections and the footer add `container-wide` (up to 1600 px). The account page is wider on purpose (`app/account/page.tsx`).
- Always look at it on a phone width too.

### Add a section to the home page

1. Make a component in `components/home/`.
2. Put its texts in `<T k="home.mysection.title" d="Default text" />` so admins can edit them.
3. Add it to `app/page.tsx`.

Never rename an existing `k`. The text an admin saved under it would disappear.

### Add a page

1. Create `app/<address>/page.tsx` with `pageMeta(...)` from `lib/seo.ts`.
2. Add it to `app/sitemap.ts`, to `PAGE` in `lib/track.ts` and `backend/src/visits.js`, and link it in `components/layout/Footer.tsx` or `Header.tsx`.
3. Let Mira know: `backend/src/ai/pages.js` (button) and `backend/src/ai/site-guide.js` (what it is for).

### Add a field to products

1. Website: `lib/types.ts`, an empty value in `BLANK` in `lib/api.ts`, then the product page.
2. Admin forms: `components/admin/schemas.ts` and `components/edit/ItemEditor.tsx`.
3. Shopify: a line in `FIELDS` in `backend/src/shopify-fields.js` creates the box in Shopify and keeps both sides equal.
4. Mira: `backend/src/ai/tools.js`, if she should know it.
5. Its line under `products` in `SAVED` in `backend/src/validate.js`. Without it the field is not saved.
6. Older products don't have the field. The page must look right without it.

### Add a setting

1. A default in `backend/src/data/content.js` (`settings`). It is added to the live settings at the next start.
2. Its name in `PUBLIC_SETTINGS` in `backend/src/routes/content.js`, if the website needs it.
3. The type in `lib/types.ts` and the input in `Settings` in `components/admin/AdminSections.tsx`.
4. Its line under `settings` in `SAVED` in `backend/src/validate.js`. Without it the setting is not saved.

### Change an email address, phone number or link shown on the site

It is probably a setting. Look in the admin panel before changing code.

### Search engines and AI assistants

Nothing has to be done for a new product. As soon as it is saved, here or in Shopify, it gets its title and description for search results, price, stock and reviews in the form Google reads, a place in the sitemap, in the product feed and in `llms.txt`, and Bing is told about it. Change how that text is made in `lib/product-seo.ts`. For a single product, fill in "Search title" and "Search description" in the admin panel or in Shopify.

- Each new page needs `pageMeta(...)`, and structured data from `lib/seo.ts` if a fitting kind exists.
- State only facts the page also shows. Google punishes invented reviews, prices and health claims.
- Pages are rebuilt after a change; old `/shop?category=x` addresses lead to `/shop/x` (`proxy.ts`).

Steps for the owner, once: add the site to Google Search Console and Bing Webmaster Tools, put their codes in the admin panel under Settings, and submit `https://www.mirasha.in/sitemap.xml`. In Google Merchant Center, add `https://www.mirasha.in/feeds/google.xml` as a product feed.

### Visitors and reports

Admin panel, tab Website report: visitors, pages, where people come from, searches, products and orders, next to the period before. An admin can also ask Mira to write a report from it.

- The browser tells `POST /api/visit` what was opened (`lib/track.ts`, `components/providers/Analytics.tsx`). `backend/src/visits.js` adds it to one record per Indian day. No cookie, no address, no name. Admins and search engines are not counted.
- A new public page: add its address to `PAGE` in both `lib/track.ts` and `backend/src/visits.js`, and its name to `PAGES` in `visits.js`.
- Google Analytics is optional: enter the `G-...` ID under Settings. Without it nothing from Google is loaded. Only the live address (`SITE_URL` in `lib/config.ts`) reports to Google, so a local copy or a preview never adds visits; to try it locally, start with `NEXT_PUBLIC_SITE_URL=http://localhost:3000` and a made-up ID in the local settings. The website reports pages, products, carts and the step to payment; the purchase itself can only be reported from the payment page (the store's Google app, same ID).
- The address of the admin panel and of single orders is never sent to either of them. Keep it that way.

### WhatsApp bot

Customers write to the shop's number and get a menu: products by category or need, offers, their orders, help, a person. Typed questions go to Mira. The team reads and answers in the admin panel, tab WhatsApp.

- Menus and texts: `backend/src/whatsapp-menu.js`. Sending, limits and rules: `backend/src/whatsapp.js`.
- One tap gives one message, because Meta charges for messages after a free monthly amount.
- Orders are shown only for the number that is writing. Never look one up from a number or name that somebody typed.
- WhatsApp allows free answers only within 24 hours of the customer's last message.
- After "Talk to a person" or an answer by the team, the bot is quiet in that chat for 24 hours, or until the customer sends "menu".

Switching it on (the owner does this):

1. On developers.facebook.com create a Business app and add WhatsApp to it.
2. Add the shop's phone number under WhatsApp, API Setup. A number that is used in the normal WhatsApp app can't simply be used here as well. Ask Meta or a WhatsApp provider about "coexistence", or use a new number.
3. In Business Settings create a system user with a permanent token (permissions `whatsapp_business_messaging` and `whatsapp_business_management`).
4. On Render set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET` and `WHATSAPP_VERIFY_TOKEN` (any long random text).
5. In the Meta app under WhatsApp, Configuration: webhook address `https://<the API on Render>/api/whatsapp/webhook`, the same verify token, then subscribe to `messages`.
6. In the admin panel under Settings, enter this number as the WhatsApp number, so the green button leads to the bot.

---

## 7. Shopify

**Read this before touching any `shopify` file.** Mistakes here change real prices, stock and orders.

| Belongs to | What |
|---|---|
| Both sides, kept equal | Products, sizes, prices, stock, photos, categories (Shopify calls them collections), coupons, product details (Shopify calls them metafields) |
| Shopify only | Payments, order numbers, packing, shipping, refunds |
| Website only | Customers' accounts, reviews, journal, page texts, offers, popup |

| File | Job |
|---|---|
| `shopify.js` | The payment page: creates the cart, checks webhooks, turns a Shopify order into ours, reads policies |
| `shopify-sync.js` | Products and stock in both directions, asking Shopify for notifications, the compare screen |
| `shopify-merge.js` | Finds what changed in Shopify since the last look and applies only that |
| `shopify-fields.js` | Extra product details stored in Shopify |
| `shopify-collections.js`, `shopify-coupons.js` | Categories and coupons |
| `routes/shopify.js` | Receives the webhooks and saves orders |

How it decides:

- Only the parts that were changed are sent, so work done on the other side isn't overwritten.
- A product's web address (slug) equals its Shopify handle. Sizes are matched by SKU. **Don't change SKUs or slugs** of existing products without a reason.
- When Shopify can't be reached, the change is saved here and tried again every few minutes.
- Switching off a coupon here deactivates it in Shopify. It is never deleted there.
- Webhooks can arrive twice, late or in the wrong order. `saveOrder` handles all three; keep it that way.
- An order deleted in Shopify is deleted here, and its ID is remembered so that a late message can't bring it back.

Limits set by Shopify, not by this code:

- An app can't change the order ID prefix or rename an order.
- Order numbers continue after orders are deleted.
- Order notifications to the app need the approval "Protected customer data access" in the app's settings. Until then orders arrive through the webhooks set up by hand under Settings, Notifications, Webhooks. Don't remove those.

You can't try a real Shopify payment on your computer. `npm test` covers the whole flow with a stand-in shop. A final test with the real one is done on the live site by the owner, with Shopify's test payment mode.

---

## 8. Checking your work

| What | Command | Where |
|---|---|---|
| Types | `npx tsc --noEmit` | `mirasha` |
| Code style and mistakes | `npx eslint .` | `mirasha` |
| Does it build | `npm run build` (keep the local API running) | `mirasha` |
| All API checks, about a minute | `npm test` | project folder or `backend` |

The first `npm test` downloads Shopify's public API description, so it needs the internet once.

Then look at it yourself:

- phone width (390 px) and desktop
- signed out, signed in as a customer, signed in as an admin
- empty cases: no orders, no reviews, a product without a photo
- the browser console: no red errors

---

## 9. Publishing

`main` is the live site. When something reaches `main`, Vercel publishes the website and Render publishes the API by themselves, usually within minutes.

**For every change:**

```
git switch main
git pull
git switch -c short-name-of-the-change
```

Work, check (section 8), then:

```
git add -A
git status
git commit -m "What changed, in one line"
git push -u origin short-name-of-the-change
```

Open a pull request on GitHub. The two repositories are separate: a change in both means two branches and two pull requests. Read `git status` before committing: no `.env` file may ever be in the list.

**Order matters** when both changed: publish the API first, wait until it is live, then the website. The website can live with a newer API, but not with an older one.

**Preview addresses from Vercel** for a branch may be connected to the **live** API, depending on the Vercel settings. Treat a preview like the real site: look, but don't place orders or edit things.

**Is it live?**

- API: `https://mirasha-backend-5ujb.onrender.com/api/health` answers `{"ok":true,"store":"mongodb"}`. `"store":"file"` means it lost the database: tell the owner at once.
- Website: open the changed page in a private window.
- If nothing has changed after 15 minutes, the owner should look at the deployment's log in Vercel or Render.

**Undo a bad change:** `git revert <commit>` and push it, or the owner goes back to the previous deployment in Vercel or Render. Never use `git push --force` on `main`.

Secrets are changed only by the owner, in the Render and Vercel dashboards. If your change needs a new one, write its name and purpose in the pull request, never its value.

---

## 10. Working with Claude on this project

Open Claude Code in the project folder, the one that holds `mirasha` and `backend`. It reads the three `CLAUDE.md` files by itself, with the owner's rules and the traps. It doesn't know the earlier conversations with the owner; what matters from them is in this guide.

**A good first message:**

> Read mirasha/HANDOFF.md, both CLAUDE.md files and the last 10 commits in both repositories. Check that MONGODB_URI in backend/.env is empty without showing me the file. Then start the site and tell me in a few sentences what you understand. Don't change anything yet.

**For a change:**

> On the cart page, [what you want]. Work on a new branch. Show me how it looks on a phone and on desktop. Run the checks from the handoff guide. Don't commit until I say so.

**For a bug:**

> When I [steps], I see [what happens] but expected [what should happen]. Find the cause first and explain it, then fix it and add a check to the tests.

Tips:

- One topic per conversation. Start a new one for the next topic.
- Screenshots help a lot, for bugs and for design.
- Before publishing, `/code-review` lets Claude look for mistakes in the change.
- Say no when Claude asks to push, delete or change live data and you aren't sure. Ask the owner.
- Never paste passwords or keys into the chat.
- When you or the owner decide a new rule, ask Claude to add it to the right `CLAUDE.md`, so it is remembered for everyone.

**The owner's rules, in short** (complete in `mirasha/CLAUDE.md`):

- Customers never see the word "Shopify" or a Shopify page, except the payment page.
- No em dashes anywhere.
- No invented delivery times, licence numbers, claims or reviews.
- The site's own coloured messages, never the browser's grey boxes.
- One style of icon, one style of animation, the existing colours.
- No sideways scrolling on any screen.
- Texts stay editable by admins.

---

## 11. When something goes wrong

| What you see | Reason and fix |
|---|---|
| "We can't reach the server right now" | The API isn't running. Look at the `api` lines in the terminal, or restart `npm run dev` |
| `EADDRINUSE` | Port 3000 or 4000 is in use, usually by an earlier `npm run dev`. Close that terminal |
| Admin panel shows "not found" | Sign in first. `ADMIN_PATH` must be the same in `backend/.env` and `mirasha/.env.local`. Restart after changing it |
| Local admin password doesn't work | The password in `.env` counts only when the account is first created. Stop the server, delete `backend/.data` (this erases your local data) and start again |
| A change to `backend/src/data` doesn't show | The local data already exists. Delete `backend/.data` and restart |
| A page shows old content | Pages are kept for some minutes. Changes made in the admin panel appear at once |
| Products are there but nothing can be saved | The website is showing its built-in copy because the API is down |
| Hydration error in the console | Often a browser extension. Try a private window. If it stays, something renders differently on the server: dates without a time zone, random values, `window` |
| `package.json` suddenly contains `"mirasha-store": "file:.."` | Caused by `npm --prefix mirasha install`. Remove the line and don't commit it: it can break the live build. To install, use `npm run install:all`, or go into the folder first |
| Strange errors after pulling | `npm run install:all`, then delete `mirasha/.next` and start again |
| Something saved in the admin panel is gone after reloading | The field is missing in `SAVED` in `backend/src/validate.js` |
| An embedded video, map or script stays blank, the console says "Content Security Policy" | Add its address to `CSP` in `mirasha/next.config.ts` |
| "Too many requests" while testing | Wait a minute (sign-in: 15 minutes), or restart the local API |
| Tests fail straight away | Ports 4197 to 4199 and 4293 to 4299 must be free. Run only one `npm test` at a time |
| The live site is slow at first | The API may have been asleep on its hosting plan. It wakes up with the first visit |

---

## 12. What is unfinished

Known on 28 December 2026. Ask the owner what has been done since.

**Owner's decisions or accounts, not code:**

- The dispatch time is empty. Delivery (3-4 working days) and the time to report damage (24-48 hours) came from the client on 1 January 2027.
- The COD handling charge above ₹500 has no amount yet, and has to be set up in Shopify so that it is really charged and shown.
- Business name, address, GSTIN, FSSAI licence number and grievance officer still have to be entered by the client.
- Prices, doses, ingredient amounts and health claims need the client's confirmation and a check against FSSAI and AYUSH rules.
- Order ID prefix `#MW00` in Shopify.
- "Protected customer data access" for the Shopify app.
- Keys for Mira (Claude API) and SMS codes (MSG91). Both features are built and switch on when the keys are set on Render.
- The WhatsApp bot, Google Search Console, Bing and Merchant Center: built, the accounts are missing (section 6).
- One small real payment as a final test, after Shopify's test mode is off.

**Built, but never tried with the real service:** Mira's answers with a real key, SMS codes, the WhatsApp bot, a real payment.

**Not built:** emails from the website itself. Order emails come from Shopify. Newsletter addresses are collected in the admin panel, but nothing is sent.

**Technical notes:**

- There are no automatic browser tests. Look at the pages.
- Searches load all products and filter in code. Fine for hundreds of products, not for many thousands.

---

## 13. All settings (environment variables)

You need none of the live values. This list is for understanding the code. `.env.example` in each repository has the same names with comments.

**API** (`backend/.env`, live: Render)

| Name | Meaning |
|---|---|
| `PORT` | 4000 on your computer |
| `MONGODB_URI` | Database. **Empty on your computer** |
| `CLIENT_ORIGIN` | Website addresses that may call the API, separated by commas |
| `JWT_SECRET` | Signs the sessions, 32 characters or more. Changing it signs everybody out |
| `ADMIN_ACCOUNTS` | `email:first password`, separated by commas. Created at start if missing |
| `ADMIN_EMAILS` | More emails with admin rights. The account must exist already: nobody can register with an admin's email |
| `ADMIN_PATH` | Secret part of the admin address. The same on the website |
| `PUBLIC_SITE_URL` | The website's address, for clearing its kept pages |
| `PUBLIC_API_URL` | This API's address, for Shopify's notifications. Known by itself on Render |
| `ANTHROPIC_API_KEY`, `CHAT_MODEL`, `CHAT_DAILY_LIMIT` | Mira. The limit is the number of AI answers per day for the whole site (1500), after that she gives simple answers |
| `SHOPIFY_STORE_DOMAIN`, `SHOPIFY_API_VERSION` | Which shop |
| `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` or `SHOPIFY_STOREFRONT_TOKEN` | Payment page |
| `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET` | The sync |
| `SHOPIFY_LOCATION_ID` | Only if stock is kept at a certain location |
| `SHOPIFY_WEBHOOK_SECRET` | Proves that a message comes from Shopify |
| `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `OTP_DAILY_LIMIT` | SMS codes |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | The WhatsApp bot |
| `OTP_TEST` | `true` prints codes in the log. Never works on the live server |

**Website** (`mirasha/.env.local`, live: Vercel)

| Name | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL`, `BACKEND_URL` | The API's address |
| `ADMIN_PATH` | Same as in the API |
| `NEXT_PUBLIC_SITE_URL` | The website's own address |

Names that start with `NEXT_PUBLIC_` can be read by every visitor. Never put a secret in one.

---

## 14. Handing it back

- [ ] All branches are merged or listed for the owner, and nothing is left only on your computer (`git status` in both folders)
- [ ] The checks in section 8 pass on `main`
- [ ] Section 12 is up to date
- [ ] New rules are in the `CLAUDE.md` files
- [ ] A short list for the owner: what changed, what is half done, what they must do in Shopify, Render or Vercel
- [ ] The owner removes access that is no longer needed (GitHub, admin account, Shopify)
