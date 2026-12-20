// Reda's Telegram bot as a Cloudflare Worker with one Durable Object, the desk.
//   POST /tg      Telegram's updates, with the webhook secret in Telegram's own header
//   POST /setup   tells Telegram where the bot lives and what it is, and starts the clock (X-Setup-Key)
//   GET  /look    what Telegram holds for the bot, how many people and days are kept, when the clock rings next
//   GET  /        one line for a person who opens the address
// The desk (class Desk) holds the store (its own SQLite) and the clock (an alarm every 5 minutes), and answers
// every update itself: one place, so nothing is read or written by two hands at once.
// Secrets (wrangler secret put, never in a file): BOT_TOKEN, WEBHOOK_SECRET.
import { handle, tick } from './bot.js';
import { sqlStore, deskDb } from './store.js';
import { SCHEMA } from './schema.js';
import { WORDS, MENU, BOT_URL, APP_URL } from './words.js';

const SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';
const SETUP_HEADER = 'X-Setup-Key';
const ANSWER_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const VOICE_MODEL = '@cf/openai/whisper-large-v3-turbo';
const VOICE_SECONDS = 120;
const VOICE_BYTES = 4000000;
const MAX_UPDATE_CHARACTERS = 100000;
const ICON = APP_URL + 'assets/icon-512.png';
const ROUND = 5 * 60000;
const DESK_NAME = 'reda';
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

// One call to Telegram. Never throws, and a problem never carries the token.
export async function callTelegram(token, method, body, fetcher = fetch) {
  if (!token) return { ok: false, result: null, problem: 'no bot token is set' };
  try {
    const form = typeof FormData !== 'undefined' && body instanceof FormData;
    const response = await fetcher('https://api.telegram.org/bot' + token + '/' + method, form ? { method: 'POST', body } : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const said = await response.json().catch(() => ({}));
    return said.ok ? { ok: true, result: said.result, problem: '' } : { ok: false, result: null, problem: String(said.description || 'Telegram answered ' + response.status).slice(0, 200) };
  } catch (error) {
    return { ok: false, result: null, problem: 'Telegram could not be reached' };
  }
}

// Two texts compared without telling, by the time it takes, where they differ.
export function sameText(first, second) {
  const left = new TextEncoder().encode(String(first));
  const right = new TextEncoder().encode(String(second));
  let difference = left.length ^ right.length;
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) difference |= (left[index] || 0) ^ (right[index] || 0);
  return difference === 0;
}

function base64(bytes) {
  let binary = '';
  for (let at = 0; at < bytes.length; at += 8192) binary += String.fromCharCode(...bytes.subarray(at, at + 8192));
  return btoa(binary);
}

export function toolsOf(env, store, fetcher = fetch) {
  const send = (method, body) => callTelegram(env.BOT_TOKEN, method, body, fetcher);
  return {
    store,
    now: Date.now(),
    send,
    ai: env.AI ? async (messages) => {
      const said = await env.AI.run(ANSWER_MODEL, { messages, max_tokens: 260, temperature: 0.2 });
      return String((said && said.response) || '');
    } : null,
    // A voice note as words (Whisper). The file comes from Telegram with the bot's token; neither is handed back.
    hear: env.AI ? async (voice) => {
      try {
        if (!voice.file_id || voice.duration > VOICE_SECONDS || voice.file_size > VOICE_BYTES) return { ok: false, text: '' };
        const file = await send('getFile', { file_id: voice.file_id });
        if (!file.ok || !file.result || !file.result.file_path) return { ok: false, text: '' };
        const fetched = await fetcher('https://api.telegram.org/file/bot' + env.BOT_TOKEN + '/' + file.result.file_path);
        if (!fetched.ok) return { ok: false, text: '' };
        const bytes = new Uint8Array(await fetched.arrayBuffer());
        if (bytes.length === 0 || bytes.length > VOICE_BYTES) return { ok: false, text: '' };
        const said = await env.AI.run(VOICE_MODEL, { audio: base64(bytes) });
        const text = String((said && said.text) || '').replace(/\s+/g, ' ').trim();
        return { ok: Boolean(text), text };
      } catch (error) {
        return { ok: false, text: '' };
      }
    } : null,
  };
}

