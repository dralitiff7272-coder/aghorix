# AG HORIX backend

The shop runs as one Cloudflare Worker: the website, its API and the admin panel.

- **D1** holds orders, customers, stock, coupons, reviews and settings.
- **R2** holds watch photos and the daily backups.
- **Gmail** sends order alerts and admin sign-in codes.

All of it fits Cloudflare's free plan. Payment is Cash on Delivery only.

## What the shop does

- **Saves every order before WhatsApp opens.**
  - The customer gets an order number such as `AG-7K3Q9P`, which also appears in the WhatsApp message.
  - If the database can't be reached, the order still goes out on WhatsApp, just without a number.
- **Works out prices on the server.** Totals come from the catalogue and the admin's prices, coupons and delivery charge, never from the browser.
- **Checks Cash on Delivery orders.**
  - An order is flagged when its number is blocked, has refused a parcel before, or already has an open order.
  - Each number may place 3 orders an hour, and each connection 6.
  - Turnstile bot protection is optional.
- **Tracks stock.**
  - Stock comes off when an order is placed and goes back when it is cancelled, refused or returned.
  - A watch at 0 shows "Sold out", and customers can ask to be told when it's back.
- **Has a "Track my order" page (`/track`).** The customer enters their order number and phone to see:
  - where the order is, plus the courier and tracking link;
  - once it's delivered, a form to leave a review;
  - a form to ask for an exchange or return (within 7 days) or a warranty repair.
- **Sends an email alert** for every new order and every exchange, return or warranty request.

## Admin panel: `/admin`

To sign in, enter your email and you'll get a 6-digit code by email (it works for 10 minutes). A sign-in lasts 14 days on that device.

- Emails listed in the `OWNER_EMAILS` secret can always sign in, as owner.
- Everyone else is added on the **Team** page.

| Role    | Can use                                                                  |
| ------- | ------------------------------------------------------------------------ |
| Owner   | Everything                                                               |
| Manager | Everything except Site text, Settings, backups and Team                  |
| Packer  | Today and Orders only; can mark orders Packed or Shipped and print slips |

| Section       | What you can do                                                                                                                                                                                                                                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Today**     | Everything waiting on you: orders to confirm, pack and ship, cash the couriers owe, open requests, reviews to read, and low stock. Below that, today's orders and the last 30 days.                                                                                                                                                              |
| **Orders**    | Filter by status or flag, search, and tick orders to print packing slips. **Update tracking** asks PostEx where every shipped parcel is; this also runs on its own every 3 hours while the panel is in use.                                                                                                                                      |
| **An order**  | Call or WhatsApp the customer and move the order New → Confirmed → Packed → Shipped → Delivered (or Cancelled, Refused, Returned). **Book PostEx** in one press, get the **PostEx label** PDF, or type another courier's tracking number. Send the tracking number on WhatsApp, print a slip, add notes, block the number, and see who did what. |
| **Cash**      | Delivered orders whose cash the courier hasn't paid you yet, with totals by courier. Tick the orders a payment covers and mark them received.                                                                                                                                                                                                    |
| **Watches**   | Set the order on the site; add watches; change name, family, price, stock, badge, tagline, description and specs; upload, order and remove photos (stored in R2); hide a watch. See who is waiting for a sold-out watch and message them "It's back" on WhatsApp.                                                                                |
| **Customers** | Orders, deliveries, refusals and spend for each customer. Block or unblock numbers.                                                                                                                                                                                                                                                              |
| **Requests**  | Exchanges, returns and warranty repairs: approve or decline, mark the watch received back, resolve, and keep a note of what was decided.                                                                                                                                                                                                         |
| **Reviews**   | Approve or hide reviews. Only customers with a delivered order can leave one; approved ones show on the site as "First L., City".                                                                                                                                                                                                                |
| **Coupons**   | Percentage or fixed discounts, with a minimum order, number of uses and last day. Shows uses and the total discount given.                                                                                                                                                                                                                       |
| **Reports**   | 7 days to 1 year: orders by day or week, best sellers, cities, courier refusal rates. Download every order as a CSV that opens in Excel.                                                                                                                                                                                                         |
| **Activity**  | Every change made in the panel, with who and when.                                                                                                                                                                                                                                                                                               |
| **Site text** | Announcement bar, hero watches, contacts, delivery charge and free-delivery threshold, delivery time, courier name and tracking link, warranty period, gift note, FAQ and all five policies.                                                                                                                                                     |
| **Settings**  | PostEx pickup address code. **Back up now**, and download everything as JSON.                                                                                                                                                                                                                                                                    |
| **Team**      | Add people by email as Owner, Manager or Packer, change roles, or remove them. Removing someone signs them out at once.                                                                                                                                                                                                                          |

Every change shows on the shop within about a minute.

## Files

