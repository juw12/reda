// The store of the bot, twice: on SQL (the Worker's Durable Object, through a D1-shaped door) and in memory
// (the checks, the made-up week).
// Both answer the same questions. A person is a private chat; nothing that names them is kept.
const PERSON_FIELDS = ['lang', 'call', 'tz', 'since', 'drug', 'step', 'check_at', 'asleep', 'paused', 'missed', 'sort', 'ai_day', 'ai_n', 'ready', 'created', 'seen'];
const DAY_FIELDS = ['wheals', 'itch', 'angio', 'factors', 'foods', 'doses'];
export const NEW_PERSON = { lang: 'id', call: '', tz: 420, since: '', drug: '', step: '', check_at: -1, asleep: 0, paused: 0, missed: 0, sort: '', ai_day: '', ai_n: 0, ready: 0, created: 0, seen: 0 };
export const MED_TIMES = 4;

// The SQLite store of a Durable Object (ctx.storage.sql), shaped like D1: prepare, bind, first, all, run, batch.
export function deskDb(sql) {
  const bound = (text, values) => ({
    first: async () => sql.exec(text, ...values).toArray()[0] ?? null,
    all: async () => ({ results: sql.exec(text, ...values).toArray() }),
    run: async () => {
      // The cursor is read to its end, so the statement has run when this returns.
      sql.exec(text, ...values).toArray();
      return {};
    },
  });
  return {
    prepare: (text) => ({ bind: (...values) => bound(text, values), ...bound(text, []) }),
    batch: async (list) => {
      for (const one of list) await one.run();
    },
  };
}

export function sqlStore(db) {
  const first = (sql, ...values) => db.prepare(sql).bind(...values).first();
  const all = async (sql, ...values) => (await db.prepare(sql).bind(...values).all()).results || [];
  const run = (sql, ...values) => db.prepare(sql).bind(...values).run();
  return {
    person: (chat) => first('SELECT * FROM reda_people WHERE chat = ?', chat),
    async savePerson(chat, fields) {
      const names = Object.keys(fields).filter((name) => PERSON_FIELDS.includes(name));
      const row = { ...NEW_PERSON, ...fields };
      await run(
        'INSERT INTO reda_people (chat, ' + PERSON_FIELDS.join(', ') + ') VALUES (?' + ', ?'.repeat(PERSON_FIELDS.length) + ') ON CONFLICT(chat) DO UPDATE SET '
          + (names.length ? names.map((name) => name + ' = excluded.' + name).join(', ') : 'seen = seen'),
        chat, ...PERSON_FIELDS.map((name) => row[name])
      );
    },
    day: (chat, day) => first('SELECT * FROM reda_days WHERE chat = ? AND day = ?', chat, day),
    async saveDay(chat, day, fields) {
      const names = Object.keys(fields).filter((name) => DAY_FIELDS.includes(name));
      const row = { wheals: null, itch: null, angio: 0, factors: '', foods: '', doses: null, ...fields };
      await run(
        'INSERT INTO reda_days (chat, day, ' + DAY_FIELDS.join(', ') + ') VALUES (?, ?' + ', ?'.repeat(DAY_FIELDS.length) + ') ON CONFLICT(chat, day) DO UPDATE SET '
          + names.map((name) => name + ' = excluded.' + name).join(', '),
        chat, day, ...DAY_FIELDS.map((name) => row[name])
      );
    },
    days: (chat, fromDay) => all('SELECT * FROM reda_days WHERE chat = ? AND day >= ? ORDER BY day', chat, fromDay),
    alarms: (chat) => all('SELECT * FROM reda_alarms WHERE chat = ? ORDER BY kind, utc_min', chat),
    setAlarm: (chat, kind, utcMin) => run('INSERT INTO reda_alarms (chat, kind, utc_min, said) VALUES (?, ?, ?, \'\') ON CONFLICT(chat, kind, utc_min) DO NOTHING', chat, kind, utcMin),
    clearAlarms: (chat, kind) => run('DELETE FROM reda_alarms WHERE chat = ? AND kind = ?', chat, kind),
    dropAlarm: (chat, kind, utcMin) => run('DELETE FROM reda_alarms WHERE chat = ? AND kind = ? AND utc_min = ?', chat, kind, utcMin),
    markAlarm: (chat, kind, utcMin, day) => run('UPDATE reda_alarms SET said = ? WHERE chat = ? AND kind = ? AND utc_min = ?', day, chat, kind, utcMin),
    // The alarms of these UTC minutes, each with its person; people who paused are left out.
    // An alarm already said on the person's own day is left out, so it takes no room in the round.
    dueAlarms: (minutes, limit, now) => all(
      'SELECT a.kind AS kind, a.utc_min AS utc_min, a.said AS said, p.* FROM reda_alarms a JOIN reda_people p ON p.chat = a.chat WHERE p.paused = 0'
        + " AND (a.kind = 'snooze' OR a.said != date(? / 1000 + p.tz * 60, 'unixepoch')) AND a.utc_min IN ("
        + minutes.map(() => '?').join(', ') + ') ORDER BY a.utc_min LIMIT ?',
      now, ...minutes, limit
    ),
    loggedDays: (chats, fromDay) => (chats.length === 0 ? Promise.resolve([])
      : all('SELECT chat, day FROM reda_days WHERE wheals IS NOT NULL AND day >= ? AND chat IN (' + chats.map(() => '?').join(', ') + ')', fromDay, ...chats)),
    addPhoto: (chat, at, day, file) => run('INSERT INTO reda_photos (chat, at, day, file) VALUES (?, ?, ?, ?) ON CONFLICT(chat, at) DO NOTHING', chat, at, day, file),
    photos: (chat, limit) => all('SELECT * FROM reda_photos WHERE chat = ? ORDER BY at DESC LIMIT ?', chat, limit),
    countPhotos: async (chat) => ((await first('SELECT COUNT(*) AS n FROM reda_photos WHERE chat = ?', chat)) || { n: 0 }).n,
    photosToAsk: (from, to, limit) => all(
      'SELECT f.at AS at, f.day AS photo_day, p.* FROM reda_photos f JOIN reda_people p ON p.chat = f.chat WHERE f.asked = 0 AND p.paused = 0 AND f.at >= ? AND f.at <= ? ORDER BY f.at LIMIT ?',
      from, to, limit
    ),
    markPhoto: (chat, at, fields) => run('UPDATE reda_photos SET asked = COALESCE(?, asked), gone = COALESCE(?, gone) WHERE chat = ? AND at = ?', fields.asked ?? null, fields.gone ?? null, chat, at),
    async wipe(chat) {
      await db.batch(['people', 'days', 'alarms', 'photos'].map((table) => db.prepare('DELETE FROM reda_' + table + ' WHERE chat = ?').bind(chat)));
    },
    async count() {
      const row = await first('SELECT (SELECT COUNT(*) FROM reda_people) AS people, (SELECT COUNT(*) FROM reda_days) AS days');
      return row || { people: 0, days: 0 };
    },
  };
}