export const COMMANDS = {
  id: [['catat', 'Catat bentol dan gatal hari ini'], ['gatal', 'Lagi gatal: apa yang bisa dilakukan sekarang'], ['pemicu', 'Cari pemicu: alergi atau bukan?'], ['obat', 'Obat dan pengingat'], ['dokter', 'Ringkasan untuk dokter'], ['tanya', 'Pertanyaan yang sering ditanya'], ['bahaya', 'Tanda bahaya dan nomor darurat'], ['english', 'Switch to English']],
  en: [['log', 'Record today\'s wheals and itch'], ['itch', 'Itching now: what to do'], ['trigger', 'Find my trigger: allergy or not?'], ['medicine', 'Medicine and reminders'], ['doctor', 'Summary for my doctor'], ['ask', 'Common questions'], ['danger', 'Danger signs and emergency numbers'], ['bahasa', 'Ganti ke Bahasa Indonesia']],
};
// Telegram takes 120 characters for the short words and 512 for the long ones.
export const ABOUT = {
  id: { short: 'Teman untuk biduran (kaligata): catatan harian, pengingat obat, cari pemicu, ringkasan dokter. Bukan pengganti dokter.', long: 'Reda membantu orang dengan biduran (kaligata, urtikaria):\n📝 catat bentol dan gatal tiap hari, cukup 2 ketukan\n💊 pengingat minum obat\n🔎 cari pemicu: alergi atau bukan?\n📄 ringkasan untuk dibawa ke dokter\n\nGratis, tanpa daftar. Informasi umum, bukan pengganti dokter.\nTekan MULAI di bawah.' },
  en: { short: 'A companion for hives (urticaria): 2-tap diary, medicine reminders, trigger finder, doctor summary. Not a doctor.', long: 'Reda helps people with hives (urticaria):\n📝 a daily record of wheals and itch, in 2 taps\n💊 medicine reminders\n🔎 find your trigger: allergy or not?\n📄 a summary to take to your doctor\n\nFree, no sign-up. General information, not a replacement for a doctor.\nPress START below.' },
};

