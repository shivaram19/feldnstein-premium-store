-- ADR-0033: owner-controlled merchandising order for the public catalog strip.
-- Lower rank leads; the first card is where carousel attention lands (54.1%
-- first-slide engagement), so order is a business decision, not insert order.
ALTER TABLE oil_product ADD COLUMN sort_rank INT NOT NULL DEFAULT 100;

UPDATE oil_product SET sort_rank = 10 WHERE code = 'OIL-GN';
UPDATE oil_product SET sort_rank = 20 WHERE code = 'OIL-SS';
UPDATE oil_product SET sort_rank = 30 WHERE code = 'OIL-CN';
