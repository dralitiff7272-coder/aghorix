-- AG HORIX store database (Cloudflare D1, SQLite).
-- Apply with: npx wrangler d1 migrations apply aghorix --remote
-- Never edit a migration that has been applied; add a new numbered file instead.

-- Shop changes layered over the catalogue in src/components/aghorix/watches.ts.
-- A watch with no row here uses its catalogue price and badge, has untracked stock and is shown.
CREATE TABLE products (
  id          TEXT PRIMARY KEY,          -- the watch id, e.g. "nova-classic"
  price       INTEGER,                   -- PKR; NULL = catalogue price
  stock       INTEGER,                   -- units on hand; NULL = not tracked (always in stock)
  hidden      INTEGER NOT NULL DEFAULT 0 CHECK (hidden IN (0, 1)),
  badge       TEXT,                      -- NULL = catalogue badge, '' = no badge
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per phone number (03XXXXXXXXX). Guest checkout: no passwords, no accounts.
CREATE TABLE customers (
  phone         TEXT PRIMARY KEY,
  name          TEXT NOT NULL DEFAULT '',
  city          TEXT NOT NULL DEFAULT '',
  blocked       INTEGER NOT NULL DEFAULT 0 CHECK (blocked IN (0, 1)),
  block_reason  TEXT NOT NULL DEFAULT '',
  notes         TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE orders (
  code             TEXT PRIMARY KEY,     -- shown to the customer, e.g. "AG-7K3Q9P"
  status           TEXT NOT NULL DEFAULT 'new' CHECK (status IN
                     ('new', 'confirmed', 'packed', 'shipped', 'delivered',
                      'cancelled', 'refused', 'returned')),
  name             TEXT NOT NULL,
  phone            TEXT NOT NULL,        -- normalised 03XXXXXXXXX
  city             TEXT NOT NULL,
  address          TEXT NOT NULL,
  gift             INTEGER NOT NULL DEFAULT 0,
  gift_note        TEXT NOT NULL DEFAULT '',
  recipient_name   TEXT NOT NULL DEFAULT '',
  recipient_phone  TEXT NOT NULL DEFAULT '',
  hide_prices      INTEGER NOT NULL DEFAULT 0,
  notes            TEXT NOT NULL DEFAULT '',
  subtotal         INTEGER NOT NULL,     -- PKR, worked out on the server from shop prices
  delivery         INTEGER NOT NULL DEFAULT 0,
  total            INTEGER NOT NULL,
  payment          TEXT NOT NULL DEFAULT 'cod',
  flags            TEXT NOT NULL DEFAULT '',   -- comma list: blocked, repeat-refuser, duplicate
  courier          TEXT NOT NULL DEFAULT '',
  tracking         TEXT NOT NULL DEFAULT '',
  stock_taken      INTEGER NOT NULL DEFAULT 0, -- 1 while tracked stock is held by this order
  ip               TEXT NOT NULL DEFAULT '',
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at       TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX orders_by_created ON orders (created_at DESC);
CREATE INDEX orders_by_status ON orders (status, created_at DESC);
CREATE INDEX orders_by_phone ON orders (phone, created_at DESC);
CREATE INDEX orders_by_ip ON orders (ip, created_at DESC);

CREATE TABLE order_items (
  order_code  TEXT NOT NULL REFERENCES orders (code),
  product_id  TEXT NOT NULL,
  name        TEXT NOT NULL,             -- as it was when ordered
  unit_price  INTEGER NOT NULL,
  qty         INTEGER NOT NULL CHECK (qty BETWEEN 1 AND 9)
);
CREATE INDEX order_items_by_order ON order_items (order_code);

-- Timeline of each order: placed, status changes, notes, courier details.
CREATE TABLE order_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code  TEXT NOT NULL REFERENCES orders (code),
  at          TEXT NOT NULL DEFAULT (datetime('now')),
  actor       TEXT NOT NULL,             -- "customer" or the admin's email
  kind        TEXT NOT NULL,             -- placed | status | note | courier
  detail      TEXT NOT NULL DEFAULT ''
);
CREATE INDEX order_events_by_order ON order_events (order_code, id);

-- Every admin change outside the order timeline: prices, stock, blocks.
CREATE TABLE audit_log (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  at      TEXT NOT NULL DEFAULT (datetime('now')),
  actor   TEXT NOT NULL,
  action  TEXT NOT NULL,
  target  TEXT NOT NULL,
  detail  TEXT NOT NULL DEFAULT ''
);
