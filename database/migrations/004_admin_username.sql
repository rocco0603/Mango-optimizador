-- Aditiva: los identificadores administrativos son privados y unicos.
BEGIN;
ALTER TABLE mango_accounts ADD COLUMN IF NOT EXISTS username text;
CREATE UNIQUE INDEX IF NOT EXISTS mango_accounts_username_idx ON mango_accounts(username) WHERE username IS NOT NULL;
DO $$ BEGIN
 IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='mango_admin_username_check' AND conrelid='mango_accounts'::regclass) THEN
  ALTER TABLE mango_accounts ADD CONSTRAINT mango_admin_username_check CHECK (username IS NULL OR (role='admin' AND username ~ '^[a-z0-9_]{3,32}$'));
 END IF;
END $$;
COMMIT;
