// The tables of the bot. They live in the SQLite store of the bot's own Durable Object (Desk), which runs
// this text each time it wakes up: it makes what is not there yet and leaves the rest alone.
export const SCHEMA = `
-- Reda bot: the store. Safe to run again.
-- One row per person (a private chat with the bot). No name, no phone number, no username is kept.
CREATE TABLE IF NOT EXISTS reda_people (
  chat INTEGER PRIMARY KEY,
  lang TEXT NOT NULL DEFAULT 'id',
  call TEXT NOT NULL DEFAULT '',        -- how to address them: pak, bu, kak or nothing
  tz INTEGER NOT NULL DEFAULT 420,      -- minutes ahead of UTC (WIB 420, WITA 480, WIT 540)
  since TEXT NOT NULL DEFAULT '',       -- how long the hives have lasted: days, weeks, chronic, years
  drug TEXT NOT NULL DEFAULT '',
  step TEXT NOT NULL DEFAULT '',        -- what the bot is waiting for (JSON), or nothing
  check_at INTEGER NOT NULL DEFAULT -1, -- the local minute of the daily question, -1 for none
  asleep INTEGER NOT NULL DEFAULT 0,    -- 1: the daily question stopped itself after a week of silence
  paused INTEGER NOT NULL DEFAULT 0,    -- 1: no reminders at all
  missed INTEGER NOT NULL DEFAULT 0,    -- daily questions in a row that got no answer
  sort TEXT NOT NULL DEFAULT '',        -- the sorter's answers (JSON)
  ai_day TEXT NOT NULL DEFAULT '',
  ai_n INTEGER NOT NULL DEFAULT 0,
  ready INTEGER NOT NULL DEFAULT 0,     -- 1: the first questions are done
  created INTEGER NOT NULL DEFAULT 0,
  seen INTEGER NOT NULL DEFAULT 0
);

-- One row per person and day (their local day).
CREATE TABLE IF NOT EXISTS reda_days (
  chat INTEGER NOT NULL,
  day TEXT NOT NULL,
  wheals INTEGER,
  itch INTEGER,
  angio INTEGER NOT NULL DEFAULT 0,
  factors TEXT NOT NULL DEFAULT '',
  foods TEXT NOT NULL DEFAULT '',
  doses INTEGER,
  PRIMARY KEY (chat, day)
);

-- What rings: kind is "check" (the daily question), "med" (a tablet) or "snooze" (a tablet, once).
-- utc_min is the minute of the day in UTC; said is the person's local day it was last said on.
CREATE TABLE IF NOT EXISTS reda_alarms (
  chat INTEGER NOT NULL,
  kind TEXT NOT NULL,
  utc_min INTEGER NOT NULL,
  said TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (chat, kind, utc_min)
);
CREATE INDEX IF NOT EXISTS reda_alarms_by_minute ON reda_alarms (utc_min);

-- A photo is kept at Telegram; here only its file id, when it came, and whether the wheal was gone a day later.
CREATE TABLE IF NOT EXISTS reda_photos (
  chat INTEGER NOT NULL,
  at INTEGER NOT NULL,
  day TEXT NOT NULL,
  file TEXT NOT NULL,
  asked INTEGER NOT NULL DEFAULT 0,
  gone INTEGER,
  PRIMARY KEY (chat, at)
);
CREATE INDEX IF NOT EXISTS reda_photos_to_ask ON reda_photos (asked, at);

-- What went wrong last, by its kind: Telegram's own words for a message it did not take, never the message.
CREATE TABLE IF NOT EXISTS reda_notes (
  what TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
