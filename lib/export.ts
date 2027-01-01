export const EXPORT_TABLES = {
  leagues: { label: 'Ligy', description: 'Súťaže (zväz, úroveň, skupina)', orderBy: 'id' },
  clubs: { label: 'Kluby', description: 'Kluby vo všetkých ligách', orderBy: 'id' },
  players: {
    label: 'Hráči',
    description: 'Reálni futbalisti: meno, post, klub, sezónne štatistiky',
    orderBy: 'id',
  },
  fixtures: { label: 'Zápasy', description: 'Rozpis, výsledky a štadióny', orderBy: 'id' },
  match_events: {
    label: 'Udalosti zápasov',
    description: 'Góly, karty a striedania',
    orderBy: 'fixture_id, seq',
  },
  gameweeks: { label: 'Kolá', description: 'Kolá a uzávierky', orderBy: 'league_id, id' },
  player_stats: {
    label: 'Štatistiky hráčov po kolách',
    description: 'Minúty, góly, asistencie, karty a body za každé kolo',
    orderBy: 'player_id, gameweek_id',
  },
} as const

export type ExportTable = keyof typeof EXPORT_TABLES

export const SCHEMA_SQL = `CREATE TABLE leagues (
  id serial PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  tier integer NOT NULL,
  group_name text NOT NULL,
  federation text NOT NULL DEFAULT 'SsFZ',
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE clubs (
  id serial PRIMARY KEY,
  league_id integer NOT NULL REFERENCES leagues(id),
  org_id text NOT NULL,
  org_slug text NOT NULL,
  name text NOT NULL,
  short_name text NOT NULL,
  color text NOT NULL,
  UNIQUE (league_id, org_id)
);

CREATE TABLE players (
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

CREATE TABLE fixtures (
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

CREATE TABLE match_events (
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

CREATE TABLE gameweeks (
  league_id integer NOT NULL REFERENCES leagues(id),
  id integer NOT NULL,
  deadline timestamptz NOT NULL,
  finished boolean NOT NULL DEFAULT false,
  PRIMARY KEY (league_id, id)
);

CREATE TABLE player_stats (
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

-- Poradie importu CSV: leagues, clubs, players, fixtures, match_events, gameweeks, player_stats
`