// What Telegram is told about the bot: where its messages go, its commands and its words, its picture.
async function setUp(env, origin, fetcher = fetch) {
  const call = (method, body) => callTelegram(env.BOT_TOKEN, method, body, fetcher);
  const problems = [];
  const me = await call('getMe', {});
  if (!me.ok) return { ok: false, problems: ['getMe: ' + me.problem] };
  const steps = [
    ['webhook', 'setWebhook', { url: origin + '/tg', secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'], drop_pending_updates: false, max_connections: 20 }],
    ['commands', 'setMyCommands', { commands: COMMANDS.id.map(([command, description]) => ({ command, description })) }],
    ['commands (en)', 'setMyCommands', { commands: COMMANDS.en.map(([command, description]) => ({ command, description })), language_code: 'en' }],
    ['menu button', 'setChatMenuButton', { menu_button: { type: 'commands' } }],
    ['short description', 'setMyShortDescription', { short_description: ABOUT.id.short }],
    ['short description (en)', 'setMyShortDescription', { short_description: ABOUT.en.short, language_code: 'en' }],
    ['description', 'setMyDescription', { description: ABOUT.id.long }],
    ['description (en)', 'setMyDescription', { description: ABOUT.en.long, language_code: 'en' }],
  ];
  for (const [what, method, body] of steps) {
    const set = await call(method, body);
    if (!set.ok) problems.push(what + ': ' + set.problem);
  }
  // The picture: the app's own icon. A picture Telegram refuses is a note; the bot still works.
  try {
    const icon = await fetcher(ICON);
    if (icon.ok) {
      const form = new FormData();
      form.append('photo', JSON.stringify({ type: 'static', photo: 'attach://picture' }));
      form.append('picture', new Blob([await icon.arrayBuffer()], { type: 'image/png' }), 'reda.png');
      const set = await call('setMyProfilePhoto', form);
      if (!set.ok) problems.push('picture: ' + set.problem);
    } else {
      problems.push('picture: the icon could not be fetched');
    }
  } catch (error) {
    problems.push('picture: the icon could not be fetched');
  }
  return { ok: !problems.some((problem) => problem.startsWith('webhook')), username: me.result.username || '', webhook: origin + '/tg', problems };
}

const deskOf = (env) => env.DESK.get(env.DESK.idFromName(DESK_NAME));
const askDesk = (env, path, body) => deskOf(env).fetch(new Request('https://desk' + path, { method: 'POST', body: body || '{}' }));

async function look(env, origin, fetcher = fetch) {
  const call = (method, body) => callTelegram(env.BOT_TOKEN, method, body, fetcher);
  const [me, hook, commands, kept] = await Promise.all([call('getMe', {}), call('getWebhookInfo', {}), call('getMyCommands', {}), askDesk(env, '/count').then((answer) => answer.json()).catch(() => null)]);
  const held = hook.result || {};
  return {
    ok: me.ok && hook.ok,
    username: me.ok ? me.result.username : '',
    here: held.url === origin + '/tg',
    updates: held.allowed_updates || [],
    waiting: held.pending_update_count || 0,
    lastError: held.last_error_date ? { at: new Date(held.last_error_date * 1000).toISOString(), what: String(held.last_error_message || '').slice(0, 120) } : null,
    commands: commands.ok ? commands.result.length : 0,
    desk: kept,
  };
}

const PAGE = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">'
  + '<title>Reda: bot Telegram untuk biduran</title></head><body style="font-family:system-ui;max-width:32rem;margin:3rem auto;padding:0 1rem;line-height:1.5">'
  + '<h1>Reda</h1><p>' + WORDS.id.groupOnly.replace(BOT_URL, '') + '</p><p><a href="' + BOT_URL + '">Buka bot di Telegram</a> · <a href="' + APP_URL + '">Aplikasi Reda</a></p>'
  + '<p>' + MENU.map((item) => item.mark + ' ' + item.id).join(' · ') + '</p></body></html>';

export function makeWorker(fetcher) {
  return {
    async fetch(request, env, context) {
      const url = new URL(request.url);
      const reach = fetcher || fetch;
      if (url.pathname === '/tg') {
        if (request.method !== 'POST') return json({ problem: 'Telegram posts here' }, 405);
        if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) return json({ problem: 'the bot is not set up yet' }, 503);
        if (!sameText(request.headers.get(SECRET_HEADER) || '', env.WEBHOOK_SECRET)) return json({ problem: 'not Telegram' }, 403);
        const typed = await request.text();
        if (typed.length > MAX_UPDATE_CHARACTERS) return json({ problem: 'too long' }, 413);
        let incoming = null;
        try {
          incoming = JSON.parse(typed);
        } catch (error) {
          return json({ problem: 'not JSON' }, 400);
        }
        if (!incoming || typeof incoming !== 'object') return json({ problem: 'not an update' }, 400);
        // Telegram gets its answer at once; the desk goes on with the work behind it.
        const work = askDesk(env, '/update', typed).catch((error) => console.error('the desk could not be reached (' + (error && error.name) + ')'));
        if (context && context.waitUntil) context.waitUntil(work);
        else await work;
        return new Response(null, { status: 200 });
      }
      if (url.pathname === '/setup' || url.pathname === '/look') {
        if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) return json({ problem: 'the bot is not set up yet' }, 503);
        if (!sameText(request.headers.get(SETUP_HEADER) || '', env.WEBHOOK_SECRET)) return json({ problem: 'not the setup key' }, 403);
        if (url.pathname === '/setup' && request.method !== 'POST') return json({ problem: 'setup posts here' }, 405);
        if (url.pathname === '/look') return json(await look(env, url.origin, reach));
        const set = await setUp(env, url.origin, reach);
        const clock = await askDesk(env, '/count').then((answer) => answer.json()).catch(() => null);
        return json({ ...set, clock: clock ? clock.alarm : null });
      }
      if (url.pathname === '/') return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      return json({ problem: 'nothing here' }, 404);
    },
  };
}

