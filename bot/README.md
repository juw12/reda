# Reda's Telegram bot

**Stopped on 20 Dec 2026.** The bot was deleted at @BotFather that day; the Worker's clock is off (`CLOCK = "off"` in
`wrangler.toml`: the desk's alarm says nothing and sets no next round). The code and what the desk kept stay, so it
can be started again with a new token. The Reda app itself is not touched.

[@Biduran_Sembuh_Bot](https://t.me/Biduran_Sembuh_Bot): the daily record, the reminders, the trigger search and
the doctor's summary of Reda, for people who would rather tap a button in a chat than learn an app.
What it does for a patient is in the [main README](../README.md#the-telegram-bot-biduran_sembuh_bot); a
made-up first week, word for word: `node bot/tools/week.mjs` (`en` for English).

## How it runs

- One Cloudflare Worker, `reda-bot` (https://reda-bot.juwenmondial.workers.dev), free plan.
- One Durable Object, the desk (`Desk` in `src/worker.js`): the bot's own store (SQLite, the tables of
  `src/schema.js`) and its own clock (an alarm every 5 minutes). The account had no cron trigger and no D1
  database left, and this way the bot needs neither and shares a store with nobody.
- Workers AI for two things: a typed question that the fixed answers do not match is answered from the
  guide (`js/guide.js`) by a model, at most 8 times a day per person, marked as automatic, and dropped when
  it names a dose; a voice note is turned into words (Whisper).
- The scoring (UAS7, bands) and the trigger comparison are the app's own code (`js/logic.js`), and the
  guide is shared with the app (`js/guide.js`): both always say the same.

```
src/worker.js   the doors (/tg, /setup, /look), the desk, what Telegram is told about the bot
src/bot.js      what the bot answers: the first questions, the record, reminders, sorter, patterns, doctor
src/words.js    every word it says, Indonesian and English
src/store.js    the store, on SQL and in memory
src/clock.js    each person's own day and minute, times as people type them
src/schema.js   the tables
tests/          the checks, and a stand-in for Telegram and the clock
tools/week.mjs  a made-up first week as text
```

## Setting it up (once)

```bash
cd bot
npx wrangler deploy
npx wrangler secret put BOT_TOKEN        # from @BotFather; never in a file or a chat
npx wrangler secret put WEBHOOK_SECRET   # any long random text
curl -X POST https://<address>/setup -H "X-Setup-Key: <the webhook secret>"
curl https://<address>/look -H "X-Setup-Key: <the webhook secret>"
```

`/setup` tells Telegram where the bot's messages go, sets the commands, the description and the picture, and
starts the clock. `/look` says what Telegram holds (does it send here, anything waiting, the last failed
delivery), how many people and days the desk keeps, when the clock rings next, and the last message Telegram
did not take (the method and Telegram's reason, never the words).

## What it keeps

The number of the chat, the answers, the chosen times, and for a photo Telegram's file id (the photo stays at
Telegram). No name, no phone number, no username. Nothing is logged of what a person writes: a failure is
logged by its kind only. "Hapus data saya" deletes every row of that chat at once. The store can be read by
whoever holds the Cloudflare account.

## Limits

- One round of the clock says 40 reminders and 5 photo questions at most (the free plan allows 50 calls out
  per run); a reminder may be up to 25 minutes late, so about 240 people fit one half hour.
- Reminders are said at the minute a person picked, in their own zone (WIB, WITA, WIT, or any other by the
  clock they type).
- A group is not served: health notes belong in a private chat.

## What was checked, and what was not

- `node bot/tests/check.mjs`: 467 checks. Every flow runs on the real code against a stand-in for Telegram,
  once with the store in memory and once with the store's real SQL on SQLite: the first questions with taps
  only, two taps to a saved day, 28 danger phrases in both languages, reminders once and not twice, snooze,
  a week of silence, the sorter, patterns, the doctor's summary, questions, photos, voice, English, delete,
  the Worker's doors and the desk's alarm.
- Live, 7 Dec 2026: Telegram holds the webhook with no failed delivery, 8 commands, the description and the
  picture; a made-up update went through the real address, was kept by the desk, and "delete" emptied it; the
  desk's alarm moved to its next round by itself.
- Not checked: a real person's phone from the first Start to a reminder that rings (it needs a person to
  press Start); the model's answers and the voice notes on real questions (the checks use stand-ins); how
  the bot holds up with many people at once.
