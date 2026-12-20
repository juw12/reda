// The checks of Reda's bot: node bot/tests/check.mjs (or bun). Every flow runs on the real code against a
// stand-in for Telegram, once with the store in memory and once with the store's real SQL on SQLite.
import { readFileSync } from 'node:fs';
import { world, sqliteStore, deskState } from './stand-in.mjs';
import { memoryStore } from '../src/store.js';
import { parseTime, zoneFromClock, toUtc, toLocal, dueMinutes, localDay, clockText } from '../src/clock.js';
import { isDanger, FAQ, SRC, SORTER, findAnswer, sortResult, SORTER_NONE, guideText, DANGER, RELIEF } from '../../js/guide.js';
import { WORDS, MENU, WHEALS, ITCH, FACTORS } from '../src/words.js';
import { FACTOR_IDS } from '../../js/content.js';
import { AI_A_DAY, TICK_ALARMS, SILENT_DAYS } from '../src/bot.js';
import { makeWorker, makeDesk, sameText, ABOUT, COMMANDS } from '../src/worker.js';

let passed = 0;
const failed = [];
function check(name, ok, detail = '') {
  if (ok) {
    passed += 1;
  } else {
    failed.push(name + (detail ? ' :: ' + String(detail).slice(0, 300) : ''));
    console.log('[FAIL] ' + name + (detail ? ' :: ' + String(detail).slice(0, 300) : ''));
  }
}
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

// ---- The clock -----------------------------------------------------------------------------------------
for (const [typed, minutes] of [['20.30', 1230], ['20:30', 1230], ['2030', 1230], ['jam 8 malam', 1200], ['8 malam', 1200], ['7 pagi', 420], ['jam 7', 420], ['8pm', 1200], ['8 pm', 1200],
  ['setengah 8 malam', 1170], ['12 siang', 720], ['1 siang', 780], ['jam 12', 720], ['24.00', 0], ['06.05', 365], ['5 sore', 1020], ['21', 1260], ['7,30', 450]]) {
  check('time read: ' + typed, parseTime(typed) === minutes, parseTime(typed));
}
for (const typed of ['', 'nanti', '25.00', '10.75']) check('time not read: ' + typed, parseTime(typed) === -1, parseTime(typed));
const NOON_UTC = Date.UTC(2026, 11, 7, 12, 47);
check('zone from the clock: WIB', zoneFromClock(NOON_UTC, 19 * 60 + 47) === 420);
check('zone from the clock: WIT, a minute off', zoneFromClock(NOON_UTC, 21 * 60 + 48) === 540);
check('zone from the clock: London', zoneFromClock(NOON_UTC, 12 * 60 + 47) === 0);
check('zone from the clock: over midnight', zoneFromClock(Date.UTC(2026, 11, 7, 20, 0), 3 * 60) === 420);
check('zone from the clock: New York', zoneFromClock(Date.UTC(2026, 11, 7, 2, 0), 21 * 60) === -300);
check('a local minute to UTC and back', toUtc(1200, 420) === 780 && toLocal(780, 420) === 1200 && toUtc(60, 540) === 960);
check('the round looks back 25 minutes', dueMinutes(Date.UTC(2026, 11, 7, 0, 10)).length === 26 && dueMinutes(Date.UTC(2026, 11, 7, 0, 10)).includes(1435));
check('the local day', localDay(Date.UTC(2026, 11, 7, 18, 0), 420) === '2026-12-08' && clockText(1205) === '20.05');

// ---- The guide -----------------------------------------------------------------------------------------
const DANGER_SAID = ['sesak napas', 'saya sesak', 'susah nafas', 'sulit bernapas', 'gak bisa napas', 'lidah bengkak', 'lidah saya bengkak', 'tenggorokan terasa menyempit', 'bengkak di tenggorokan',
  'susah menelan', 'mau pingsan', 'BAHAYA', 'darurat', 'napas mengi', 'tercekik', "I can't breathe", 'trouble breathing', 'short of breath', 'my tongue is swollen', 'swollen throat', 'throat feels tight',
  'hard to swallow', 'I feel faint', 'emergency', 'wheezing', 'anafilaksis', '🚨 BAHAYA', '🚨 DANGER'];
