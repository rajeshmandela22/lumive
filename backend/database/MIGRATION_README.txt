SHOP EASE DATABASE UPDATE - READ BEFORE RUNNING

You already have ecommerce_db and seeded data. DO NOT drop the database and DO NOT rerun schema.sql over live data as a reset.

1) In MySQL Workbench run: USE ecommerce_db; DESCRIBE users; DESCRIBE products; DESCRIBE feedback; SHOW TABLES;
2) If users does NOT contain firebase_uid, run: ALTER TABLE users ADD COLUMN firebase_uid VARCHAR(128) NULL UNIQUE;
3) Make product IDs auto-generated for admin-created products: ALTER TABLE products MODIFY product_id INT UNSIGNED NOT NULL AUTO_INCREMENT; Existing product IDs are preserved.
4) Create the profile table if missing by running the CREATE TABLE customer_profiles statement from schema.sql.
5) If feedback does NOT contain rating and product_id, run: ALTER TABLE feedback ADD COLUMN rating TINYINT UNSIGNED NOT NULL DEFAULT 5, ADD COLUMN product_id INT UNSIGNED NULL;
6) Run the CREATE TABLE contact_messages statement from schema.sql.

Run only the statements for objects/columns that are missing. Do not run an ADD COLUMN statement if the column already exists. Take an RDS snapshot or export first.

For a brand-new empty database only, you may run schema.sql and then seed.sql.
