import {
  boolean,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const leagues = pgTable('leagues', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  tier: integer('tier').notNull(),
  groupName: text('group_name').notNull(),
  federation: text('federation').notNull().default('SsFZ'),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const clubs = pgTable('clubs', {
  id: serial('id').primaryKey(),
  leagueId: integer('league_id').notNull(),
  orgId: text('org_id').notNull(),
  orgSlug: text('org_slug').notNull(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  color: text('color').notNull(),
  logoUrl: text('logo_url'),
})

export const players = pgTable('players', {
  id: serial('id').primaryKey(),
  clubId: integer('club_id').notNull(),
  name: text('name').notNull(),
  position: text('position').$type<'GK' | 'DEF' | 'MID' | 'FWD'>().notNull(),
  price: integer('price').notNull(),
  sportnetId: text('sportnet_id'),
  slug: text('slug'),
  appearances: integer('appearances').notNull().default(0),
  minutes: integer('minutes').notNull().default(0),
  goals: integer('goals').notNull().default(0),
  yellowCards: integer('yellow_cards').notNull().default(0),
  secondYellowCards: integer('second_yellow_cards').notNull().default(0),
  redCards: integer('red_cards').notNull().default(0),
})

export const fixtures = pgTable('fixtures', {
  id: serial('id').primaryKey(),
  leagueId: integer('league_id').notNull(),
  sportnetId: text('sportnet_id').notNull().unique(),
  round: integer('round').notNull(),
  kickoff: timestamp('kickoff', { withTimezone: true }).notNull(),
  homeClubId: integer('home_club_id').notNull(),
  awayClubId: integer('away_club_id').notNull(),
  homeScore: integer('home_score'),
  awayScore: integer('away_score'),
  status: text('status'),
  venue: text('venue'),
})

export const matchEvents = pgTable('match_events', {
  id: serial('id').primaryKey(),
  fixtureId: integer('fixture_id').notNull(),
  seq: integer('seq').notNull(),
  minute: integer('minute').notNull(),
  eventType: text('event_type').notNull(),
  detail: text('detail'),
  clubId: integer('club_id'),
  playerName: text('player_name'),
  playerId: integer('player_id'),
  relatedName: text('related_name'),
  reason: text('reason'),
})

export const gameweeks = pgTable(
  'gameweeks',
  {
    leagueId: integer('league_id').notNull(),
    id: integer('id').notNull(),
    deadline: timestamp('deadline', { withTimezone: true }).notNull(),
    finished: boolean('finished').notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.leagueId, t.id] })],
)

export const playerStats = pgTable(
  'player_stats',
  {
    playerId: integer('player_id').notNull(),
    gameweekId: integer('gameweek_id').notNull(),
    minutes: integer('minutes').notNull().default(0),
    goals: integer('goals').notNull().default(0),
    assists: integer('assists').notNull().default(0),
    cleanSheet: boolean('clean_sheet').notNull().default(false),
    yellow: integer('yellow').notNull().default(0),
    red: integer('red').notNull().default(0),
    points: integer('points').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.gameweekId] })],
)

export const fantasyTeams = pgTable('fantasy_teams', {
  id: serial('id').primaryKey(),
  userId: text('userId').notNull(),
  leagueId: integer('league_id').notNull(),
  name: text('name').notNull(),
  isAdmin: boolean('is_admin').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const groups = pgTable('groups', {
  id: serial('id').primaryKey(),
  leagueId: integer('league_id').notNull(),
  ownerUserId: text('owner_user_id').notNull(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const groupMembers = pgTable(
  'group_members',
  {
    groupId: integer('group_id').notNull(),
    teamId: integer('team_id').notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.groupId, t.teamId] })],
)

export const picks = pgTable(
  'picks',
  {
    teamId: integer('team_id').notNull(),
    gameweekId: integer('gameweek_id').notNull(),
    playerId: integer('player_id').notNull(),
    isStarter: boolean('is_starter').notNull().default(true),
    isCaptain: boolean('is_captain').notNull().default(false),
  },
  (t) => [primaryKey({ columns: [t.teamId, t.gameweekId, t.playerId] })],
)