export function memoryStore() {
  const people = new Map();
  const days = new Map();
  let alarms = [];
  let photos = [];
  const dayKey = (chat, day) => chat + ' ' + day;
  return {
    async person(chat) {
      return people.has(chat) ? { chat, ...people.get(chat) } : null;
    },
    async savePerson(chat, fields) {
      people.set(chat, { ...NEW_PERSON, ...(people.get(chat) || {}), ...fields });
    },
    async day(chat, day) {
      return days.get(dayKey(chat, day)) || null;
    },
    async saveDay(chat, day, fields) {
      const before = days.get(dayKey(chat, day)) || { chat, day, wheals: null, itch: null, angio: 0, factors: '', foods: '', doses: null };
      days.set(dayKey(chat, day), { ...before, ...fields });
    },
    async days(chat, fromDay) {
      return [...days.values()].filter((row) => row.chat === chat && row.day >= fromDay).sort((a, b) => (a.day < b.day ? -1 : 1));
    },
    async alarms(chat) {
      return alarms.filter((row) => row.chat === chat).sort((a, b) => (a.kind + a.utc_min < b.kind + b.utc_min ? -1 : 1));
    },
    async setAlarm(chat, kind, utcMin) {
      if (!alarms.some((row) => row.chat === chat && row.kind === kind && row.utc_min === utcMin)) alarms.push({ chat, kind, utc_min: utcMin, said: '' });
    },
    async clearAlarms(chat, kind) {
      alarms = alarms.filter((row) => !(row.chat === chat && row.kind === kind));
    },
    async dropAlarm(chat, kind, utcMin) {
      alarms = alarms.filter((row) => !(row.chat === chat && row.kind === kind && row.utc_min === utcMin));
    },
    async markAlarm(chat, kind, utcMin, day) {
      for (const row of alarms) if (row.chat === chat && row.kind === kind && row.utc_min === utcMin) row.said = day;
    },
    async dueAlarms(minutes, limit, now) {
      const dayOf = (chat) => new Date(now + people.get(chat).tz * 60000).toISOString().slice(0, 10);
      return alarms
        .filter((row) => minutes.includes(row.utc_min) && people.has(row.chat) && !people.get(row.chat).paused && (row.kind === 'snooze' || row.said !== dayOf(row.chat)))
        .sort((a, b) => a.utc_min - b.utc_min)
        .slice(0, limit)
        .map((row) => ({ ...people.get(row.chat), chat: row.chat, kind: row.kind, utc_min: row.utc_min, said: row.said }));
    },
    async loggedDays(chats, fromDay) {
      return [...days.values()].filter((row) => chats.includes(row.chat) && row.day >= fromDay && row.wheals !== null).map((row) => ({ chat: row.chat, day: row.day }));
    },
    async addPhoto(chat, at, day, file) {
      photos.push({ chat, at, day, file, asked: 0, gone: null });
    },
    async photos(chat, limit) {
      return photos.filter((row) => row.chat === chat).sort((a, b) => b.at - a.at).slice(0, limit);
    },
    async countPhotos(chat) {
      return photos.filter((row) => row.chat === chat).length;
    },
    async photosToAsk(from, to, limit) {
      return photos
        .filter((row) => !row.asked && row.at >= from && row.at <= to && people.has(row.chat) && !people.get(row.chat).paused)
        .slice(0, limit)
        .map((row) => ({ ...people.get(row.chat), chat: row.chat, at: row.at, photo_day: row.day }));
    },
    async markPhoto(chat, at, fields) {
      for (const row of photos) {
        if (row.chat === chat && row.at === at) {
          if (fields.asked !== undefined) row.asked = fields.asked;
          if (fields.gone !== undefined) row.gone = fields.gone;
        }
      }
    },
    async wipe(chat) {
      people.delete(chat);
      for (const key of [...days.keys()]) if (key.startsWith(chat + ' ')) days.delete(key);
      alarms = alarms.filter((row) => row.chat !== chat);
      photos = photos.filter((row) => row.chat !== chat);
    },
    async count() {
      return { people: people.size, days: days.size };
    },
    // For the checks only: everything that is kept about a chat.
    rowsOf(chat) {
      return (people.has(chat) ? 1 : 0) + [...days.keys()].filter((key) => key.startsWith(chat + ' ')).length
        + alarms.filter((row) => row.chat === chat).length + photos.filter((row) => row.chat === chat).length;
    },
  };
}
