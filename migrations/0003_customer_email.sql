-- Customer email on each order, for the order emails: placed, dispatched, out for delivery,
-- delivered. `mailed` lists the ones already sent (comma list), so none goes out twice.
ALTER TABLE orders ADD COLUMN email TEXT NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN mailed TEXT NOT NULL DEFAULT '';
