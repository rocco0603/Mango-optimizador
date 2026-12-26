-- Aditiva: las sesiones administrativas anteriores no cumplen MFA y dejan de autorizar.
BEGIN;
ALTER TABLE mango_sessions ADD COLUMN IF NOT EXISTS mfa_verified_at timestamptz;
CREATE TABLE IF NOT EXISTS mango_admin_mfa (
 account_id uuid PRIMARY KEY REFERENCES mango_accounts(id),
 secret_cipher text NOT NULL,
 last_step bigint NOT NULL CHECK(last_step>=0),
 enrolled_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mango_admin_mfa_challenges (
 token_hash text PRIMARY KEY,
 account_id uuid NOT NULL UNIQUE REFERENCES mango_accounts(id),
 verified_at_snapshot timestamptz NOT NULL,
 setup_cipher text,
 expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS mango_admin_mfa_challenges_exp_idx ON mango_admin_mfa_challenges(expires_at);
CREATE TABLE IF NOT EXISTS mango_admin_mfa_recovery (
 account_id uuid NOT NULL REFERENCES mango_admin_mfa(account_id),
 code_hash text NOT NULL,
 PRIMARY KEY(account_id,code_hash)
);
COMMIT;
