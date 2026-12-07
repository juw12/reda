// The clock of the bot: each person's own day and minute, from the minutes their zone is ahead of UTC.
export const DAY_MINUTES = 1440;
export const ZONES = [
  { tz: 420, name: 'WIB', places: { id: 'Jakarta, Jawa, Sumatra', en: 'Jakarta, Java, Sumatra' } },
  { tz: 480, name: 'WITA', places: { id: 'Bali, Makassar, Kalimantan timur', en: 'Bali, Makassar, east Kalimantan' } },
  { tz: 540, name: 'WIT', places: { id: 'Papua, Maluku', en: 'Papua, Maluku' } },
];
// How long after its minute a reminder may still be said: covers a clock that skipped rounds.
export const LATE_MINUTES = 25;

export const localDay = (now, tz) => new Date(now + tz * 60000).toISOString().slice(0, 10);
export const localMinutes = (now, tz) => {
  const local = new Date(now + tz * 60000);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
};
export const utcMinutes = (now) => localMinutes(now, 0);
export const shiftDay = (day, days) => new Date(Date.parse(day + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10);
export const wrap = (minutes) => ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
export const toUtc = (localMinute, tz) => wrap(localMinute - tz);
export const toLocal = (utcMinute, tz) => wrap(utcMinute + tz);
export const clockText = (minutes) => String(Math.floor(minutes / 60)).padStart(2, '0') + '.' + String(minutes % 60).padStart(2, '0');

// A time as people type it: "20.30", "20:30", "2030", "jam 8 malam", "7 pagi", "8pm", "setengah 8 malam".
// -> the minute of the day, or -1.
export function parseTime(typed) {
  const words = String(typed || '').toLowerCase().replace(/,/g, '.').trim();
  const half = /setengah\s*(\d{1,2})/.exec(words);
  const found = half ? null : /(\d{1,2})\s*[.:]\s*(\d{2})|\b(\d{2})(\d{2})\b|(\d{1,2})/.exec(words);
  if (!half && !found) return -1;
  let hour = half ? Number(half[1]) - 1 : Number(found[1] ?? found[3] ?? found[5]);
  const minute = half ? 30 : Number(found[2] ?? found[4] ?? 0);
  if (hour > 24 || minute > 59) return -1;
  const late = /(malam|sore|petang|evening|night|afternoon|\d\s*pm\b|\bpm\b)/.test(words);
  const noon = /siang|noon/.test(words);
  const early = /(pagi|subuh|morning|\d\s*am\b|\bam\b)/.test(words);
  if (late && hour < 12) hour += 12;
  if (noon && hour < 11) hour += 12;
  if (early && hour === 12) hour = 0;
  if (hour === 24) hour = 0;
  return hour * 60 + minute;
}

// The zone of someone whose clock shows `shown` (minutes) at `now`: to the nearest half hour.
export function zoneFromClock(now, shown) {
  let ahead = Math.round((shown - utcMinutes(now)) / 30) * 30;
  if (ahead > 840) ahead -= DAY_MINUTES;
  if (ahead < -720) ahead += DAY_MINUTES;
  return ahead;
}

// The UTC minutes of the last LATE_MINUTES, newest first: what is due in this round.
export function dueMinutes(now) {
  const at = utcMinutes(now);
  const list = [];
  for (let back = 0; back <= LATE_MINUTES; back += 1) list.push(wrap(at - back));
  return list;
}