for (const words of DANGER_SAID) check('danger word: ' + words, isDanger(words));
for (const words of ['apakah biduran berbahaya', 'gatal sekali malam ini', 'bengkak di bibir', 'makan coklat', 'is it dangerous', 'tidak apa apa', 'bolehkah mandi', '📝 Catat hari ini', '😣 Lagi gatal']) {
  check('not a danger word: ' + words, !isDanger(words));
}
for (const item of FAQ) {
  check('answer has a source: ' + item.id, Boolean(SRC[item.src] && SRC[item.src].url.startsWith('https://')));
  check('answer in both languages: ' + item.id, item.q.id && item.q.en && item.a.id && item.a.en && item.a.id.length <= 700 && item.a.en.length <= 700);
  check('question fits a button: ' + item.id, item.q.id.length <= 56 && item.q.en.length <= 56);
}
for (const item of SORTER) check('sorter item complete: ' + item.id, item.q.id && item.q.en && item.name.id && item.advice.en && Boolean(SRC[item.src]));
check('seven sorter questions', SORTER.length === 7);
for (const [typed, id] of [['apakah biduran menular?', 'contagious'], ['kok ga sembuh sembuh ya', 'why-long'], ['kenapa gatalnya malam terus', 'night'], ['makanan apa yang harus dipantang', 'food'],
  ['boleh mandi air hangat?', 'bath'], ['aman mandi?', 'bath'], ['minum cetirizine tiap hari bahaya ga buat ginjal', 'daily'], ['saya minum ctm', 'ctm'], ['boleh ga minum ctm terus tiap hari', 'ctm'], ['boleh minum cetirizine tiap hari?', 'daily'], ['obat racikan dari apotek', 'ctm'], ['sakit kepala boleh minum ibuprofen?', 'painkiller'],
  ['saya lagi hamil', 'pregnant'], ['anak saya biduran', 'child'], ['alergi dingin?', 'cold'], ['apa karena stres', 'stress'], ['kapan harus ke dokter', 'doctor'], ['suntik biduran itu apa', 'injection'],
  ['kalau lupa minum obat gimana', 'missed'], ['kalau kena debu gimana', 'dust'], ['apa karena bulu kucing', 'dust'], ['I forgot my tablet', 'missed'], ['is it contagious', 'contagious'], ['can I take a shower', 'bath'], ['I am pregnant', 'pregnant'], ['which foods to avoid', 'food']]) {
  const found = findAnswer(typed);
  check('typed question finds its answer: ' + typed, found && found.id === id, found && found.id);
}
check('a typed line that is no question finds nothing', findAnswer('terima kasih ya') === null && findAnswer('halo') === null);
const allNo = Object.fromEntries(SORTER.map((item) => [item.id, false]));
check('sorter: all no, chronic', sortResult(allNo, true).none === SORTER_NONE.chronic && sortResult(allNo, true).done);
check('sorter: all no, new', sortResult(allNo, false).none === SORTER_NONE.acute);
check('sorter: a yes is a suspect', sortResult({ ...allNo, cold: true }, true).suspects.map((item) => item.id).join() === 'cold' && sortResult({ ...allNo, cold: true }, true).none === null);
check('sorter: not done', !sortResult({ cold: true }, true).done);
check('the guide as one text holds every answer', FAQ.every((item) => guideText('id').includes(item.a.id) && guideText('en').includes(item.a.en)));
// G6: no text of the bot or the guide names a dose or tells anyone to raise one.
const DOSE = /\d+\s*mg\b|naikkan dosis|tambah(kan)? dosis|menaikkan dosis|increase (the|your) dose|double (the|your) dose|minum (2|3|4|dua|tiga|empat) tablet|take (2|3|4|two|three|four) tablets/i;
for (const file of ['../src/words.js', '../../js/guide.js']) check('no dose advice in ' + file, !DOSE.test(read(file)), (DOSE.exec(read(file)) || [''])[0]);
check('the factors are the app\'s', FACTORS.every((factor) => FACTOR_IDS.includes(factor.id)) && FACTORS.length === FACTOR_IDS.length);
check('the same words in both languages', Object.keys(WORDS.id).sort().join() === Object.keys(WORDS.en).sort().join());
check('menu, scales', MENU.length === 7 && WHEALS.id.length === 4 && ITCH.en.length === 4);

// ---- The flows, on both stores -------------------------------------------------------------------------
const INDONESIAN = /\b(bentol|gatal|obat|hari ini|dokter|tidak|sudah|minum|pemicu|kemarin|catat)\b/i;
const callbackBytes = (button) => new TextEncoder().encode(button.callback_data || '').length;