// The desk: the bot's store and its clock. One of it exists (DESK_NAME). Reached by the Worker only.
export function makeDesk(fetcher) {
  return class Desk {
    constructor(state, env) {
      this.state = state;
      this.env = env;
      state.storage.sql.exec(SCHEMA).toArray();
      this.store = sqlStore(deskDb(state.storage.sql));
    }

    // The bot's tools, with one thing added: a message Telegram did not take is written down (the method, the
    // time and Telegram's own reason; never the message or who it was for), so it can be seen with /look.
    tools() {
      const tools = toolsOf(this.env, this.store, fetcher || fetch);
      const send = tools.send;
      tools.send = async (method, body) => {
        const sent = await send(method, body);
        if (!sent.ok && method !== 'answerCallbackQuery') {
          this.state.storage.sql.exec("INSERT INTO reda_notes (what, value) VALUES ('last problem', ?) ON CONFLICT(what) DO UPDATE SET value = excluded.value",
            JSON.stringify({ at: new Date().toISOString(), method, problem: String(sent.problem).slice(0, 160) })).toArray();
        }
        return sent;
      };
      return tools;
    }

    lastProblem() {
      const row = this.state.storage.sql.exec("SELECT value FROM reda_notes WHERE what = 'last problem'").toArray()[0];
      return row ? JSON.parse(row.value) : null;
    }

    // The clock can be switched off: CLOCK = "off" (wrangler.toml). Juwen deleted the bot at @BotFather on
    // 20 Dec 2026, so a round had nobody to speak to. What is kept stays; with CLOCK on again it winds itself.
    clockOff() {
      return String((this.env && this.env.CLOCK) || '').toLowerCase() === 'off';
    }

    // The next round of the clock: the next full 5 minutes. Set whenever it is found missing.
    async wind() {
      if (this.clockOff()) return;
      if ((await this.state.storage.getAlarm()) === null) await this.state.storage.setAlarm(Math.floor(Date.now() / ROUND) * ROUND + ROUND);
    }

    async fetch(request) {
      const path = new URL(request.url).pathname;
      await this.wind();
      if (path === '/count') return json({ ...(await this.store.count()), alarm: new Date(await this.state.storage.getAlarm()).toISOString(), lastProblem: this.lastProblem() });
      if (path === '/update') {
        try {
          await handle(JSON.parse(await request.text()), this.tools());
        } catch (error) {
          // Logged by its kind only: never what a person wrote.
          console.error('an update could not be answered (' + (error && error.name) + ': ' + String(error && error.message).slice(0, 120) + ')');
        }
        return json({ ok: true });
      }
      return json({ problem: 'nothing here' }, 404);
    }

    // Every 5 minutes. Whatever happens in a round, the next one is set: the clock never stops by itself. Only
    // CLOCK = "off" stops it: the round that finds it off says nothing and sets no next one.
    async alarm() {
      if (this.clockOff()) {
        await this.state.storage.deleteAlarm();
        return;
      }
      try {
        const said = await tick(this.tools());
        if (said.med + said.check + said.sleep + said.photo + said.gone > 0) console.log('said: ' + JSON.stringify(said));
      } catch (error) {
        console.error('the clock failed (' + (error && error.name) + ': ' + String(error && error.message).slice(0, 120) + ')');
      } finally {
        await this.state.storage.setAlarm(Math.floor(Date.now() / ROUND) * ROUND + ROUND);
      }
    }
  };
}

export const Desk = makeDesk();
export default makeWorker();