| Path                                            | What it is                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| `migrations/`                                   | Database tables (SQL). Never edit one that has been applied: add the next number. |
| `wrangler.jsonc`                                | Worker name and the D1 (`DB`) and R2 (`MEDIA`) bindings.                          |
| `src/server/store.server.ts`                    | Orders, stock, customers, coupons at checkout, tracking page.                     |
| `src/server/catalogue.server.ts`                | Watch editing, photo uploads, back-in-stock requests.                             |
| `src/server/courier.server.ts`                  | PostEx booking, labels and tracking updates.                                      |
| `src/server/extras.server.ts`                   | Coupons, requests, reviews, cash, reports, team, site text, backups.              |
| `src/server/admin-auth.server.ts`               | Emailed sign-in codes, sessions, roles (and optional Cloudflare Access).          |
| `src/server/mail.server.ts`                     | Sends Gmail over SMTP.                                                            |
| `src/server/dev-d1.server.ts`                   | Local stand-ins for D1 and R2 under `npm run dev`.                                |
| `src/lib/*.functions.ts`                        | The API the pages call.                                                           |
| `src/routes/admin.tsx`, `src/components/admin/` | The admin panel.                                                                  |
| `src/routes/admin_.print.tsx`                   | Packing slips (`/admin/print?codes=…`).                                           |
| `src/routes/track.tsx`                          | The customer's "Track my order" page.                                             |

## Local development

Run `npm run dev`. The database is created at `.wrangler/dev/aghorix.sqlite`, and the migrations run on their own. Uploaded photos go to `.wrangler/dev/media`.

Locally you are signed in to `/admin` as owner. After **Sign out** you see the real sign-in page, and the code is printed in the terminal.

To try email, PostEx or Turnstile on your machine, copy `.dev.vars.example` to `.dev.vars` and fill it in.

## Going live (one-time setup)

You need a free Cloudflare account. Run these commands from the project folder.

**Keep keys private.** Never paste API tokens or passwords into a chat, an issue or a file in this repository. `npx wrangler login` signs in through your browser, and every secret below is typed into your own terminal.

1. **Sign in:** `npx wrangler login`.
2. **Create the database:** `npx wrangler d1 create aghorix`. Put the `database_id` it prints into `wrangler.jsonc`.
3. **Create the photo storage:** `npx wrangler r2 bucket create aghorix-media`. Put the bucket name into `wrangler.jsonc` under `r2_buckets`.
   - The bucket stays private. Photos are served by the shop itself at `/media/…`.
4. **Create the tables:** `npx wrangler d1 migrations apply aghorix --remote`.
5. **Owners:** `npx wrangler secret put OWNER_EMAILS` and enter your email, or several separated by commas.
6. **Gmail, for sign-in codes and order alerts:**
   - Turn on 2-Step Verification for the Google account.
   - Create an app password at <https://myaccount.google.com/apppasswords>.
   - Run `npx wrangler secret put GMAIL_USER` and `npx wrangler secret put GMAIL_APP_PASSWORD`.
   - Optionally, `ORDER_ALERT_TO` sends the alerts to a different address.
   - Without Gmail, no one can get a sign-in code. In that case, use Cloudflare Access (step 10).
7. **PostEx (optional):** `npx wrangler secret put POSTEX_TOKEN` with your merchant API token.
   - Without it, type tracking numbers by hand. Everything else still works.
8. **Deploy:** `npm run build`, then `npx wrangler deploy`. The site goes live at `aghorix.<your-subdomain>.workers.dev`. The shop's own domain, aghorixpk.com (and www), is set in `routes` in `wrangler.jsonc`. The domain is registered at Spaceship, and its nameservers point to Cloudflare.
9. **Bot check (optional):**
   - Create a Turnstile widget in the Cloudflare dashboard.
   - Put its site key in `.env.production` as `VITE_TURNSTILE_SITE_KEY=…`. This key is public.
   - Run `npx wrangler secret put TURNSTILE_SECRET`, then build and deploy again.
10. **Cloudflare Access (optional):** this puts a second lock in front of `/admin`.
    - Create a self-hosted Access application for the `/admin` path.
    - Set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` as secrets.
    - Anyone Access lets in, who is also an owner or on the team, is signed in without a code.

### Backups

- **Daily:** once a day, the first time someone opens the panel, every table is saved to R2 as `backups/YYYY-MM-DD.json`.
- **On demand:** **Settings → Back up now** saves a copy at once, and **Download everything** saves one to your computer.
- **From the command line:** `npx wrangler d1 export aghorix --remote --output backup.sql`.
- **Time Travel:** D1 also keeps point-in-time recovery, 7 days on the free plan.

## Free-plan limits that matter here

| Service    | Free allowance                                 | What that means for AG HORIX             |
| ---------- | ---------------------------------------------- | ---------------------------------------- |
| Workers    | 100,000 requests a day                         | Thousands of visitors a day              |
| D1         | 500 MB, 5M row reads and 100k row writes a day | About 250,000 orders of space            |
| R2         | 10 GB, 1M writes and 10M reads a month         | Thousands of photos and years of backups |
| Gmail SMTP | About 500 emails a day                         | One alert per order, plus sign-in codes  |

## Hosting note

A Vercel deployment has no D1 database. It still takes orders on WhatsApp, but it doesn't save them, and `/admin` stays closed. Vercel's free Hobby plan is also for non-commercial use only. For both reasons, the shop should move to Cloudflare Workers.
