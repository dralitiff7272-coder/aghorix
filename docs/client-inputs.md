# AG HORIX: what the site needs from the client

The site is built so that each item below is a single edit in one file. Nothing here is
invented on the site; until the client confirms, the related feature stays hidden or uses a
safe fallback.

## 1. Prices in rupees (most important)

- **File:** `src/components/aghorix/watches.ts`
- **Status:** temporary prices of Rs 3,000 to Rs 4,000 are live and `CURRENCY` is `"PKR"`.
- **What:** replace each watch's `price` with the confirmed rupee price.
- **Result:** prices everywhere (cards, cart, WhatsApp order, product pages, Google product
  data) show as `Rs 1,29,000`.
- **Optional:** if there are discounts, add a `compareAt` price per watch and we will show
  the old price struck through.

## 2. Product photos

- **Why:** the current photos show other brands on the dials (MINBER, REIKO, ROLEX).
- **Needed:** AG HORIX photos of each watch on a plain background: front, side, back and one
  on the wrist.
- **Nice to have:** 24 to 36 frames turning the watch on a turntable, for a drag-to-spin view.
- **Where they go:** drop them in `assets-src/photos/`; the cut-outs in `public/cutouts/` are
  made from them.

## 3. Courier and tracking

- **File:** `src/components/aghorix/shop-content.ts`, `COURIER`
- **Needed:** the courier name (e.g. TCS, Leopards, M&P) and its public tracking page link.
- **Until then:** "Track my order" in the footer opens a WhatsApp message asking for tracking.

## 4. Customer proof

- **File:** `src/components/aghorix/shop-content.ts`, `REVIEWS`
- **Needed:** real reviews from real customers, with their permission: first name, city,
  which watch, and their words. Wrist photos from customers are even better.
- **Result:** a "Worn across Pakistan" section appears automatically above the closing
  section once there is at least one review. It never shows placeholder or invented reviews.

## 5. Terms to confirm

Everything in `src/components/aghorix/shop-content.ts` is a placeholder until confirmed:

- **Delivery:** free delivery all over Pakistan, 2 to 4 working days, dispatch within 24 hours.
- **Exchange:** 7-day exchange; replacement within 48 hours for damaged items.
- **Warranty:** set `WARRANTY_PERIOD`, e.g. `"1-year"`.
- **Gift wrap:** `GIFT_WRAP_NOTE` currently says it is free.
- **Payments:** Cash on Delivery only (`PAYMENT_METHOD`). No advance payments are taken.
- **Open parcel:** if customers may open the parcel before paying (a strong Cash on Delivery
  trust signal), tell us and we will add it to the offer strip and FAQ.

Story copy in `src/components/aghorix/Story.tsx` also states that watches are checked in
Lahore and that bracelets are sized before dispatch. Confirm both.

## 6. Website address

Once the domain is known, add it so Google product data and sharing previews use full links,
and submit a sitemap of the home page plus the eight `/watch/...` pages.
