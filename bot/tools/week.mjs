// A made-up first week of one patient with the bot, as a text to read: every word is the real code's.
//   node bot/tools/week.mjs        (Indonesian)      node bot/tools/week.mjs en
// Bu Sari, 58, hives for three months, takes CTM, is not at home with apps. A /hone round is judged on this.
import { world } from '../tests/stand-in.mjs';

const lang = process.argv[2] === 'en' ? 'en' : 'id';
const ID = lang === 'id';
const w = world({
  lang,
  ai: async () => (ID ? 'Panduan Reda belum memuat jawaban soal itu. Sebaiknya tanyakan ke dokter atau apoteker.' : 'Reda\'s guide does not hold an answer to that. It is best to ask a doctor or pharmacist.'),
  hear: async () => ({ ok: true, text: ID ? 'apakah biduran menular ke cucu saya' : 'is it contagious to my grandchild' }),
});
let printed = 0;
const lines = [];
const clock = () => {
  const local = new Date(w.state.now + 7 * 3600000);
  return local.toISOString().slice(5, 10).split('-').reverse().join('/') + ' ' + local.toISOString().slice(11, 16);
};
function show() {
  for (const one of w.state.sent.slice(printed)) {
    const text = w.plain(one.body.text || one.body.caption || '');
    const buttons = w.buttonsOf(one.body).map((button) => '[' + button.text + ']');
    const keyboard = one.body.reply_markup && one.body.reply_markup.keyboard ? one.body.reply_markup.keyboard.flat().map((button) => '[' + button.text + ']') : [];
    if (one.method === 'editMessageReplyMarkup') {
      lines.push(buttons.length ? '    (the ticks now: ' + (buttons.filter((button) => button.startsWith('[✅')).join(' ') || 'none') + ')' : '    (the buttons under that message are gone)');
    } else if (one.method === 'sendPhoto') {
      lines.push('BOT sends a photo: ' + text);
    } else {
      lines.push((one.method === 'editMessageText' ? 'BOT (the same message now says):' : 'BOT:') + '\n' + text.split('\n').map((line) => '    ' + line).join('\n')
        + (buttons.length ? '\n    ' + buttons.join('\n    ') : '') + (keyboard.length ? '\n    (buttons at the bottom of the chat: ' + keyboard.join(' ') + ')' : ''));
    }
  }
  printed = w.state.sent.length;
}
const head = (text) => lines.push('', '=== ' + text + ' (' + clock() + ' WIB) ===');
async function tap(what) {
  const button = await w.tap(what);
  lines.push('SARI taps: [' + button.text + ']');
  show();
}
async function type(text) {
  lines.push(text === '/start' ? 'SARI presses START (the button Telegram shows when a bot is opened)' : 'SARI ' + (/^[📝😣🔎💊📄❓🚨]/u.test(text) ? 'taps the bottom button' : 'types') + ': ' + text);
  await w.type(text);
  show();
}
async function until(hour, minute) {
  await w.until(hour, minute);
  if (w.state.sent.length > printed) {
    lines.push('', '--- ' + clock() + ' WIB, the bot writes by itself ---');
    show();
  }
}
const T = ID
  ? { start: 'Day 1: she opens the bot from the link her daughter sent', call: 'Ibu', since: 'Lebih dari 6 minggu', zone: 'WIB', drug: 'CTM', med: 'Malam 20.00', check: 'Malam 20.00',
    w1: 'Sedang (20 sampai 50)', i3: 'Sangat gatal', swell: 'Ada bengkak', throatNo: 'Tidak, hanya', factors: 'Catat apa yang terjadi', f1: 'Kurang tidur', f2: 'Obat nyeri', done: 'Selesai', enough: 'Cukup',
    itch: '😣 Lagi gatal', find: '🔎 Cari pemicu', findGo: 'Mulai 7 pertanyaan', yes: 'Ya', no: 'Tidak', took: 'Sudah minum', snooze: '30 menit lagi', w0: 'Tidak ada bentol', i0: 'Tidak gatal', w1b: 'Sedikit (kurang dari 20)',
    i1: 'Sedikit, tidak mengganggu', w3: 'Banyak (lebih dari 50', i2: 'Mengganggu, tapi masih', ask: '❓ Tanya', q1: 'Makanan apa yang harus dipantang?', typed: 'boleh ga minum ctm terus tiap hari', odd: 'kalau kena debu gimana',
    doc: '📄 Untuk dokter', pattern: 'Pola dari catatan saya', danger: 'tenggorokan saya terasa bengkak', medMenu: '💊 Obat & pengingat', photos: 'Kirim foto-foto saya', stays: 'Sudah hilang', stress: 'Stres', yesterday: 'Catat kemarin juga' }
  : { start: 'Day 1: she opens the bot from the link her daughter sent', call: null, since: 'More than 6 weeks', zone: 'WIB', drug: 'CTM', med: 'Evening 20.00', check: 'Evening 20.00',
    w1: 'Some (20 to 50)', i3: 'Very itchy', swell: 'My lips or eyelids', throatNo: 'No, only', factors: 'Note what happened', f1: 'Poor sleep', f2: 'Painkiller', done: 'Done', enough: 'That is all',
    itch: '😣 Itching now', find: '🔎 Find my trigger', findGo: 'Start the 7 questions', yes: 'Yes', no: 'No', took: 'Taken', snooze: 'In 30 minutes', w0: 'No wheals', i0: 'No itch', w1b: 'A few (fewer than 20)',
    i1: 'A little, not bothering', w3: 'Many (more than 50', i2: 'Bothering me', ask: '❓ Ask', q1: 'Which foods should I avoid?', typed: 'can I take ctm every day', odd: 'what about dust',
    doc: '📄 For my doctor', pattern: 'Patterns from my record', danger: 'my throat feels swollen', medMenu: '💊 Medicine & reminders', photos: 'Send my photos', stays: 'It has gone', stress: 'Stress', yesterday: 'Record yesterday too' };