async function flows(kind, makeStore) {
  const name = (text) => kind + ': ' + text;
  const w = world({ store: await makeStore(), ai: async () => 'Biduran bisa kambuh saat cuaca berubah. Tanyakan ke dokter kalau terus berulang.' });

  // The first questions: taps only (G4).
  await w.type('/start');
  check(name('start: the welcome, two buttons'), w.last().includes('Saya Reda') && w.last().includes('112') && w.lastButtons().length === 2);
  await w.tap('go');
  check(name('start: asks how to call them'), w.last() === WORDS.id.askCall && w.lastButtons().length === 4);
  await w.tap('Bapak');
  check(name('start: asks how long, by name'), w.last().includes('Baik, Pak.') && w.lastButtons().length === 4);
  await w.tap('Lebih dari 6 minggu');
  check(name('start: says what chronic means'), w.texts().some((text) => text.includes('bukan salah Bapak')));
  check(name('start: asks the time there, with the clock of three zones'), w.last().includes('jam berapa') && w.lastButtons()[0].text.startsWith('19.47 (WIB') && w.lastButtons()[1].text.startsWith('20.47 (WITA') && w.lastButtons().length === 4);
  await w.tap('WIB');
  check(name('start: asks the medicine'), w.last() === WORDS.id.askDrug && w.lastButtons().length === 5);
  await w.tap('Cetirizine');
  check(name('start: asks the medicine time'), w.last() === WORDS.id.askMed && w.lastButtons().length === 5);
  await w.tap('Malam 20.00');
  check(name('start: asks the daily question time'), w.last() === WORDS.id.askCheck);
  const beforeReady = w.mark();
  await w.tap('Malam 20.00');
  const ready = w.texts(beforeReady);
  check(name('start: ready, with both times'), ready[0].includes('Siap') && ready[0].includes('Pengingat obat: 20.00') && ready[0].includes('Pertanyaan harian: 20.00'));
  check(name('start: the buttons at the bottom come with it'), w.state.sent[beforeReady].body.reply_markup.keyboard.length === 4 && w.state.sent[beforeReady].body.reply_markup.is_persistent === true);
  check(name('start: the first record is asked at once'), w.last().includes('Kita mulai dengan catatan pertama') && w.last().includes('Catatan hari ini') && w.lastButtons().length === 4);
  const person = await w.store.person(1);
  check(name('start: kept'), person.ready === 1 && person.call === 'pak' && person.since === 'chronic' && person.tz === 420 && person.drug === 'Cetirizine' && person.check_at === 1200 && person.step === '');
  const alarms = await w.store.alarms(1);
  check(name('start: two alarms at 13.00 UTC'), alarms.length === 2 && alarms.every((alarm) => alarm.utc_min === 780), JSON.stringify(alarms));
  check(name('start: nothing had to be typed but /start'), w.state.sent.every((one) => one.method !== 'sendMessage' || !/Ketik/.test(one.body.text)));

  // Two taps and the day is saved (G3).
  await w.tap('Sedikit (kurang dari 20)');
  check(name('record: the itch question takes the place of the wheal question'), w.state.sent[w.state.sent.length - 1].method === 'editMessageText' && w.last().includes('Bentol: 🟡 Sedikit') && w.last().includes('Seberapa gatal?'));
  await w.tap('Mengganggu, tapi masih');
  const dayOne = await w.store.day(1, '2026-12-07');
  check(name('record: saved after two taps'), dayOne.wheals === 1 && dayOne.itch === 2);
  check(name('record: says saved, and offers more'), w.last().includes('Tersimpan') && w.last().includes('Hari yang sedang') && w.lastButtons().length === 3);
  await w.tap('Ada bengkak');
  check(name('record: swelling asks about the throat'), w.last() === WORDS.id.askThroat && w.lastButtons().length === 2);
  await w.tap('Tidak, hanya');
  check(name('record: swelling kept, the offer stays without it'), (await w.store.day(1, '2026-12-07')).angio === 1 && w.last().includes('1 sampai 3 hari') && w.lastButtons().length === 2);
  await w.tap('Catat apa yang terjadi');
  check(name('record: fifteen things to tick, two buttons under them'), w.lastButtons().length === 17 && w.last() === WORDS.id.askFactors);
  await w.tap('Stres');
  await w.tap('Kurang tidur');
  check(name('record: a tick shows'), w.lastButtons().filter((button) => button.text.startsWith('✅')).length === 2);
  await w.tap('✅ Stres');
  await w.tap('Stres');
  check(name('record: ticks kept'), (await w.store.day(1, '2026-12-07')).factors === 'poor-sleep,stress');
  await w.tap('Tulis makanan');
  check(name('record: food is asked for'), w.last() === WORDS.id.askFood);
  await w.type('Udang, jamu <pegal>');
  check(name('record: food kept, what was typed is escaped, the ticks come back'), (await w.store.day(1, '2026-12-07')).foods === 'Udang, jamu <pegal>' && w.state.sent[w.state.sent.length - 1].body.text.includes('jamu &lt;pegal&gt;') && w.lastButtons().length === 17);
  const beforeWeek = w.mark();
  await w.tap('Selesai');
  const week = w.texts(beforeWeek);
  check(name('record: what was noted, then the week'), week[0].includes('Kurang tidur, Stres, Udang') && week[1].includes('7 hari terakhir: ⬜⬜⬜⬜⬜⬜🟧') && week[1].includes('1 dari 7 hari tercatat'));
  check(name('record: yesterday is offered'), w.lastButtons().length === 1 && w.lastButtons()[0].callback_data === 'cy');
  await w.tap('cy');
  check(name('record: yesterday is asked by name'), w.last().includes('Catatan kemarin'));
  await w.tap('Tidak ada bentol');
  await w.tap('Tidak gatal');
  check(name('record: yesterday saved, a free day'), (await w.store.day(1, '2026-12-06')).itch === 0 && w.last().includes('Bebas bentol dan gatal'));
  await w.tap('Cukup');
  check(name('record: the week has two days'), w.last().includes('⬜⬜⬜⬜⬜🟩🟧') && w.last().includes('2 dari 7'));

  // Danger first, whatever the bot was asking (G5).
  await w.tap('zn:x');
  check(name('danger: the bot waits for a time'), (await w.store.person(1)).step !== '');
  await w.type('aduh lidah saya bengkak');
  check(name('danger: the card comes first'), w.last().includes('112') && w.last().includes('IGD') && w.last().includes('Jangan menyetir'));
  check(name('danger: what the bot waited for is dropped'), (await w.store.person(1)).step === '');
  for (const words of DANGER_SAID) {
    await w.type(words);
    check(name('danger answered: ' + words), w.last().includes('112'));
  }
  await w.tap('Ada bengkak').catch(() => null);

  // The clock: reminders once, at the minute, and not twice.
  const beforeFirst = w.mark();
  await w.until(20, 0);
  check(name('clock: the first evening brings the tablet only (the day is recorded already)'), w.texts(beforeFirst).length === 1 && w.last().includes('Pak, waktunya minum obat biduran (Cetirizine)'), JSON.stringify(w.texts(beforeFirst)));
  const beforeNight = w.mark();
  await w.until(20, 0);
  const night = w.texts(beforeNight);
  check(name('clock: the tablet and the question at 20.00, the day after'), night.length === 2 && night.some((text) => text.includes('Pak, waktunya minum obat biduran (Cetirizine)')) && night.some((text) => text.includes('Pak, bagaimana bidurannya hari ini?') && text.includes('seberapa banyak bentolnya')), JSON.stringify(night));
  check(name('clock: said on the next day'), localDay(w.state.sent[beforeNight].at, 420) === '2026-12-08');
  const beforeAgain = w.mark();
  await w.tick();
  w.advance(5);
  await w.tick();
  check(name('clock: said once'), w.mark() === beforeAgain);
  await w.tap('30 menit lagi');
  check(name('clock: snooze says so'), w.last() === WORDS.id.medSnoozeSaid);
  const beforeSnooze = w.mark();
  await w.until(20, 35);
  check(name('clock: the tablet again after 30 minutes'), w.texts(beforeSnooze).length === 1 && w.last().includes('waktunya minum obat'), JSON.stringify(w.texts(beforeSnooze)));
  await w.tap('Sudah minum');
  check(name('clock: taken is kept'), (await w.store.day(1, '2026-12-08')).doses === 1 && w.last() === WORDS.id.medTookSaid.replace(/<[^>]+>/g, ''));
  const beforeQuiet = w.mark();
  await w.until(21, 30);
  check(name('clock: the snooze rings once'), w.mark() === beforeQuiet);
  await w.tap('Banyak (lebih dari 50');
  await w.tap('Sangat gatal');
  check(name('clock: the evening question is answered in two taps'), (await w.store.day(1, '2026-12-08')).wheals === 3 && (await w.store.person(1)).missed === 0 && w.last().includes('Hari yang berat'));
  await w.tap('Cukup');

  // A logged day is not asked about again.
  await w.until(19, 0);
  await w.type('📝 Catat hari ini');
  await w.tap('Sedang (20 sampai 50)');
  await w.tap('Sedikit, tidak mengganggu');
  await w.tap('Cukup');
  const beforeLogged = w.mark();
  await w.until(20, 30);
  check(name('clock: a day already recorded gets the tablet only'), w.texts(beforeLogged).length === 1 && w.last().includes('minum obat'), JSON.stringify(w.texts(beforeLogged)));
  await w.tap('Lewati hari ini');
  check(name('clock: skipped says so'), w.last() === WORDS.id.medSkipSaid);

  // A week of silence: gentle on the fourth evening, then it stops and says how to start again.
  await w.tap('em:r').catch(() => w.type('💊 Obat & pengingat'));
  await w.type('💊 Obat & pengingat');
  await w.tap('Ubah jam pengingat obat');
  await w.tap('Tidak usah diingatkan');
  check(name('settings: the tablet reminder is off'), w.last() === WORDS.id.remindOff && (await w.store.alarms(1)).every((alarm) => alarm.kind === 'check'));
  const evenings = [];
  for (let evening = 0; evening < SILENT_DAYS + 2; evening += 1) {
    const before = w.mark();
    await w.until(20, 0);
    w.advance(5);
    evenings.push(w.texts(before).join(' | '));
  }
  check(name('silence: asked on seven evenings'), evenings.slice(0, SILENT_DAYS).every((text) => text.includes('bagaimana bidurannya')), JSON.stringify(evenings));
  check(name('silence: gentle on the fourth'), evenings[3].includes('Tidak apa-apa kalau beberapa hari terlewat') && !evenings[2].includes('Tidak apa-apa'));
  check(name('silence: then it stops, and says how to start again'), evenings[SILENT_DAYS].includes('Saya berhenti menanyakan dulu') && evenings[SILENT_DAYS].includes('Catat hari ini') && evenings[SILENT_DAYS + 1] === '');
  check(name('silence: kept'), (await w.store.person(1)).asleep === 1 && (await w.store.alarms(1)).length === 0);
  await w.type('/catat');
  await w.tap('Sedikit (kurang dari 20)');
  await w.tap('Tidak gatal');
  check(name('silence: a record wakes the question up'), w.last().includes('Saya akan menanyakan lagi tiap hari jam 20.00') && (await w.store.person(1)).asleep === 0 && (await w.store.alarms(1)).length === 1);
  await w.tap('Cukup');

  // The sorter.
  await w.type('🔎 Cari pemicu');
  check(name('sorter: the intro, two ways in'), w.last().includes('itu jarang') && w.lastButtons().length === 2);
  await w.tap('Mulai 7 pertanyaan');
  check(name('sorter: question 1 of 7'), w.last().startsWith('Pertanyaan 1 dari 7') && w.lastButtons().map((button) => button.text).join() === 'Ya,Tidak');
  for (let index = 0; index < SORTER.length; index += 1) await w.tap(SORTER[index].id === 'cold' || SORTER[index].id === 'painkiller' ? 'Ya' : 'Tidak');
  check(name('sorter: the result names the two suspects, and says no allergy shows'), w.last().includes('Biduran karena dingin') && w.last().includes('Obat nyeri bisa memperparah') && w.last().includes('Alergi makanan atau obat tidak tampak') && w.last().includes('bukan diagnosis') && w.last().includes('#/tests'));
  await w.tap('s0');
  for (let index = 0; index < SORTER.length; index += 1) await w.tap('Tidak');
  check(name('sorter: all no says it is not an allergy and not their fault'), w.last().includes('bukan alergi makanan') && w.last().includes('bukan salah siapa pun'));

  // The questions.
  await w.type('❓ Tanya');
  check(name('ask: every question is a button'), w.lastButtons().length === FAQ.length && FAQ.length === 16);
  await w.tap('Apakah biduran menular?');
  check(name('ask: the answer with its source'), w.last().includes('Tidak. Biduran tidak menular') && w.last().includes('Sumber: Alodokter'));
  await w.type('boleh mandi ga ya');
  check(name('ask: a typed question is answered'), w.last().includes('Bolehkah mandi?') && w.last().includes('jangan air panas'));
  await w.type('gatal banget nih');
  check(name('ask: itching brings what to do now'), w.last().includes('Kompres dingin') && w.last().includes('BAHAYA'));
  await w.type('kenapa kalau cuaca berubah kambuh');
  check(name('ask: an unmatched question is answered from the guide by the model, and says so'), w.last().includes('cuaca berubah') && w.last().includes('Jawaban otomatis') && w.state.questions === 1);
  w.state.ai = async () => 'Minum 2 tablet cetirizine 10 mg sekaligus.';
  await w.type('berapa dosis yang pas');
  check(name('ask: a model answer that names a dose is dropped'), w.last().startsWith(WORDS.id.notUnderstood) && w.lastButtons().length === FAQ.length);
  w.state.ai = async () => 'Jawaban.';
  for (let asked = 0; asked < AI_A_DAY + 3; asked += 1) await w.type('pertanyaan aneh nomor ' + asked);
  check(name('ask: the model is asked a few times a day at most'), w.state.questions === AI_A_DAY, w.state.questions);
  check(name('ask: after that, the questions are shown, never a dead end'), w.last().startsWith(WORDS.id.notUnderstood) && w.lastButtons().length === FAQ.length);

  // A photo, and the question a day later.
  await w.until(10, 0);
  await w.photo();
  check(name('photo: kept'), w.last().includes('Foto disimpan') && (await w.store.photos(1, 5)).length === 1);
  const beforePhoto = w.mark();
  await w.until(9, 55);
  check(name('photo: not asked before a day has passed'), !w.texts(beforePhoto).some((text) => text.includes('foto bentol')));
  await w.until(10, 5);
  check(name('photo: asked a day later'), w.texts(beforePhoto).filter((text) => text.includes('Bapak mengirim foto bentol')).length === 1);
  await w.tap('Masih ada di tempat yang sama');
  check(name('photo: a wheal that stays is for the doctor'), w.last().includes('lebih dari 24 jam') && (await w.store.photos(1, 5))[0].gone === 0);
  const beforeAsked = w.mark();
  await w.until(12, 0);
  check(name('photo: asked once'), !w.texts(beforeAsked).some((text) => text.includes('foto bentol')));

  // The doctor's summary.
  await w.type('📄 Untuk dokter');
  const summary = w.last();
  check(name('doctor: the head, the range, how long, the medicine'), summary.includes('Ringkasan biduran untuk dokter') && summary.includes('Lama biduran: lebih dari 6 minggu') && summary.includes('Obat: Cetirizine; tercatat diminum 1 dari'));
  check(name('doctor: the calendar of four weeks'), (summary.match(/^[⬜🟩🟨🟧🟥]{7,}$/gmu) || []).length === 4, summary);
  check(name('doctor: swelling, the sorter, the food, the photo, the questions'), summary.includes('angioedema): 1') && summary.includes('tidak ada pemicu fisik atau alergi yang jelas') && summary.includes('udang') && summary.includes('Foto bentol: 1') && summary.includes('Tunjukkan layar ini ke dokter'));
  check(name('doctor: fits one message'), w.state.sent[w.state.sent.length - 1].body.text.length < 3500);
  await w.tap('Kirim foto-foto saya');
  check(name('doctor: the photos come back'), w.state.sent[w.state.sent.length - 1].method === 'sendPhoto' && w.state.sent[w.state.sent.length - 1].body.photo.startsWith('photo-'));

  // Medicine and reminders.
  await w.type('/obat');
  check(name('settings: the card'), w.last().includes('Obat: Cetirizine') && w.last().includes('Pengingat obat: tidak ada') && w.last().includes('Pertanyaan harian: 20.00'));
  await w.tap('Ubah jam pengingat obat');
  await w.tap('Jam lain');
  await w.type('besok aja');
  check(name('settings: a time that cannot be read is asked again'), w.last() === WORDS.id.timeNotRead);
  await w.type('jam 6 pagi');
  check(name('settings: a typed time is taken'), w.last() === 'Baik, jam 06.00.' && (await w.store.alarms(1)).some((alarm) => alarm.kind === 'med' && alarm.utc_min === 1380));
  await w.type('/obat');
  await w.tap('Tambah satu jam');
  await w.tap('Malam 20.00');
  await w.type('/obat');
  check(name('settings: two tablet times'), w.last().includes('Pengingat obat: 06.00, 20.00'));
  await w.tap('Sudah minum obat hari ini');
  check(name('settings: taken today'), w.last().includes('obat diminum hari ini'));
  await w.type('/obat');
  await w.tap('Ganti nama obat');
  await w.tap('CTM');
  await w.type('/dokter');
  check(name('doctor: someone on CTM gets the question about a non-drowsy tablet'), w.last().includes('Obat saya CTM. Adakah obat biduran yang tidak bikin kantuk'));
  check(name('settings: CTM gets its note'), w.texts().some((text) => text.includes('CTM bikin kantuk')) && (await w.store.person(1)).drug === 'CTM');
  await w.type('/obat');
  await w.tap('Hentikan semua pengingat');
  const beforePaused = w.mark();
  await w.until(20, 10);
  check(name('settings: paused is silent'), w.last() === WORDS.id.pausedSaid && w.mark() === beforePaused);
  await w.type('/obat');
  await w.tap('Nyalakan pengingat lagi');
  check(name('settings: on again'), w.last() === WORDS.id.resumedSaid && (await w.store.person(1)).paused === 0);
  await w.type('/privasi');
  check(name('privacy: says what is kept and how to delete'), w.last().includes('Nama dan nomor telepon tidak disimpan') && w.last().includes('Hapus data saya'));

  // English.
  await w.type('/english');
  check(name('english: the menu changes'), w.last() === 'I am here. Tap one of the buttons below.' && w.state.sent[w.state.sent.length - 1].body.reply_markup.keyboard[0][0].text === '📝 Log today');
  const beforeEnglish = w.mark();
  await w.type('📝 Log today');
  await w.tap('A few (fewer than 20)');
  await w.tap('No itch');
  await w.tap('That is all');
  await w.type('🔎 Find my trigger');
  await w.tap('Patterns from my record');
  await w.type('📄 For my doctor');
  await w.type('❓ Ask');
  await w.tap('Is it contagious?');
  await w.type('😣 Itching now');
  await w.type('💊 Medicine & reminders');
  await w.type('I cannot breathe');
  const english = w.texts(beforeEnglish).join('\n');
  check(name('english: no Indonesian word in the answers'), !INDONESIAN.test(english.replace(/Ganti ke Bahasa Indonesia|🇮🇩 Bahasa Indonesia|udang, jamu <pegal>|CTM/gi, '')), (INDONESIAN.exec(english) || [''])[0]);
  check(name('english: danger'), w.last().includes('Do not drive yourself'));
  await w.type('/bahasa');
  check(name('bahasa: back'), w.last().startsWith('Saya di sini, Pak.'));

  // Every message is short, every button fits (the summary and the long answers are the longest).
  const longest = w.state.sent.filter((one) => one.body.text).reduce((most, one) => Math.max(most, one.body.text.length), 0);
  check(name('every message fits one screenful of Telegram'), longest <= 3500, longest);
  const buttons = w.state.sent.flatMap((one) => w.buttonsOf(one.body));
  check(name('every button\'s data fits Telegram (64 bytes)'), buttons.every((button) => callbackBytes(button) <= 64));
  check(name('every message is HTML Telegram takes: only <b>'), w.state.sent.filter((one) => one.body.text).every((one) => !/<(?!\/?b>)/.test(one.body.text.replace(/&lt;/g, ''))));

  // Privacy: delete removes every row (G7).
  check(name('delete: there is something to delete'), w.store.rowsOf(1) > 5);
  await w.type('/hapus');
  check(name('delete: asks first'), w.last().includes('tidak bisa dikembalikan') && w.lastButtons().length === 2);
  await w.tap('Batal');
  check(name('delete: cancel keeps all'), w.last() === WORDS.id.kept && w.store.rowsOf(1) > 5);
  await w.type('/hapus');
  await w.tap('Ya, hapus semua');
  check(name('delete: every row of the chat is gone'), w.store.rowsOf(1) === 0 && w.last().includes('Semua data sudah dihapus') && w.state.sent[w.state.sent.length - 1].body.reply_markup.remove_keyboard === true);
}

