-- Esquema aditivo; conserva optimization_requests y los datos históricos.
BEGIN;
CREATE TABLE IF NOT EXISTS mango_services (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(char_length(name) BETWEEN 2 AND 100),
 description text NOT NULL CHECK(char_length(description)<=1000), price_ars integer NOT NULL CHECK(price_ars BETWEEN 0 AND 100000000),
 active boolean NOT NULL DEFAULT false, updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mango_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE CHECK(email=lower(email)),
 role text NOT NULL CHECK(role IN ('admin','customer')), password_hash text, verified_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mango_account_tokens (
 token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES mango_accounts(id),
 expires_at timestamptz NOT NULL, used_at timestamptz
);
CREATE TABLE IF NOT EXISTS mango_sessions (
 token_hash text PRIMARY KEY, account_id uuid NOT NULL REFERENCES mango_accounts(id), expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS mango_sessions_account_idx ON mango_sessions(account_id);
CREATE TABLE IF NOT EXISTS mango_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(char_length(name) BETWEEN 2 AND 80),
 email text NOT NULL CHECK(email=lower(email)), contact text NOT NULL DEFAULT '', components jsonb NOT NULL DEFAULT '{}',
 games jsonb NOT NULL, other_game text NOT NULL DEFAULT '', goal text NOT NULL, notes text NOT NULL DEFAULT '',
 selected_services jsonb NOT NULL, estimated_ars integer NOT NULL CHECK(estimated_ars>=0),
 state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','quoted','confirmed','rejected')),
 consent_at timestamptz NOT NULL DEFAULT now(), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mango_requests_email_idx ON mango_requests(email,created_at DESC);
CREATE TABLE IF NOT EXISTS mango_request_tokens (
 token_hash text PRIMARY KEY, request_id uuid NOT NULL REFERENCES mango_requests(id),
 expires_at timestamptz NOT NULL, revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS mango_request_tokens_request_idx ON mango_request_tokens(request_id);
CREATE TABLE IF NOT EXISTS mango_quotes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), request_id uuid NOT NULL REFERENCES mango_requests(id),
 items jsonb NOT NULL, total_ars integer NOT NULL CHECK(total_ars BETWEEN 1 AND 100000000), notes text NOT NULL DEFAULT '',
 author_id uuid NOT NULL REFERENCES mango_accounts(id), created_at timestamptz NOT NULL DEFAULT now(),
 confirmed_at timestamptz, superseded_at timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS mango_current_quote_idx ON mango_quotes(request_id) WHERE superseded_at IS NULL;
CREATE TABLE IF NOT EXISTS mango_payments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), quote_id uuid NOT NULL UNIQUE REFERENCES mango_quotes(id),
 amount_ars integer NOT NULL CHECK(amount_ars>0), currency text NOT NULL DEFAULT 'ARS' CHECK(currency='ARS'),
 state text NOT NULL DEFAULT 'not_created' CHECK(state IN ('not_created','pending','approved','rejected','cancelled','refunded','review')),
 provider_order_id text UNIQUE, checkout_url text, provider_updated_at timestamptz, refund_key uuid NOT NULL DEFAULT gen_random_uuid(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mango_optimizations (
 request_id uuid PRIMARY KEY REFERENCES mango_requests(id),
 state text NOT NULL DEFAULT 'awaiting_payment' CHECK(state IN ('awaiting_payment','ready','scheduled','in_progress','completed','cancelled')),
 coordination text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mango_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, admin_id uuid NOT NULL REFERENCES mango_accounts(id),
 action text NOT NULL, target_id uuid, detail jsonb NOT NULL DEFAULT '{}', created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mango_rate_limits (
 bucket text NOT NULL, window_start bigint NOT NULL, hits integer NOT NULL DEFAULT 1, PRIMARY KEY(bucket,window_start)
);
COMMIT;
