// Reda's Telegram bot: what it answers. No network and no store of its own: both are handed in (tools),
// so the checks and the made-up week run the same code as the Worker.
//   tools: { store, send(method, body) -> { ok, result, problem }, now, ai(messages) -> text, hear(voice) -> { ok, text } }
// The scoring and the trigger comparison are the app's own (js/logic.js); the guide is shared (js/guide.js).
import { uas7, band, rankFactors } from '../../js/logic.js';
import { FACTOR_IDS, DOCTOR_QUESTIONS } from '../../js/content.js';
import { isDanger, DANGER, RELIEF, SORTER, SORTER_INTRO, SORTER_NOTE, SORTER_NO_ALLERGY, sortResult, FAQ, findAnswer, guideText, SRC } from '../../js/guide.js';
import { ZONES, LATE_MINUTES, localDay, localMinutes, utcMinutes, shiftDay, wrap, toUtc, toLocal, clockText, parseTime, zoneFromClock, dueMinutes } from './clock.js';
import { MED_TIMES } from './store.js';
import { h, address, wordsOf, MENU, menuLabel, WHEALS, ITCH, FACTORS, factorWord, DRUGS, BAND_WORDS } from './words.js';

export const AI_A_DAY = 8;
// One round of the clock may call out 50 times (the free plan): 40 reminders and 5 photo questions fit.
export const TICK_ALARMS = 40;
export const SILENT_DAYS = 7;
const GENTLE_AFTER = 3;
const MONTHS = { id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
const SQUARES = ['🟩', '🟨', '🟨', '🟧', '🟧', '🟥', '🟥'];

const langOf = (person) => (person.lang === 'en' ? 'en' : 'id');
const pick = (text, person) => text[langOf(person)] || text.id;
const btn = (text, data) => ({ text, callback_data: data });
const inline = (rows) => ({ inline_keyboard: rows });
const dayText = (day, person) => Number(day.slice(8)) + ' ' + MONTHS[langOf(person)][Number(day.slice(5, 7)) - 1];
const number = (value, person) => (langOf(person) === 'en' ? value.toFixed(1) : value.toFixed(1).replace('.', ','));
const todayOf = (tools, person) => localDay(tools.now, person.tz);
const stepOf = (person) => {
  try {
    return person.step ? JSON.parse(person.step) : null;
  } catch (error) {
    return null;
  }
};

export function menuOf(person) {
  const lang = langOf(person);
  const label = (index) => ({ text: menuLabel(MENU[index], lang) });
  return { keyboard: [[label(0), label(1)], [label(2), label(3)], [label(4), label(5)], [label(6)]], resize_keyboard: true, is_persistent: true };
}

function say(tools, person, text, markup) {
  return tools.send('sendMessage', { chat_id: person.chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(markup ? { reply_markup: markup } : {}) });
}

function edit(tools, person, messageId, text, markup) {
  return tools.send('editMessageText', { chat_id: person.chat, message_id: messageId, text, parse_mode: 'HTML', disable_web_page_preview: true, ...(markup ? { reply_markup: markup } : {}) });
}

async function update(tools, person, fields) {
  await tools.store.savePerson(person.chat, fields);
  Object.assign(person, fields);
}

// ---- Danger ------------------------------------------------------------------------------------------
export function dangerText(person) {
  return '<b>' + h(pick(DANGER.title, person)) + '</b>\n\n' + pick(DANGER.signs, person).map((sign) => '• ' + h(sign)).join('\n') + '\n\n' + h(pick(DANGER.act, person)) + '\n\n' + h(pick(DANGER.calm, person));
}

// ---- The first questions -------------------------------------------------------------------------------
function welcome(tools, person) {
  const W = wordsOf(person);
  return say(tools, person, W.welcome(), inline([[btn(W.begin, 'go')], [btn(W.otherLang, 'lg:' + (langOf(person) === 'en' ? 'id' : 'en'))]]));
}

function askCall(tools, person) {
  const W = wordsOf(person);
  if (W.calls.length < 2) return askSince(tools, person);
  return say(tools, person, W.askCall, inline(W.calls.map(([key, text]) => [btn(text, 'cl:' + key)])));
}

function askSince(tools, person) {
  const W = wordsOf(person);
  return say(tools, person, W.askSince(address(person)), inline(W.sinces.map(([key, text]) => [btn(text, 'du:' + key)])));
}

function askZone(tools, person) {
  const W = wordsOf(person);
  const rows = ZONES.map((zone) => [btn(clockText(localMinutes(tools.now, zone.tz)) + ' (' + zone.name + ': ' + pick(zone.places, person) + ')', 'zn:' + zone.tz)]);
  return say(tools, person, W.askZone(address(person)), inline([...rows, [btn(W.zoneOther, 'zn:x')]]));
}

function askDrug(tools, person, mode) {
  const W = wordsOf(person);
  const rows = DRUGS.map((drug) => [btn(drug.name, 'dr:' + mode + ':' + drug.key)]);
  return say(tools, person, W.askDrug, inline([...rows, [btn(W.drugOther, 'dr:' + mode + ':oth')], [btn(W.drugNone, 'dr:' + mode + ':non')]]));
}

function askMed(tools, person, mode) {
  const W = wordsOf(person);
  const rows = W.medTimes.map(([minute, text]) => [btn(text, 'mt:' + mode + ':' + minute)]);
  return say(tools, person, W.askMed, inline([...rows, [btn(W.timeOther, 'mt:' + mode + ':x')], [btn(W.noRemind, 'mt:' + mode + ':no')]]));
}

function askCheck(tools, person, mode) {
  const W = wordsOf(person);
  const rows = W.checkTimes.map(([minute, text]) => [btn(text, 'ct:' + mode + ':' + minute)]);
  return say(tools, person, W.askCheck, inline([...rows, [btn(W.timeOther, 'ct:' + mode + ':x')], [btn(W.noAsk, 'ct:' + mode + ':no')]]));
}

// An alarm at a local minute. One whose minute has just passed counts as said today: it rings tomorrow.
async function setAlarm(tools, person, kind, minute) {
  const utcMinute = toUtc(minute, person.tz);
  await tools.store.setAlarm(person.chat, kind, utcMinute);
  if (wrap(utcMinutes(tools.now) - utcMinute) <= LATE_MINUTES) {
    await tools.store.markAlarm(person.chat, kind, utcMinute, todayOf(tools, person));
  }
}

async function medTimesText(tools, person) {
  const alarms = await tools.store.alarms(person.chat);
  return alarms.filter((alarm) => alarm.kind === 'med').map((alarm) => toLocal(alarm.utc_min, person.tz)).sort((a, b) => a - b).map(clockText).join(', ');
}

async function finish(tools, person) {
  const W = wordsOf(person);
  const medTimes = await medTimesText(tools, person);
  const lines = [];
  if (medTimes) lines.push(W.readyMed(medTimes));
  if (person.check_at >= 0) lines.push(W.readyCheck(clockText(person.check_at)));
  if (lines.length === 0) lines.push(W.readyNone);
  await update(tools, person, { ready: 1, step: '' });
  await say(tools, person, W.ready(address(person), lines), menuOf(person));
  await askWheals(tools, person, todayOf(tools, person), W.firstCheck);
}

// What comes after a medicine time (mode o: the first questions go on; r, a: settings).
async function afterMed(tools, person, mode, said) {
  if (mode === 'o') {
    if (said) await say(tools, person, said);
    return askCheck(tools, person, 'o');
  }
  return say(tools, person, said, menuOf(person));
}

async function afterCheck(tools, person, mode, said) {
  if (mode === 'o') return finish(tools, person);
  return say(tools, person, said, menuOf(person));
}

async function takeMedTime(tools, person, mode, minute) {
  const W = wordsOf(person);
  if (mode !== 'a') await tools.store.clearAlarms(person.chat, 'med');
  if (minute < 0) return afterMed(tools, person, mode, mode === 'o' ? '' : W.remindOff);
  const have = (await tools.store.alarms(person.chat)).filter((alarm) => alarm.kind === 'med').length;
  if (have >= MED_TIMES) return say(tools, person, W.timeFull, menuOf(person));
  await setAlarm(tools, person, 'med', minute);
  return afterMed(tools, person, mode, mode === 'o' ? '' : W.timeSet(clockText(minute)));
}

async function takeCheckTime(tools, person, mode, minute) {
  const W = wordsOf(person);
  await tools.store.clearAlarms(person.chat, 'check');
  await update(tools, person, { check_at: minute, asleep: 0, missed: 0 });
  if (minute >= 0) await setAlarm(tools, person, 'check', minute);
  return afterCheck(tools, person, mode, minute < 0 ? W.remindOff : W.timeSet(clockText(minute)));
}

// ---- The daily record ----------------------------------------------------------------------------------
const dayWordOf = (tools, person, day) => (day === todayOf(tools, person) ? wordsOf(person).today : day === shiftDay(todayOf(tools, person), -1) ? wordsOf(person).yesterday : dayText(day, person));
const whealRows = (person, day) => WHEALS[langOf(person)].map((text, value) => [btn(text, 'w:' + day + ':' + value)]);
const itchRows = (person, day) => ITCH[langOf(person)].map((text, value) => [btn(text, 'i:' + day + ':' + value)]);

export function askWheals(tools, person, day, lead) {
  const W = wordsOf(person);
  return say(tools, person, (lead ? lead + '\n\n' : '') + W.checkHead(dayWordOf(tools, person, day)) + '\n' + W.askWheals, inline(whealRows(person, day)));
}

function moreRows(person, day, row) {
  const W = wordsOf(person);
  const rows = [];
  if (!row || !row.angio) rows.push([btn(W.moreSwell, 'a:' + day)]);
  rows.push([btn(W.moreFactors, 'f:' + day)], [btn(W.moreDone, 'x:' + day)]);
  return rows;
}

function factorRows(person, day, chosen) {
  const W = wordsOf(person);
  const lang = langOf(person);
  const rows = [];
  for (let index = 0; index < FACTORS.length; index += 2) {
    rows.push(FACTORS.slice(index, index + 2).map((factor, offset) => btn((chosen.includes(factor.id) ? '✅ ' : '') + (lang === 'en' ? factor.en : factor.id_), 't:' + day + ':' + (index + offset))));
  }
  rows.push([btn(W.factorsFood, 'ff:' + day)], [btn(W.factorsDone, 'fd:' + day)]);
  return rows;
}

const factorsOf = (row) => (row && row.factors ? row.factors.split(',').filter(Boolean) : []);

// The days of a person as the app's logic reads them: { 'YYYY-MM-DD': { wheals, itch, factors, foods, doses } }.
export async function entriesOf(tools, person, days) {
  const rows = await tools.store.days(person.chat, shiftDay(todayOf(tools, person), -(days - 1)));
  const entries = {};
  for (const row of rows) {
    entries[row.day] = { wheals: row.wheals, itch: row.itch, angio: row.angio, factors: factorsOf(row), foods: row.foods || '', doses: row.doses };
  }
  return entries;
}

const squareOf = (score) => (score === null || score === undefined ? '⬜' : SQUARES[score]);

async function weekly(tools, person, day) {
  const W = wordsOf(person);
  const today = todayOf(tools, person);
  const entries = await entriesOf(tools, person, 8);
  const week = uas7(entries, today);
  const lines = [W.week(week.days.map((one) => squareOf(one.score)).join(''))];
  if (week.complete) {
    const now = band(week.sum).id;
    lines.push(W.weekScore(week.sum, pick(BAND_WORDS[now], person)), now === 'free' || now === 'well' ? W.adviceGood : now === 'mild' ? W.adviceMild : W.adviceBad);
  } else {
    lines.push(W.weekCount(week.logged));
    // Four to six days: an estimate from the days that are there, said as an estimate.
    if (week.logged >= 4) {
      const mean = week.sum / week.logged;
      lines.push(W.weekGuess(number(mean, person), pick(BAND_WORDS[band(Math.round(mean * 7)).id], person)));
    }
  }
  const yesterday = shiftDay(today, -1);
  const offer = day === today && !(entries[yesterday] && entries[yesterday].wheals !== null && entries[yesterday].wheals !== undefined) ? inline([[btn(W.alsoYesterday, 'cy')]]) : menuOf(person);
  return say(tools, person, lines.join('\n'), offer);
}

// ---- Itch now, the sorter, patterns, questions ---------------------------------------------------------
function itchNow(tools, person) {
  const W = wordsOf(person);
  const steps = pick(RELIEF.steps, person).map((step, index) => index + 1 + '. ' + h(step));
  return say(tools, person, '<b>' + h(pick(RELIEF.title, person)) + '</b>\n\n' + steps.join('\n') + '\n\n' + h(pick(RELIEF.after, person)) + '\n\n' + W.itchEnd, menuOf(person));
}

function findStart(tools, person) {
  const W = wordsOf(person);
  return say(tools, person, '🔎 ' + h(pick(SORTER_INTRO, person)), inline([[btn(W.findStart, 's0')], [btn(W.findPattern, 'pt')]]));
}

const sortQuestion = (person, index) => wordsOf(person).sortCount(index + 1, SORTER.length) + '\n\n' + h(pick(SORTER[index].q, person));
const sortButtons = (person, index) => inline([[btn(wordsOf(person).yes, 's:' + index + ':y'), btn(wordsOf(person).no, 's:' + index + ':n')]]);
const sortAnswers = (person) => {
  try {
    return person.sort ? JSON.parse(person.sort) : {};
  } catch (error) {
    return {};
  }
};
const isChronic = (person) => person.since === 'chronic' || person.since === 'years';

function sortText(person) {
  const W = wordsOf(person);
  const result = sortResult(sortAnswers(person), isChronic(person));
  const lines = [W.sortHead, ''];
  for (const item of result.suspects) lines.push('• <b>' + h(pick(item.name, person)) + '</b>', h(pick(item.advice, person)), '');
  if (result.none) lines.push(h(pick(result.none, person)), '');
  else if (sortAnswers(person).allergy === false) lines.push('✅ ' + h(pick(SORTER_NO_ALLERGY, person)), '');
  lines.push(h(pick(SORTER_NOTE, person)), '', W.sortTests);
  return lines.join('\n');
}

async function patterns(tools, person) {
  const W = wordsOf(person);
  const entries = await entriesOf(tools, person, 60);
  const logged = Object.values(entries).filter((entry) => entry.wheals !== null && entry.itch !== null).length;
  if (logged < 7) return say(tools, person, W.patternHead + '\n\n' + W.patternFew(logged), menuOf(person));
  const rows = rankFactors(entries, FACTOR_IDS).map((row) => ({ ...row, word: factorWord(row.factorId, langOf(person)), with: row.withMean === null ? '' : number(row.withMean, person), without: row.withoutMean === null ? '' : number(row.withoutMean, person) }));
  if (rows.length === 0) return say(tools, person, W.patternHead + '\n\n' + W.patternNone, menuOf(person));
  const lines = [W.patternHead, ''];
  const suspects = rows.filter((row) => row.verdict === 'suspect').slice(0, 5);
  for (const row of suspects) lines.push(W.patternSuspect(row.word, row, row.lag === 1));
  for (const row of rows.filter((one) => one.verdict === 'maybe').slice(0, 3)) lines.push(W.patternMaybe(row.word, row));
  for (const row of rows.filter((one) => one.verdict === 'no-link').slice(0, 5)) lines.push(W.patternClear(row.word, row));
  const waiting = rows.filter((row) => row.verdict === 'more-data').length;
  if (waiting > 0) lines.push(W.patternWait(waiting));
  if (suspects.length === 0) lines.push('', W.patternNoSuspect);
  lines.push('', W.patternNote);
  return say(tools, person, lines.join('\n'), menuOf(person));
}

const faqButtons = (person) => inline(FAQ.map((item) => [btn(pick(item.q, person), 'q:' + item.id)]));
function askStart(tools, person, lead) {
  return say(tools, person, lead || wordsOf(person).askHead, faqButtons(person));
}

export function answerText(person, item) {
  const W = wordsOf(person);
  return '<b>' + h(pick(item.q, person)) + '</b>\n\n' + h(pick(item.a, person)) + '\n\n' + W.source + ': ' + h(SRC[item.src].label);
}

// A typed question the fixed answers did not match: answered from the guide by a model, a few times a day.
// What comes back is dropped when it names a dose or tells anyone to change one.
const DOSE_TALK = /\d+\s*(mg|tablet|tab|kali sehari|x sehari|times a day)|naikkan dosis|tambah(kan)? dosis|menaikkan dosis|increase (the|your) dose|double (the|your) dose|dua kali lipat/i;
async function modelAnswer(tools, person, question) {
  if (!tools.ai) return '';
  const today = todayOf(tools, person);
  const used = person.ai_day === today ? person.ai_n : 0;
  if (used >= AI_A_DAY) return '';
  const lang = langOf(person);
  const rules = lang === 'en'
    ? 'You are Reda, a kind companion for people with hives (urticaria). Answer ONLY from the GUIDE below, in simple English, in at most 80 words, with no lists. Never name a dose, and never tell anyone to raise, lower, start or stop a medicine: say that is for a doctor or pharmacist. If the guide does not hold the answer, say so in one sentence and suggest asking a doctor or pharmacist. Do not diagnose.'
    : 'Kamu Reda, teman yang ramah untuk penderita biduran (urtikaria). Jawab HANYA dari PANDUAN di bawah, dalam bahasa Indonesia sehari-hari yang sederhana, paling banyak 80 kata, tanpa daftar. Jangan pernah menyebut dosis, dan jangan menyuruh menaikkan, menurunkan, memulai atau menghentikan obat: katakan itu keputusan dokter atau apoteker. Kalau panduan tidak memuat jawabannya, katakan begitu dalam satu kalimat dan sarankan bertanya ke dokter atau apoteker. Jangan mendiagnosis.';
  let answer = '';
  try {
    answer = String((await tools.ai([{ role: 'system', content: rules + '\n\nGUIDE / PANDUAN:\n' + guideText(lang) }, { role: 'user', content: String(question).slice(0, 500) }])) || '').trim();
  } catch (error) {
    answer = '';
  }
  await update(tools, person, { ai_day: today, ai_n: used + 1 });
  if (!answer || DOSE_TALK.test(answer)) return '';
  return answer.slice(0, 900);
}

// ---- Medicine and reminders, privacy -------------------------------------------------------------------
async function medCard(tools, person) {
  const W = wordsOf(person);
  const medTimes = await medTimesText(tools, person);
  const lines = [W.medHead, W.medDrug(person.drug), W.medAt(medTimes), W.checkAt(person.check_at >= 0 ? clockText(person.check_at) : '', person.asleep)];
  if (person.paused) lines.push(W.pausedLine);
  const rows = [[btn(W.btnTook, 'tk')], [btn(W.btnMedTime, 'em:r')]];
  if (medTimes) rows.push([btn(W.btnMedAdd, 'em:a')]);
  rows.push([btn(W.btnCheckTime, 'ec')], [btn(W.btnDrug, 'ed')], [btn(person.paused ? W.btnResume : W.btnPause, person.paused ? 'rs' : 'ps')],
    [btn(W.otherLang, 'lg:' + (langOf(person) === 'en' ? 'id' : 'en'))], [btn(W.btnPrivacy, 'pv'), btn(W.btnDelete, 'dl')]);
  return say(tools, person, lines.join('\n'), inline(rows));
}

async function tookToday(tools, person, day) {
  const row = await tools.store.day(person.chat, day);
  const doses = ((row && row.doses) || 0) + 1;
  await tools.store.saveDay(person.chat, day, { doses });
  return doses;
}

// ---- For the doctor ------------------------------------------------------------------------------------
export async function doctorText(tools, person) {
  const W = wordsOf(person);
  const today = todayOf(tools, person);
  const entries = await entriesOf(tools, person, 28);
  const logged = Object.entries(entries).filter(([, entry]) => entry.wheals !== null && entry.itch !== null);
  if (logged.length === 0) return W.docHead + '\n\n' + W.docEmpty;
  const lines = [W.docHead, W.docRange(dayText(shiftDay(today, -27), person), dayText(today, person)), ''];
  if (person.since) lines.push(W.docSince(W.sinceWords[person.since] || person.since));
  const doseDays = Object.values(entries).filter((entry) => entry.doses !== null && entry.doses !== undefined);
  lines.push(W.docDrug(person.drug, doseDays.filter((entry) => entry.doses > 0).length, logged.length));
  const week = uas7(entries, today);
  lines.push(week.complete ? W.docWeek(week.sum, pick(BAND_WORDS[band(week.sum).id], person)) : W.docWeekPart(week.logged));
  const scores = logged.map(([day, entry]) => ({ day, score: entry.wheals + entry.itch }));
  const worst = scores.reduce((most, one) => (one.score > most.score ? one : most), scores[0]);
  lines.push(W.docMonth(logged.length, number(scores.reduce((sum, one) => sum + one.score, 0) / scores.length, person), worst.score, dayText(worst.day, person)));
  lines.push(W.docSwell(Object.values(entries).filter((entry) => entry.angio).length), '', W.docCalendar);
  for (let weekIndex = 3; weekIndex >= 0; weekIndex -= 1) {
    let strip = '';
    for (let back = weekIndex * 7 + 6; back >= weekIndex * 7; back -= 1) {
      const entry = entries[shiftDay(today, -back)];
      strip += squareOf(entry && entry.wheals !== null && entry.itch !== null ? entry.wheals + entry.itch : null);
    }
    lines.push(strip);
  }
  lines.push(W.docLegend, '');
  const sorted = sortResult(sortAnswers(person), isChronic(person));
  if (sorted.done) lines.push(W.docSort(sorted.suspects.length ? sorted.suspects.map((item) => h(pick(item.name, person))).join('; ') : W.docSortNone));
  const suspects = rankFactors(entries, FACTOR_IDS).filter((row) => row.verdict === 'suspect').slice(0, 4);
  if (suspects.length) lines.push(W.docPattern(suspects.map((row) => h(factorWord(row.factorId, langOf(person))) + ' (' + number(row.withMean, person) + ' / ' + number(row.withoutMean, person) + ')').join('; ')));
  const foods = [...new Set(Object.values(entries).flatMap((entry) => String(entry.foods || '').split(/[,;\n]+/).map((food) => food.trim().toLowerCase()).filter((food) => food.length > 1)))].slice(0, 8);
  if (foods.length) lines.push(W.docFoods(foods.map(h).join(', ')));
  const photos = await tools.store.countPhotos(person.chat);
  if (photos) lines.push(W.docPhotos(photos));
  lines.push('', W.docAsk, ...(person.drug === 'CTM' ? ['• ' + W.docAskCtm] : []), ...DOCTOR_QUESTIONS.slice(0, 3).map((question) => '• ' + h(pick(question, person))), '', W.docShow);
  return lines.join('\n');
}

async function doctor(tools, person) {
  const W = wordsOf(person);
  const photos = await tools.store.countPhotos(person.chat);
  return say(tools, person, await doctorText(tools, person), photos ? inline([[btn(W.docSendPhotos, 'ph')]]) : menuOf(person));
}

// ---- What is typed -------------------------------------------------------------------------------------
const COMMANDS = {
  catat: 'check', log: 'check', gatal: 'itch', itch: 'itch', pemicu: 'find', trigger: 'find', obat: 'med', medicine: 'med', pengingat: 'med',
  dokter: 'doc', doctor: 'doc', tanya: 'ask', ask: 'ask', bahaya: 'danger', danger: 'danger', hapus: 'delete', delete: 'delete', privasi: 'privacy', privacy: 'privacy',
  bahasa: 'lang-id', indonesia: 'lang-id', english: 'lang-en', help: 'home', bantuan: 'home', menu: 'home',
};

async function open(tools, person, key) {
  const W = wordsOf(person);
  switch (key) {
    case 'check':
      return askWheals(tools, person, todayOf(tools, person));
    case 'itch':
      return itchNow(tools, person);
    case 'find':
      return findStart(tools, person);
    case 'med':
      return medCard(tools, person);
    case 'doc':
      return doctor(tools, person);
    case 'ask':
      return askStart(tools, person);
    case 'danger':
      return say(tools, person, dangerText(person), menuOf(person));
    case 'delete':
      return say(tools, person, W.deleteAsk(address(person)), inline([[btn(W.deleteYes, 'dy')], [btn(W.deleteNo, 'dn')]]));
    case 'privacy':
      return say(tools, person, W.privacy, menuOf(person));
    case 'lang-id':
    case 'lang-en':
      await update(tools, person, { lang: key === 'lang-en' ? 'en' : 'id' });
      return person.ready ? say(tools, person, wordsOf(person).home(address(person)), menuOf(person)) : welcome(tools, person);
    default:
      return say(tools, person, W.home(address(person)), menuOf(person));
  }
}

// What the bot was waiting for, typed. -> true when the words were taken.
async function typedStep(tools, person, step, text) {
  const W = wordsOf(person);
  if (step.f === 'zone') {
    const shown = parseTime(text);
    if (shown < 0) {
      await say(tools, person, W.timeNotRead);
      return true;
    }
    await update(tools, person, { tz: zoneFromClock(tools.now, shown), step: '' });
    await askDrug(tools, person, 'o');
    return true;
  }
  if (step.f === 'time') {
    const minute = parseTime(text);
    if (minute < 0) {
      await say(tools, person, W.timeNotRead);
      return true;
    }
    await update(tools, person, { step: '' });
    await (step.kind === 'med' ? takeMedTime(tools, person, step.mode, minute) : takeCheckTime(tools, person, step.mode, minute));
    return true;
  }
  if (step.f === 'drug') {
    const drug = String(text).replace(/\s+/g, ' ').trim().slice(0, 40);
    await update(tools, person, { drug, step: '' });
    await (step.mode === 'o' ? askMed(tools, person, 'o') : say(tools, person, W.drugSaid(drug), menuOf(person)));
    return true;
  }
  if (step.f === 'foods') {
    const foods = String(text).replace(/\s+/g, ' ').trim().slice(0, 200);
    await tools.store.saveDay(person.chat, step.day, { foods });
    await update(tools, person, { step: '' });
    const row = await tools.store.day(person.chat, step.day);
    await say(tools, person, W.foodSaved(foods) + '\n\n' + W.askFactors, inline(factorRows(person, step.day, factorsOf(row))));
    return true;
  }
  return false;
}

async function typed(tools, person, text) {
  const W = wordsOf(person);
  const words = String(text || '').trim();
  if (!words) return null;
  // Danger first, whatever the bot was asking.
  if (isDanger(words)) {
    if (person.step) await update(tools, person, { step: '' });
    return say(tools, person, dangerText(person), person.ready ? menuOf(person) : undefined);
  }
  const command = /^\/([a-z]+)(@\w+)?(\s+(.*))?$/i.exec(words);
  if (command) {
    const name = command[1].toLowerCase();
    if (person.step) await update(tools, person, { step: '' });
    if (name === 'start') return person.ready ? say(tools, person, W.home(address(person)), menuOf(person)) : welcome(tools, person);
    return open(tools, person, COMMANDS[name] || 'home');
  }
  const tapped = MENU.find((item) => words.startsWith(item.mark));
  if (tapped) {
    if (person.step) await update(tools, person, { step: '' });
    return open(tools, person, tapped.key);
  }
  const step = stepOf(person);
  if (step && (await typedStep(tools, person, step, words))) return null;
  if (!person.ready) return welcome(tools, person);
  const item = findAnswer(words);
  if (item) return say(tools, person, answerText(person, item), inline([[btn(W.askMore, 'qa')]]));
  if (/gatal|itch/i.test(words)) return itchNow(tools, person);
  const answer = await modelAnswer(tools, person, words);
  if (answer) return say(tools, person, h(answer) + '\n\n' + W.aiNote, inline([[btn(W.askMore, 'qa')]]));
  return askStart(tools, person, W.notUnderstood);
}

// ---- A tap on a button ---------------------------------------------------------------------------------
async function tapped(tools, person, data, messageId) {
  const W = wordsOf(person);
  const [kind, first, second] = String(data).split(':');
  const today = todayOf(tools, person);
  switch (kind) {
    case 'go':
      return askCall(tools, person);
    case 'lg':
      await update(tools, person, { lang: first === 'en' ? 'en' : 'id' });
      return person.ready ? say(tools, person, wordsOf(person).home(address(person)), menuOf(person)) : welcome(tools, person);
    case 'cl':
      await update(tools, person, { call: first === 'no' ? '' : first });
      return askSince(tools, person);
    case 'du':
      await update(tools, person, { since: first });
      await say(tools, person, first === 'chronic' || first === 'years' ? W.sinceChronic(address(person)) : W.sinceAcute);
      return askZone(tools, person);
    case 'zn':
      if (first === 'x') {
        await update(tools, person, { step: JSON.stringify({ f: 'zone' }) });
        return say(tools, person, W.askZoneTyped);
      }
      await update(tools, person, { tz: Number(first) });
      return askDrug(tools, person, 'o');
    case 'dr': {
      const mode = first;
      if (second === 'oth') {
        await update(tools, person, { step: JSON.stringify({ f: 'drug', mode }) });
        return say(tools, person, W.askDrugName, inline([[btn(W.skip, 'dr:' + mode + ':skip')]]));
      }
      const drug = DRUGS.find((one) => one.key === second);
      await update(tools, person, { drug: drug ? drug.name : second === 'skip' ? person.drug : '', step: '' });
      if (second === 'ctm') await say(tools, person, W.drugCtm);
      if (second === 'non') {
        await say(tools, person, W.drugNoneNote);
        return mode === 'o' ? askCheck(tools, person, 'o') : null;
      }
      return mode === 'o' ? askMed(tools, person, 'o') : say(tools, person, W.drugSaid(person.drug), menuOf(person));
    }
    case 'mt':
    case 'ct': {
      const what = kind === 'mt' ? 'med' : 'check';
      if (second === 'x') {
        await update(tools, person, { step: JSON.stringify({ f: 'time', kind: what, mode: first }) });
        return say(tools, person, W.askTimeTyped);
      }
      const minute = second === 'no' ? -1 : Number(second);
      return what === 'med' ? takeMedTime(tools, person, first, minute) : takeCheckTime(tools, person, first, minute);
    }
    // The daily record: wheals, then itch, in the same message. Two taps and it is saved.
    case 'w': {
      const value = Math.min(3, Math.max(0, Number(second) || 0));
      await tools.store.saveDay(person.chat, first, { wheals: value });
      return edit(tools, person, messageId, W.checkHead(dayWordOf(tools, person, first)) + '\n' + W.whealsWord + ': ' + WHEALS[langOf(person)][value] + '\n\n' + W.askItch, inline(itchRows(person, first)));
    }
    case 'i': {
      const value = Math.min(3, Math.max(0, Number(second) || 0));
      const before = await tools.store.day(person.chat, first);
      if (!before || before.wheals === null || before.wheals === undefined) return askWheals(tools, person, first);
      await tools.store.saveDay(person.chat, first, { itch: value });
      const fields = { seen: tools.now };
      if (person.missed) fields.missed = 0;
      let back = '';
      if (person.asleep && person.check_at >= 0) {
        fields.asleep = 0;
        await setAlarm(tools, person, 'check', person.check_at);
        back = '\n' + W.backAsking(clockText(person.check_at));
      }
      await update(tools, person, fields);
      await edit(tools, person, messageId, W.checkHead(dayWordOf(tools, person, first)) + '\n' + W.whealsWord + ': ' + WHEALS[langOf(person)][before.wheals] + '\n' + W.itchWord + ': ' + ITCH[langOf(person)][value]);
      return say(tools, person, W.saved(before.wheals + value) + back + '\n\n' + W.moreAsk, inline(moreRows(person, first, before)));
    }
    case 'a':
      return edit(tools, person, messageId, W.askThroat, inline([[btn(W.throatNo, 'an:' + first)], [btn(W.throatYes, 'ay:' + first)]]));
    case 'an': {
      await tools.store.saveDay(person.chat, first, { angio: 1 });
      return edit(tools, person, messageId, W.swellSaved + '\n\n' + W.moreAsk, inline(moreRows(person, first, { angio: 1 })));
    }
    case 'ay':
      await tools.store.saveDay(person.chat, first, { angio: 1 });
      return say(tools, person, dangerText(person), menuOf(person));
    case 'f': {
      const row = await tools.store.day(person.chat, first);
      return edit(tools, person, messageId, W.askFactors, inline(factorRows(person, first, factorsOf(row))));
    }
    case 't': {
      const factor = FACTORS[Number(second)];
      if (!factor) return null;
      const chosen = factorsOf(await tools.store.day(person.chat, first));
      const next = chosen.includes(factor.id) ? chosen.filter((one) => one !== factor.id) : [...chosen, factor.id];
      await tools.store.saveDay(person.chat, first, { factors: next.join(',') });
      return tools.send('editMessageReplyMarkup', { chat_id: person.chat, message_id: messageId, reply_markup: inline(factorRows(person, first, next)) });
    }
    case 'ff':
      await update(tools, person, { step: JSON.stringify({ f: 'foods', day: first }) });
      return say(tools, person, W.askFood);
    case 'fd': {
      const row = await tools.store.day(person.chat, first);
      const noted = factorsOf(row).map((one) => factorWord(one, langOf(person)));
      if (row && row.foods) noted.push(row.foods);
      await edit(tools, person, messageId, W.factorsSaved(noted));
      return weekly(tools, person, first);
    }
    case 'x':
      await tools.send('editMessageReplyMarkup', { chat_id: person.chat, message_id: messageId, reply_markup: inline([]) });
      return weekly(tools, person, first);
    case 'cy':
      return askWheals(tools, person, shiftDay(today, -1));
    // Reminders.
    case 'ok':
      await tookToday(tools, person, first || today);
      return edit(tools, person, messageId, W.medTookSaid);
    case 'sn':
      await tools.store.setAlarm(person.chat, 'snooze', wrap(utcMinutes(tools.now) + 30));
      return edit(tools, person, messageId, W.medSnoozeSaid);
    case 'sk':
      return edit(tools, person, messageId, W.medSkipSaid);
    case 'pg':
      await tools.store.markPhoto(person.chat, Number(first), { gone: second === '1' ? 1 : 0 });
      return edit(tools, person, messageId, second === '1' ? W.photoGoneSaid : W.photoStaysSaid);
    // The sorter.
    case 's0':
      await update(tools, person, { sort: '' });
      return say(tools, person, sortQuestion(person, 0), sortButtons(person, 0));
    case 's': {
      const index = Number(first);
      if (!SORTER[index]) return null;
      const answers = { ...sortAnswers(person), [SORTER[index].id]: second === 'y' };
      await update(tools, person, { sort: JSON.stringify(answers) });
      await edit(tools, person, messageId, sortQuestion(person, index) + '\n\n➜ <b>' + (second === 'y' ? W.yes : W.no) + '</b>');
      return index + 1 < SORTER.length ? say(tools, person, sortQuestion(person, index + 1), sortButtons(person, index + 1)) : say(tools, person, sortText(person), menuOf(person));
    }
    case 'pt':
      return patterns(tools, person);
    case 'q': {
      const item = FAQ.find((one) => one.id === first);
      return item ? say(tools, person, answerText(person, item), inline([[btn(W.askMore, 'qa')]])) : null;
    }
    case 'qa':
      return askStart(tools, person);
    // Medicine and reminders.
    case 'tk':
      return say(tools, person, W.tookSaid(await tookToday(tools, person, today)), menuOf(person));
    case 'em':
      if (first === 'a' && (await tools.store.alarms(person.chat)).filter((alarm) => alarm.kind === 'med').length >= MED_TIMES) return say(tools, person, W.timeFull, menuOf(person));
      return askMed(tools, person, first === 'a' ? 'a' : 'r');
    case 'ec':
      return askCheck(tools, person, 'r');
    case 'ed':
      return askDrug(tools, person, 'r');
    case 'ps':
      await update(tools, person, { paused: 1 });
      return say(tools, person, W.pausedSaid, menuOf(person));
    case 'rs':
      await update(tools, person, { paused: 0 });
      return say(tools, person, W.resumedSaid, menuOf(person));
    case 'pv':
      return say(tools, person, W.privacy, menuOf(person));
    case 'dl':
      return open(tools, person, 'delete');
    case 'dy':
      await tools.store.wipe(person.chat);
      return tools.send('sendMessage', { chat_id: person.chat, text: W.deleted, reply_markup: { remove_keyboard: true } });
    case 'dn':
      return say(tools, person, W.kept, menuOf(person));
    case 'ph': {
      const photos = (await tools.store.photos(person.chat, 6)).reverse();
      if (photos.length === 0) return say(tools, person, W.noPhotos, menuOf(person));
      for (const photo of photos) await tools.send('sendPhoto', { chat_id: person.chat, photo: photo.file, caption: W.photoCaption(dayText(photo.day, person)) });
      return null;
    }
    default:
      return null;
  }
}

// ---- One update of Telegram ----------------------------------------------------------------------------
async function personOf(tools, chat, from) {
  const found = await tools.store.person(chat);
  if (found) return found;
  const lang = from && typeof from.language_code === 'string' && from.language_code.toLowerCase().startsWith('en') ? 'en' : 'id';
  await tools.store.savePerson(chat, { lang, created: tools.now, seen: tools.now });
  return tools.store.person(chat);
}

export async function handle(incoming, tools) {
  const tap = incoming && incoming.callback_query;
  if (tap) {
    const chat = tap.message && tap.message.chat;
    await tools.send('answerCallbackQuery', { callback_query_id: tap.id });
    if (!chat || chat.type !== 'private') return;
    const person = await personOf(tools, chat.id, tap.from);
    await tapped(tools, person, tap.data, tap.message.message_id);
    return;
  }
  const message = incoming && incoming.message;
  if (!message || !message.chat) return;
  if (message.chat.type !== 'private') {
    // A group: the bot keeps health notes in private chats only, and says so when it is started there.
    if (typeof message.text === 'string' && /^\/start/i.test(message.text)) {
      await tools.send('sendMessage', { chat_id: message.chat.id, text: wordsOf({ lang: 'id' }).groupOnly });
    }
    return;
  }
  const person = await personOf(tools, message.chat.id, message.from);
  const W = wordsOf(person);
  if (Array.isArray(message.photo) && message.photo.length > 0) {
    const largest = message.photo[message.photo.length - 1];
    await tools.store.addPhoto(person.chat, tools.now, todayOf(tools, person), largest.file_id);
    await say(tools, person, W.photoSaved, person.ready ? menuOf(person) : undefined);
    if (typeof message.caption === 'string' && isDanger(message.caption)) await say(tools, person, dangerText(person));
    return;
  }
  const voice = message.voice || message.audio;
  if (voice) {
    const heard = tools.hear ? await tools.hear(voice) : { ok: false, text: '' };
    if (!heard.ok || !heard.text) {
      await say(tools, person, W.noEars, person.ready ? menuOf(person) : undefined);
      return;
    }
    await say(tools, person, W.heard(heard.text));
    await typed(tools, person, heard.text);
    return;
  }
  if (typeof message.text === 'string') {
    await typed(tools, person, message.text);
    return;
  }
  // A sticker, a location, a file: the bot shows what it can do.
  await (person.ready ? say(tools, person, W.home(address(person)), menuOf(person)) : welcome(tools, person));
}

// ---- The clock: every 5 minutes (the desk's alarm) ------------------------------------------------------
const GONE = /blocked|deactivated|chat not found|user is deactivated/i;
// The buttons under a tablet reminder. Someone on CTM, which the bot advised against, can say it was changed.
const medButtons = (person, W, today) => inline([[btn(W.medTook, 'ok:' + today)], [btn(W.medSnooze, 'sn'), btn(W.medSkip, 'sk')], ...(person.drug === 'CTM' ? [[btn(W.medChanged, 'ed')]] : [])]);
const PHOTO_FROM = 24 * 3600000;
const PHOTO_TO = 36 * 3600000;

export async function tick(tools) {
  const said = { med: 0, check: 0, sleep: 0, photo: 0, gone: 0 };
  const due = await tools.store.dueAlarms(dueMinutes(tools.now), TICK_ALARMS, tools.now);
  const asking = due.filter((row) => row.kind === 'check');
  const logged = new Set((await tools.store.loggedDays([...new Set(asking.map((row) => row.chat))], shiftDay(localDay(tools.now, 0), -1))).map((row) => row.chat + ' ' + row.day));
  for (const row of due) {
    const person = { ...row };
    const W = wordsOf(person);
    const today = todayOf(tools, person);
    let sent = null;
    if (row.kind === 'snooze') {
      await tools.store.dropAlarm(row.chat, 'snooze', row.utc_min);
      sent = await say(tools, person, W.medNow(address(person), person.drug), medButtons(person, W, today));
      said.med += 1;
    } else if (row.said === today) {
      continue;
    } else if (row.kind === 'med') {
      await tools.store.markAlarm(row.chat, 'med', row.utc_min, today);
      sent = await say(tools, person, W.medNow(address(person), person.drug), medButtons(person, W, today));
      said.med += 1;
    } else if (row.kind === 'check') {
      await tools.store.markAlarm(row.chat, 'check', row.utc_min, today);
      if (logged.has(row.chat + ' ' + today)) continue;
      if (person.missed >= SILENT_DAYS) {
        // A week of questions without an answer: the bot stops asking, and says how to start again.
        await tools.store.clearAlarms(row.chat, 'check');
        await tools.store.savePerson(row.chat, { asleep: 1, missed: 0 });
        sent = await say(tools, person, W.checkSleep(address(person)), menuOf(person));
        said.sleep += 1;
      } else {
        await tools.store.savePerson(row.chat, { missed: person.missed + 1 });
        sent = await askWheals(tools, person, today, W.checkNow(address(person)) + (person.missed === GENTLE_AFTER ? '\n' + W.checkGentle : ''));
        said.check += 1;
      }
    }
    if (sent && !sent.ok && GONE.test(sent.problem || '')) {
      // Someone who blocked the bot is not written to again.
      await tools.store.savePerson(row.chat, { paused: 1 });
      said.gone += 1;
    }
  }
  // A day after a photo: has that wheal gone? Asked by day only (08.00 to 21.00 where the person is).
  for (const row of await tools.store.photosToAsk(tools.now - PHOTO_TO, tools.now - PHOTO_FROM, 5)) {
    const person = { ...row };
    const minute = localMinutes(tools.now, person.tz);
    if (minute < 480 || minute > 1260) continue;
    const W = wordsOf(person);
    await tools.store.markPhoto(row.chat, row.at, { asked: 1 });
    await say(tools, person, W.photoAsk(address(person)), inline([[btn(W.photoGone, 'pg:' + row.at + ':1')], [btn(W.photoStays, 'pg:' + row.at + ':0')]]));
    said.photo += 1;
  }
  return said;
}
