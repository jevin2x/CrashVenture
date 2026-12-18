CREATE TABLE IF NOT EXISTS game_users (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT,
  username TEXT,
  player_class TEXT NOT NULL DEFAULT 'gunner',
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep accounts created by the earlier username-only version while adding Gmail login.
ALTER TABLE game_users ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE game_users ADD COLUMN IF NOT EXISTS username TEXT;
ALTER TABLE game_users ADD COLUMN IF NOT EXISTS player_class TEXT NOT NULL DEFAULT 'gunner';
ALTER TABLE game_users ALTER COLUMN username DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS game_users_email_unique_idx ON game_users(email) WHERE email IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS game_users_username_unique_idx ON game_users(username) WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS game_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES game_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Keep existing login tokens active until the player logs out or the session is revoked.
ALTER TABLE game_sessions ALTER COLUMN expires_at DROP NOT NULL;
UPDATE game_sessions SET expires_at=NULL WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS game_sessions_user_id_idx ON game_sessions(user_id);

CREATE TABLE IF NOT EXISTS game_saves (
  user_id BIGINT PRIMARY KEY REFERENCES game_users(id) ON DELETE CASCADE,
  progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS game_definitions (
  category TEXT NOT NULL,
  definition_key TEXT NOT NULL,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (category, definition_key)
);