head(T.start);
await type('/start');
await tap('go');
if (T.call) await tap(T.call);
await tap(T.since);
await tap(T.zone);
await tap(T.drug);
await tap(T.med);
await tap(T.check);
await tap(T.w1);
await tap(T.i3);
await tap(T.swell);
await tap(T.throatNo);
await tap(T.factors);
await tap(T.f1);
await tap(T.f2);
await tap(T.done);
await tap(T.yesterday);
await tap(T.w1b);
await tap(T.i1);
await tap(T.enough);
await until(20, 0);
await tap(T.took);

await until(22, 40);
head('Day 1, late: it itches and she cannot sleep');
await type(T.itch);

await until(9, 15);
head('Day 2: she wants to know what she is allergic to');
await type(T.find);
await tap(T.findGo);
for (const answer of [T.no, T.yes, T.no, T.no, T.no, T.no, T.yes]) await tap(answer);
lines.push('SARI sends a photo of the wheals on her arm');
await w.photo();
show();
await until(20, 0);
await tap(T.snooze);
await tap(T.w3);
await tap(T.i2);
await tap(T.factors);
await tap(T.stress);
await tap(T.done);
await until(20, 30);
await tap(T.took);

await until(10, 30);
head('Day 3: questions');
await tap(T.stays);
await type(T.ask);
await tap(T.q1);
await type(T.typed);
await type(T.odd);
lines.push('SARI sends a voice message');
await w.voice();
show();
await until(20, 0);
await tap(T.took);
await tap(T.w1);
await tap(T.i2);
await tap(T.enough);

for (const [day, wheals, itch] of [[4, T.w1b, T.i1], [5, T.w1b, T.i0], [6, T.w0, T.i0]]) {
  head('Day ' + day + ': the evening, two taps');
  await until(20, 0);
  await tap(T.took);
  await tap(wheals);
  await tap(itch);
  await tap(T.enough);
}

await until(7, 10);
head('Day 7: a scare, then the doctor');
await type(T.danger);
await until(20, 0);
await tap(T.took);
await tap(T.w1b);
await tap(T.i1);
await tap(T.enough);
await type(T.find);
await tap(T.pattern);
await type(T.doc);
await tap(T.photos);
await type(T.medMenu);

head('Three weeks later she has stopped answering');
for (let evening = 0; evening < 9; evening += 1) {
  const before = w.state.sent.length;
  await w.until(20, 0);
  const said = w.state.sent.slice(before).filter((one) => one.body.text && !/minum obat|medicine/.test(one.body.text));
  if (evening === 3 || evening >= 7) {
    lines.push('', '--- evening ' + (evening + 1) + ' without an answer (' + clock() + ' WIB) ---', ...(said.length ? said.map((one) => 'BOT:\n    ' + w.plain(one.body.text).split('\n').join('\n    ')) : ['(the bot asks nothing)']));
  }
  printed = w.state.sent.length;
}

console.log(lines.join('\n'));