await flows('memory', async () => memoryStore());
await flows('sqlite', sqliteStore);

// ---- Smaller flows (memory) ----------------------------------------------------------------------------
{
  // English from the phone's language; no medicine; another zone typed; no reminders.
  const w = world({ lang: 'en' });
  await w.type('/start');
  check('en start: welcome in English', w.last().includes('I am Reda') && w.lastButtons()[1].text === '🇮🇩 Bahasa Indonesia');
  await w.tap('go');
  check('en start: no question about how to call them', w.last() === 'How long have the hives been coming and going?');
  await w.tap('A few days');
  check('en start: new hives', w.texts().some((text) => text.includes('usually go away by themselves')));
  await w.tap('Another time');
  await w.type('1.47 pm');
  check('en start: the zone from a typed clock', (await w.store.person(1)).tz === 60 && w.last() === 'Which hives medicine do you take now?', (await w.store.person(1)).tz);
  await w.tap('None yet');
  check('en start: no medicine skips the tablet time', w.texts().slice(-2)[0].includes('non-drowsy hives tablet') && w.last().startsWith('Every day I ask'));
  await w.tap('Do not ask me');
  check('en start: ready without reminders', w.texts().some((text) => text.includes('No reminders.')) && (await w.store.alarms(1)).length === 0 && (await w.store.person(1)).ready === 1);
  await w.tap('Many (more than 50');
  await w.tap('Very itchy');
  await w.tap('My lips or eyelids');
  await w.tap('YES');
  check('en record: a swollen throat is the emergency card', w.last().includes('This may be an emergency') && (await w.store.day(1, '2026-12-07')).angio === 1);
}
{
  // Another medicine, typed; skipping; language switched before the start; a sticker.
  const w = world();
  await w.type('halo');
  check('first words that are not /start bring the welcome', w.last().includes('Saya Reda'));
  await w.tap('🇬🇧 English');
  check('language before the start', w.last().includes('I am Reda'));
  await w.tap('🇮🇩 Bahasa Indonesia');
  await w.tap('go');
  await w.tap('Tidak usah');
  check('no name: kamu', w.last() === 'Baik. Sudah berapa lama bidurannya hilang-timbul?');
  await w.tap('Kurang dari 6 minggu');
  await w.tap('WITA');
  await w.tap('Obat lain');
  check('another medicine: asked by name, with a way past', w.last() === WORDS.id.askDrugName && w.lastButtons()[0].text === 'Lewati');
  await w.type('Incidal  OD');
  check('another medicine: kept', (await w.store.person(1)).drug === 'Incidal OD' && w.last() === WORDS.id.askMed);
  await w.tap('Pagi 07.00');
  await w.tap('Jam lain');
  await w.type('setengah 9 malam');
  check('times kept in WITA', (await w.store.alarms(1)).map((alarm) => alarm.kind + alarm.utc_min).join() === 'check' + (1230 - 480) + ',med' + (1440 + 420 - 480) % 1440, JSON.stringify(await w.store.alarms(1)));
  await handleSticker(w);
  check('a sticker brings the home line', w.last().includes('Ketuk salah satu tombol'));
  await w.group('/start');
  check('a group is sent to the private chat', w.state.sent[w.state.sent.length - 1].body.chat_id === -500 && w.last().includes('chat pribadi'));
  const beforeGroup = w.mark();
  await w.group('sesak');
  check('group talk is not read', w.mark() === beforeGroup);
}
async function handleSticker(w) {
  const { handle } = await import('../src/bot.js');
  await handle({ message: { message_id: 1, chat: { id: 1, type: 'private' }, from: { id: 1, language_code: 'id' }, sticker: { file_id: 'x' } } }, w.tools());
}
{
  // Patterns from a made-up month: stress days are hard days.
  const w = world();
  await w.store.savePerson(1, { ready: 1, since: 'chronic', call: 'bu', created: 1 });
  for (let back = 0; back < 16; back += 1) {
    const day = new Date(Date.UTC(2026, 11, 7) - back * 86400000).toISOString().slice(0, 10);
    const stress = back % 3 === 0;
    await w.store.saveDay(1, day, { wheals: stress ? 3 : 1, itch: stress ? 2 : 0, factors: stress ? 'stress' : back % 3 === 2 ? 'seafood' : '', doses: back < 10 ? 1 : 0 });
  }
  await w.type('/pemicu');
  await w.tap('Pola dari catatan saya');
  check('patterns: stress is a suspect, with both averages', w.last().includes('⚠️ Stres: pada 6 hari dengan ini, skor rata-rata 5,0 dari 6; tanpa ini 1,0.'), w.last());
  check('patterns: seafood shows no difference', w.last().includes('✅ Seafood: tidak terlihat bedanya'));
  check('patterns: a pattern is not proof', w.last().includes('bukan bukti'));
  await w.type('/dokter');
  check('doctor: a full week has its score and band', w.last().includes('7 hari terakhir: UAS7 19 dari 42 (aktif sedang)') && w.last().includes('Pola dari catatan: Stres (5,0 / 1,0)'), w.last());
  check('doctor: tablets taken', w.last().includes('tercatat diminum 10 dari 16 hari'));
  await w.type('/catat');
  await w.tap('Banyak');
  await w.tap('Sangat gatal');
  await w.tap('Cukup');
  check('record: a full week says the score in plain words, and whose decision the next step is', w.last().includes('dari 42') && w.last().includes('Itu keputusan dokter'), w.last());
  const fresh = world();
  await fresh.store.savePerson(1, { ready: 1 });
  await fresh.type('/pemicu');
  await fresh.tap('pt');
  check('patterns: too few days says how many are needed', fresh.last().includes('Baru 0 hari tercatat'));
  await fresh.type('/dokter');
  check('doctor: an empty record says how to fill it', fresh.last().includes('Belum ada hari yang dicatat'));
}
{
  // Five of seven days: an estimate, said as one. And someone on CTM can say the medicine was changed.
  const w = world();
  await w.store.savePerson(1, { ready: 1, drug: 'CTM', since: 'chronic' });
  for (const back of [1, 2, 4, 5]) await w.store.saveDay(1, new Date(Date.UTC(2026, 11, 7) - back * 86400000).toISOString().slice(0, 10), { wheals: 2, itch: 2 });
  await w.type('/catat');
  await w.tap('Sedang (20 sampai 50)');
  await w.tap('Mengganggu, tapi masih');
  await w.tap('Cukup');
  check('record: five of seven days get an estimate, said as an estimate', w.last().includes('5 dari 7 hari tercatat') && w.last().includes('rata-rata 4,0 dari 6 per hari: kira-kira aktif berat') && w.last().includes('Ini perkiraan'), w.last());
  await w.store.setAlarm(1, 'med', 780);
  await w.until(20, 0);
  check('clock: a reminder for CTM has a button for a changed medicine', w.lastButtons().some((button) => button.text.includes('Obatnya sudah diganti')) && w.lastButtons().length === 4);
  await w.tap('Obatnya sudah diganti');
  check('clock: that button asks which medicine it is now', w.last() === WORDS.id.askDrug);
  await w.tap('Loratadine');
  check('clock: the new medicine is kept', (await w.store.person(1)).drug === 'Loratadine' && w.last().includes('Loratadine'));
}
{
  // Voice: heard words are handled as typed words, danger included.
  const w = world({ hear: async () => ({ ok: true, text: 'saya sesak napas' }) });
  await w.store.savePerson(1, { ready: 1 });
  await w.voice();
  check('voice: says what it heard, then the emergency card', w.texts().slice(-2)[0].includes('Saya dengar: “saya sesak napas”') && w.last().includes('112'));
  const deaf = world();
  await deaf.store.savePerson(1, { ready: 1 });
  await deaf.voice();
  check('voice: without ears it says so and shows the buttons', deaf.last() === WORDS.id.noEars);
  await deaf.photo(1, 'lidah bengkak');
  check('photo: danger words under a photo are read', deaf.last().includes('112'));
}
{
  // Someone who blocked the bot is not written to again; many people at one minute fit the round.
  const w = world({ refuse: (method, body) => (body.chat_id === 7 ? 'Forbidden: bot was blocked by the user' : '') });
  for (let chat = 1; chat <= TICK_ALARMS + 6; chat += 1) {
    await w.store.savePerson(chat, { ready: 1, check_at: 1200 });
    await w.store.setAlarm(chat, 'check', 780);
  }
  await w.until(20, 0);
  check('clock: one round says ' + TICK_ALARMS + ' at most', w.state.sent.length === TICK_ALARMS - 1, w.state.sent.length);
  check('clock: who blocked the bot is paused', (await w.store.person(7)).paused === 1);
  await w.until(20, 5);
  check('clock: the rest are said in the next round', w.state.sent.length === TICK_ALARMS + 5, w.state.sent.length);
}

