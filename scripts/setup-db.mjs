// Usage: node --env-file-if-exists=/vercel/share/.env.project scripts/setup-db.mjs
import pg from 'pg'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const DDL = `
CREATE TABLE IF NOT EXISTS "user" (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  image text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS session (
  id text PRIMARY KEY,
  "expiresAt" timestamp NOT NULL,
  token text NOT NULL UNIQUE,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS account (
  id text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  scope text,
  password text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS verification (
  id text PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leagues (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tier integer NOT NULL,
  group_name text NOT NULL,
  federation text NOT NULL DEFAULT 'SsFZ',
  sort_order integer NOT NULL DEFAULT 0
  );
  ALTER TABLE leagues ADD COLUMN IF NOT EXISTS federation text NOT NULL DEFAULT 'SsFZ';

CREATE TABLE IF NOT EXISTS clubs (
  id serial PRIMARY KEY,
  league_id integer NOT NULL REFERENCES leagues(id),
  org_id text NOT NULL,
  org_slug text NOT NULL,
  name text NOT NULL,
  short_name text NOT NULL,
  color text NOT NULL,
  UNIQUE (league_id, org_id)
);
ALTER TABLE clubs ADD COLUMN IF NOT EXISTS logo_url text;

CREATE TABLE IF NOT EXISTS players (
  id serial PRIMARY KEY,
  club_id integer NOT NULL REFERENCES clubs(id),
  name text NOT NULL,
  position text NOT NULL,
  price integer NOT NULL,
  sportnet_id text,
  slug text,
  appearances integer NOT NULL DEFAULT 0,
  minutes integer NOT NULL DEFAULT 0,
  goals integer NOT NULL DEFAULT 0,
  yellow_cards integer NOT NULL DEFAULT 0,
  second_yellow_cards integer NOT NULL DEFAULT 0,
  red_cards integer NOT NULL DEFAULT 0,
  UNIQUE (club_id, sportnet_id)
);
CREATE INDEX IF NOT EXISTS players_club_idx ON players(club_id);

CREATE TABLE IF NOT EXISTS fixtures (
  id serial PRIMARY KEY,
  league_id integer NOT NULL REFERENCES leagues(id),
  sportnet_id text NOT NULL UNIQUE,
  round integer NOT NULL,
  kickoff timestamptz NOT NULL,
  home_club_id integer NOT NULL REFERENCES clubs(id),
  away_club_id integer NOT NULL REFERENCES clubs(id),
  home_score integer,
  away_score integer,
  status text,
  venue text
);
CREATE INDEX IF NOT EXISTS fixtures_league_idx ON fixtures(league_id);

CREATE TABLE IF NOT EXISTS match_events (
  id serial PRIMARY KEY,
  fixture_id integer NOT NULL REFERENCES fixtures(id) ON DELETE CASCADE,
  seq integer NOT NULL,
  minute integer NOT NULL,
  event_type text NOT NULL,
  detail text,
  club_id integer,
  player_name text,
  player_id integer,
  related_name text,
  reason text
);
CREATE INDEX IF NOT EXISTS match_events_fixture_idx ON match_events(fixture_id);

CREATE TABLE IF NOT EXISTS gameweeks (
  league_id integer NOT NULL REFERENCES leagues(id),
  id integer NOT NULL,
  deadline timestamptz NOT NULL,
  finished boolean NOT NULL DEFAULT false,
  PRIMARY KEY (league_id, id)
);

CREATE TABLE IF NOT EXISTS player_stats (
  player_id integer NOT NULL REFERENCES players(id),
  gameweek_id integer NOT NULL,
  minutes integer NOT NULL DEFAULT 0,
  goals integer NOT NULL DEFAULT 0,
  assists integer NOT NULL DEFAULT 0,
  clean_sheet boolean NOT NULL DEFAULT false,
  yellow integer NOT NULL DEFAULT 0,
  red integer NOT NULL DEFAULT 0,
  points integer NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, gameweek_id)
);

CREATE TABLE IF NOT EXISTS fantasy_teams (
  id serial PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  league_id integer NOT NULL REFERENCES leagues(id),
  name text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("userId", league_id)
);

CREATE TABLE IF NOT EXISTS picks (
  team_id integer NOT NULL REFERENCES fantasy_teams(id) ON DELETE CASCADE,
  gameweek_id integer NOT NULL,
  player_id integer NOT NULL REFERENCES players(id),
  is_starter boolean NOT NULL DEFAULT true,
  is_captain boolean NOT NULL DEFAULT false,
  PRIMARY KEY (team_id, gameweek_id, player_id)
);

CREATE TABLE IF NOT EXISTS groups (
  id serial PRIMARY KEY,
  league_id integer NOT NULL REFERENCES leagues(id),
  owner_user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id integer NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  team_id integer NOT NULL REFERENCES fantasy_teams(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, team_id)
);

CREATE INDEX IF NOT EXISTS group_members_team_idx ON group_members (team_id);

CREATE TABLE IF NOT EXISTS app_rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL,
  window_start timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE leagues ADD COLUMN IF NOT EXISTS last_synced_at timestamptz;
ALTER TABLE fixtures ADD COLUMN IF NOT EXISTS details_synced_at timestamptz;

CREATE TABLE IF NOT EXISTS app_sync_state (
  id text PRIMARY KEY,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);

CREATE TABLE IF NOT EXISTS "rateLimit" (
  id text PRIMARY KEY,
  key text NOT NULL UNIQUE,
  count integer NOT NULL,
  "lastRequest" bigint NOT NULL
);
`

await pool.query(DDL)
const { rows } = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1")
console.log('Tables:', rows.map((r) => r.table_name).join(', '))
await pool.end()
