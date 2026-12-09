-- Phases 1–3: full watch editing with photos, coupons, courier booking and tracking,
-- cash collection, claims, reviews, back-in-stock alerts, staff sign-in and site settings.

-- Watches: every catalogue field can now be changed in the admin panel. NULL keeps the value
-- from src/components/aghorix/watches.ts. Watches added in the panel have custom = 1.
ALTER TABLE products ADD COLUMN name TEXT;
ALTER TABLE products ADD COLUMN family TEXT;
ALTER TABLE products ADD COLUMN gender TEXT;
ALTER TABLE products ADD COLUMN tagline TEXT;
ALTER TABLE products ADD COLUMN description TEXT;
ALTER TABLE products ADD COLUMN specs TEXT;            -- JSON [{label, value}]
ALTER TABLE products ADD COLUMN images TEXT;           -- JSON ["/media/…"], first is the main photo
ALTER TABLE products ADD COLUMN sort INTEGER;          -- display order; NULL = catalogue order
ALTER TABLE products ADD COLUMN custom INTEGER NOT NULL DEFAULT 0;

ALTER TABLE orders ADD COLUMN coupon TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN discount INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN cod_status TEXT NOT NULL DEFAULT 'pending';  -- pending | received
ALTER TABLE orders ADD COLUMN cod_received_at TEXT;
ALTER TABLE orders ADD COLUMN courier_status TEXT NOT NULL DEFAULT '';     -- last status from the courier
ALTER TABLE orders ADD COLUMN tracking_synced_at TEXT;
ALTER TABLE orders ADD COLUMN booked_via_api INTEGER NOT NULL DEFAULT 0;
CREATE INDEX orders_by_cod ON orders (status, cod_status);

-- Key/value settings edited in the panel: site text, delivery fee, courier options, timestamps.
CREATE TABLE settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,           -- JSON
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE coupons (
  code        TEXT PRIMARY KEY,        -- upper case, e.g. EID10
  kind        TEXT NOT NULL CHECK (kind IN ('percent', 'fixed')),
  value       INTEGER NOT NULL CHECK (value > 0),
  min_total   INTEGER NOT NULL DEFAULT 0,
  max_uses    INTEGER,                 -- NULL = unlimited
  used        INTEGER NOT NULL DEFAULT 0,
  expires_at  TEXT,                    -- UTC; NULL = never
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Exchanges, returns and warranty claims, each linked to its order.
CREATE TABLE claims (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code  TEXT NOT NULL REFERENCES orders (code),
  kind        TEXT NOT NULL CHECK (kind IN ('exchange', 'return', 'warranty')),
  status      TEXT NOT NULL DEFAULT 'requested'
                CHECK (status IN ('requested', 'approved', 'received', 'resolved', 'rejected')),
  product_id  TEXT NOT NULL DEFAULT '',
  reason      TEXT NOT NULL DEFAULT '',
  resolution  TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX claims_by_status ON claims (status, created_at DESC);

-- Reviews from customers with a delivered order; shown only after approval.
CREATE TABLE reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code  TEXT NOT NULL REFERENCES orders (code),
  product_id  TEXT NOT NULL,
  name        TEXT NOT NULL,
  city        TEXT NOT NULL DEFAULT '',
  rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  text        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (order_code, product_id)
);
CREATE INDEX reviews_by_status ON reviews (status, created_at DESC);

-- "Tell me when it's back" requests on sold-out watches.
CREATE TABLE stock_alerts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id   TEXT NOT NULL,
  phone        TEXT NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  notified_at  TEXT,
  UNIQUE (product_id, phone)
);

-- Who may sign in to the admin panel. Owners listed in the OWNER_EMAILS secret always can.
CREATE TABLE staff (
  email       TEXT PRIMARY KEY,        -- lower case
  role        TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'packer')),
  active      INTEGER NOT NULL DEFAULT 1,
  last_login  TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One-time sign-in codes (only a hash is kept) and signed-in sessions.
CREATE TABLE login_codes (
  email       TEXT PRIMARY KEY,
  code_hash   TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  attempts    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  email       TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
