-- Ejecutar una vez en el SQL Editor de Neon.
CREATE TABLE IF NOT EXISTS optimization_requests (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_code uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 80),
  email text NOT NULL CHECK (char_length(email) <= 254),
  game_id text NOT NULL CHECK (game_id IN ('fortnite','valorant','cs2','warzone','minecraft','rocket-league','gta-v','other')),
  other_game text CHECK (other_game IS NULL OR char_length(other_game) BETWEEN 2 AND 80),
  plan_id text NOT NULL,
  price_ars integer NOT NULL CHECK (price_ars > 0),
  device text NOT NULL CHECK (device IN ('desktop','laptop')),
  goal text NOT NULL CHECK (goal IN ('fps','stability','latency','complete')),
  specs text CHECK (specs IS NULL OR char_length(specs) <= 500),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','contacted','scheduled','completed','cancelled')),
  consent_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((game_id = 'other' AND other_game IS NOT NULL) OR (game_id <> 'other' AND other_game IS NULL))
);
CREATE INDEX IF NOT EXISTS optimization_requests_email_created_idx ON optimization_requests(email, created_at DESC);
CREATE INDEX IF NOT EXISTS optimization_requests_status_created_idx ON optimization_requests(status, created_at DESC);