// ---- The Worker's doors, and the desk behind them ------------------------------------------------------
{
  const calls = [];
  const fetcher = async (address) => {
    calls.push(String(address).replace(/bot[^/]+\//, 'bot<token>/'));
    return new Response(JSON.stringify({ ok: true, result: { username: 'Biduran_Sembuh_Bot', url: 'https://reda-bot.example/tg', message_id: 5 } }), { status: 200 });
  };
  const worker = makeWorker(fetcher);
  const state = await deskState();
  const env = { BOT_TOKEN: 'token', WEBHOOK_SECRET: 'secret-secret-secret' };
  const desk = new (makeDesk(fetcher))(state, env);
  env.DESK = { idFromName: (name) => name, get: () => ({ fetch: (request) => desk.fetch(request) }) };
  const looked0 = () => desk.lastProblem();
  const post = (path, headers, body) => worker.fetch(new Request('https://reda-bot.example' + path, { method: 'POST', headers, body: body || '{}' }), env, null);
  const SECRET = { 'X-Telegram-Bot-Api-Secret-Token': 'secret-secret-secret' };
  check('worker: no secret, no entry', (await post('/tg', {})).status === 403);
  check('worker: a wrong secret, no entry', (await post('/tg', { 'X-Telegram-Bot-Api-Secret-Token': 'secret' })).status === 403);
  check('worker: not set up says so', (await worker.fetch(new Request('https://reda-bot.example/tg', { method: 'POST', body: '{}' }), { DESK: env.DESK }, null)).status === 503);
  check('worker: only posts', (await worker.fetch(new Request('https://reda-bot.example/tg'), env, null)).status === 405);
  check('worker: not JSON', (await post('/tg', SECRET, 'x')).status === 400);
  check('desk: nothing kept before the first update', state.alarmAt() === null);
  const update = (text) => JSON.stringify({ message: { chat: { id: 9, type: 'private' }, from: { id: 9 }, text } });
  const answered = await post('/tg', SECRET, update('/start'));
  check('worker: an update is answered through Telegram', answered.status === 200 && calls.some((address) => address.endsWith('bot<token>/sendMessage')));
  check('desk: the person is kept in its own store', (await desk.store.person(9)).lang === 'id' && (await desk.store.count()).people === 1);
  check('desk: the first update winds the clock to the next 5 minutes', state.alarmAt() > Date.now() && state.alarmAt() - Date.now() <= 300000 && state.alarmAt() % 300000 === 0);
  await desk.store.savePerson(9, { ready: 1 });
  await desk.store.setAlarm(9, 'med', Math.floor((Date.now() % 86400000) / 60000));
  const before = calls.length;
  state.storage.setAlarm(null);
  await desk.alarm();
  check('desk: the alarm says what is due, and sets the next round', calls.length === before + 1 && state.alarmAt() > Date.now());
  const broken = new (makeDesk(async () => { throw new Error('down'); }))(state, env);
  broken.store = { dueAlarms: async () => { throw new Error('store down'); } };
  state.storage.setAlarm(null);
  await broken.alarm();
  check('desk: a round that fails still sets the next one', state.alarmAt() > Date.now());
  check('desk: nothing went wrong so far', looked0() === null);
  // The clock switched off (CLOCK = "off", 20 Dec 2026: the bot was deleted at @BotFather): a round says nothing
  // and sets no next one, and nothing winds it again; on again, the next update winds it.
  const offEnv = { ...env, CLOCK: 'off' };
  const offState = await deskState();
  const offDesk = new (makeDesk(fetcher))(offState, offEnv);
  await offState.storage.setAlarm(Date.now() + 300000);
  const offBefore = calls.length;
  await offDesk.alarm();
  check('desk: with the clock off a round says nothing and sets no next one', offState.alarmAt() === null && calls.length === offBefore);
  await offDesk.fetch(new Request('https://desk/update', { method: 'POST', body: '{}' }));
  check('desk: and an update does not wind it again', offState.alarmAt() === null);
  const onDesk = new (makeDesk(fetcher))(offState, env);
  await onDesk.fetch(new Request('https://desk/update', { method: 'POST', body: '{}' }));
  check('desk: on again, the next update winds it', offState.alarmAt() > Date.now());
  const refusing = new (makeDesk(async () => new Response(JSON.stringify({ ok: false, description: "Bad Request: can't parse entities" }), { status: 400 })))(state, env);
  await refusing.fetch(new Request('https://desk/update', { method: 'POST', body: update('/bahaya') }));
  check('desk: a message Telegram does not take is written down by its kind, without its words', looked0() && looked0().method === 'sendMessage' && looked0().problem.includes("can't parse entities") && !JSON.stringify(looked0()).includes('112'), JSON.stringify(looked0()));
  const bad = await desk.fetch(new Request('https://desk/update', { method: 'POST', body: 'not json' }));
  check('desk: an update it cannot read does not break it', bad.status === 200);
  check('worker: setup needs the key', (await post('/setup', {})).status === 403);
  const set = await post('/setup', { 'X-Setup-Key': 'secret-secret-secret' });
  const setBody = await set.json();
  check('worker: setup tells Telegram the address, the commands and the words', set.status === 200 && setBody.ok && setBody.webhook === 'https://reda-bot.example/tg' && ['setWebhook', 'setMyCommands', 'setMyDescription', 'setMyShortDescription', 'setChatMenuButton', 'setMyProfilePhoto'].every((method) => calls.some((address) => address.endsWith('/' + method))));
  check('worker: setup says when the clock rings next', typeof setBody.clock === 'string' && Date.parse(setBody.clock) > Date.now());
  check('worker: setup hands back no secret', !JSON.stringify(setBody).includes('token') && !JSON.stringify(setBody).includes('secret-secret'));
  const looked = await (await worker.fetch(new Request('https://reda-bot.example/look', { headers: { 'X-Setup-Key': 'secret-secret-secret' } }), env, null)).json();
  check('worker: the look says whether Telegram sends here, and what the desk keeps', looked.ok && looked.here === true && looked.username === 'Biduran_Sembuh_Bot' && looked.desk.people === 1 && typeof looked.desk.alarm === 'string');
  const page = await worker.fetch(new Request('https://reda-bot.example/'), env, null);
  check('worker: the first page', page.status === 200 && (await page.text()).includes('t.me/Biduran_Sembuh_Bot'));
  check('worker: nothing elsewhere', (await worker.fetch(new Request('https://reda-bot.example/x'), env, null)).status === 404);
  check('worker: the bot\'s words fit Telegram (120 and 512 characters)', ['id', 'en'].every((lang) => ABOUT[lang].short.length <= 120 && ABOUT[lang].long.length <= 512), ABOUT.id.short.length + ' ' + ABOUT.en.short.length);
  check('worker: the commands are plain words, and each opens something', ['id', 'en'].every((lang) => COMMANDS[lang].every(([command, words]) => /^[a-z]{2,32}$/.test(command) && words.length >= 3 && words.length <= 256)));
  check('worker: texts compared', sameText('abc', 'abc') && !sameText('abc', 'abd') && !sameText('abc', 'abcd'));
}

// ---- No secret in the files (G7) -----------------------------------------------------------------------
const TOKEN_SHAPE = /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/;
for (const file of ['../src/worker.js', '../src/bot.js', '../src/words.js', '../src/store.js', '../wrangler.toml', '../src/schema.js', './check.mjs', './stand-in.mjs', '../README.md']) {
  let text = '';
  try {
    text = read(file);
  } catch (error) {
    text = '';
  }
  check('no bot token in ' + file, !TOKEN_SHAPE.test(text));
}

console.log((failed.length ? 'FAILED ' + failed.length + ', ' : '') + 'passed ' + passed + ' of ' + (passed + failed.length) + ' checks');
if (failed.length) process.exit(1);
