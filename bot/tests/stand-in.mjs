// A stand-in for Telegram and the clock: the bot's real code runs against it, in the checks and in the
// made-up week. Nothing here reaches the network.
import { handle, tick } from '../src/bot.js';
import { memoryStore, sqlStore, deskDb } from '../src/store.js';
import { SCHEMA } from '../src/schema.js';

// The SQLite that comes with Node (22.5 or newer) or Bun, shaped like the store of a Durable Object
// (ctx.storage.sql): the store's real SQL runs, through the same door the Worker's desk uses.
export async function deskSql() {
  let Database = null;
  try {
    ({ DatabaseSync: Database } = await import('node:sqlite'));
  } catch (error) {
    ({ Database } = await import('bun:sqlite'));
  }
  const db = new Database(':memory:');
  return {
    db,
    exec(text, ...values) {
      if (values.length === 0 && /^\s*(--|CREATE)/.test(text)) {
        db.exec(text);
        return { toArray: () => [] };
      }
      if (/^\s*SELECT/i.test(text)) {
        const rows = db.prepare(text).all(...values);
        return { toArray: () => rows };
      }
      db.prepare(text).run(...values);
      return { toArray: () => [] };
    },
  };
}

// What a Durable Object is handed: its SQL store and its alarm.
export async function deskState() {
  const sql = await deskSql();
  let alarm = null;
  return { storage: { sql, getAlarm: async () => alarm, setAlarm: async (at) => { alarm = at; }, deleteAlarm: async () => { alarm = null; } }, alarmAt: () => alarm };
}

export async function sqliteStore() {
  const sql = await deskSql();
  sql.exec(SCHEMA);
  const store = sqlStore(deskDb(sql));
  store.rowsOf = (chat) => ['people', 'days', 'alarms', 'photos'].reduce((sum, table) => sum + sql.db.prepare('SELECT COUNT(*) AS n FROM reda_' + table + ' WHERE chat = ?').get(chat).n, 0);
  return store;
}

const plain = (text) => String(text || '').replace(/<\/?b>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

// world({ store, start, lang, ai, hear, refuse }) -> what a person and the clock can do, and what the bot said.
export function world(options = {}) {
  const store = options.store || memoryStore();
  const state = { now: options.start ?? Date.UTC(2026, 11, 7, 12, 47), sent: [], messageId: 100, ai: options.ai || null, hear: options.hear || null, refuse: options.refuse || null, questions: 0 };
  const lang = options.lang || 'id';
  const tools = () => ({
    store,
    now: state.now,
    send: async (method, body) => {
      const refused = state.refuse ? state.refuse(method, body) : '';
      if (refused) return { ok: false, result: null, problem: refused };
      if (method === 'answerCallbackQuery') {
        state.taps = (state.taps || 0) + 1;
        return { ok: true, result: true, problem: '' };
      }
      state.messageId += 1;
      state.sent.push({ method, body, id: body.message_id || state.messageId, at: state.now });
      return { ok: true, result: { message_id: state.messageId }, problem: '' };
    },
    ai: state.ai ? async (messages) => {
      state.questions += 1;
      return state.ai(messages);
    } : null,
    hear: state.hear,
  });
  const from = (chat) => ({ id: chat, language_code: lang });
  const buttonsOf = (body) => ((body.reply_markup && body.reply_markup.inline_keyboard) || []).flat();
  const api = {
    store,
    state,
    tools,
    type: (text, chat = 1) => handle({ message: { message_id: 1, chat: { id: chat, type: 'private' }, from: from(chat), text } }, tools()),
    photo: (chat = 1, caption) => handle({ message: { message_id: 1, chat: { id: chat, type: 'private' }, from: from(chat), photo: [{ file_id: 'small' }, { file_id: 'photo-' + state.now }], ...(caption ? { caption } : {}) } }, tools()),
    voice: (chat = 1) => handle({ message: { message_id: 1, chat: { id: chat, type: 'private' }, from: from(chat), voice: { file_id: 'voice', duration: 4, file_size: 9000 } } }, tools()),
    group: (text) => handle({ message: { message_id: 1, chat: { id: -500, type: 'group' }, from: from(1), text } }, tools()),
    // A tap on the newest button (of this chat) whose data, or whose words, hold `what`.
    async tap(what, chat = 1) {
      for (let index = state.sent.length - 1; index >= 0; index -= 1) {
        const one = state.sent[index];
        if (one.body.chat_id !== chat) continue;
        const button = buttonsOf(one.body).find((item) => item.callback_data === what || item.text.includes(what));
        if (button) {
          state.lastTap = button;
          await handle({ callback_query: { id: 'tap', from: from(chat), data: button.callback_data, message: { message_id: one.id, chat: { id: chat, type: 'private' } } } }, tools());
          return button;
        }
      }
      throw new Error('no button holds: ' + what);
    },
    tick: () => tick(tools()),
    advance(minutes) {
      state.now += minutes * 60000;
    },
    // Moves the clock to the next time it shows hh.mm in WIB, in 5-minute rounds of the bot's clock when asked.
    async until(hour, minute = 0, { ticking = true } = {}) {
      const target = () => {
        const local = new Date(state.now + 7 * 3600000);
        return local.getUTCHours() === hour && local.getUTCMinutes() === minute;
      };
      state.now = Math.floor(state.now / 300000) * 300000;
      do {
        state.now += 300000;
        if (ticking) await tick(tools());
      } while (!target());
    },
    texts: (from_ = 0) => state.sent.slice(from_).filter((one) => one.body.text || one.body.caption).map((one) => plain(one.body.text || one.body.caption)),
    last: () => {
      for (let index = state.sent.length - 1; index >= 0; index -= 1) if (state.sent[index].body.text) return plain(state.sent[index].body.text);
      return '';
    },
    lastButtons: () => {
      for (let index = state.sent.length - 1; index >= 0; index -= 1) if (state.sent[index].body.text || state.sent[index].method === 'editMessageReplyMarkup') return buttonsOf(state.sent[index].body);
      return [];
    },
    mark: () => state.sent.length,
    plain,
    buttonsOf,
  };
  return api;
}
