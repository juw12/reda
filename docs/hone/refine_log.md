# /hone run 2 (7 Dec 2026): Reda for people who are not at home with apps

Goal in one line: after research from the patient's side, make Reda usable by a person with biduran who is
not techy: a Telegram bot (@Biduran_Sembuh_Bot) for the diary, the reminders and the trigger search, and a
simpler app.

## Run queue
- [x] Research the patient's point of view, with sources (docs/research/patient-pov.md)
- [x] Look at Reda 1.0 as a non-techy patient (docs/shots), list where it falls short
- [x] Freeze the rubric, score the baseline (v0 = Reda 1.0, no bot)
- [x] Shared guide (js/guide.js): the allergy sorter, the questions people ask, relief, danger words; ID and EN
- [x] Bot: Worker + its own store and clock in bot/ (start, check-in, medicine reminders, sorter, patterns, doctor summary, questions, photos, voice, danger, privacy)
- [x] Bot checks (bot/tests/check.mjs, 467) and a made-up first week as a transcript (bot/tools/week.mjs)
- [x] Deploy the bot (Cloudflare), set it up at Telegram, look at what Telegram holds
- [x] App: guided check-in, plain words, large text, the sorter, the questions, the bot card
- [x] App tests pass (tests/run_tests.py, 72), screenshots new
- [x] /hone loop on bot + app (judges: two separate models; round 2 on gates only, see Scores)
- [x] Found on the way: the repo was archived (unarchived); security audit (action pinned, SECURITY.md, Dependabot); checks at GitHub for every pull request
- [x] Ship: GitHub (pull requests 2, 3, 4 merged; checks green), four versions gate PASS, findable 2 of 2 (the Pages sitemap now names the app's page; ReachPilot's Search pass was run)
- [x] Ship: profile (juw12/juw12 df60711, Featured check passes), portfolio (juw12/projects pull request 170, sync-cards green, the card picture not made again), Obsidian (follow-up record and decision mac-0048 through cairn-memory), Cairn (the session's steps and its end)
- [x] Found on the way: a message Telegram does not take is written down by its kind and shown by /look (pull request 4); Dependabot's first pull request (6 actions) merged after its checks

## Assumptions
- Assumed: the bot lives in juw12/reda (bot/), as its own Worker (reda-bot) with its own store, not in
  juw12/bots. The store and the clock are one Durable Object: the account's free plan had no D1 database
  (10 of 10) and no cron trigger (5 of 5) left. Tried first: a new D1 database (refused), the telebots
  database with a cron trigger (the trigger was refused; the four empty tables made there were dropped). Reason: juw12/bots is built for one bot in one group of Juwen's with a
  link code; this bot is public, one chat per patient, and strangers' health notes do not belong in the store
  of Juwen's own bots. It shares the app's scoring and guide code, so both always say the same.
- Assumed: Telegram, as asked and as the bot was made there. WhatsApp reaches more Indonesians (91.7% vs
  61.6%) but its API is paid: a proposal for later, not built.
- Assumed: Indonesian first, English second, as in the app. Zones WIB, WITA, WIT; any other by the clock.
- Assumed: the bot's token is a Worker secret only. It is in no file, no log and no note.
- Assumed: typed questions are answered from the guide by a model (Workers AI) only after the fixed answers
  did not match, with the danger words checked first, and marked as an automatic answer.
- Assumed: the bot never names a dose to raise; it says what the guideline's next step is and "tanya dokter".
- Assumed: juw12/reda was archived on 25 Nov 2026 (decision 0073: /hone skips archived repos). Juwen asked
  for this app by name, so it is unarchived for this run (undo: gh repo archive juw12/reda --yes).
- Assumed: a shared record between bot and app, and WhatsApp, are new features: QUEUE.md, not this run.
- Assumed: "Sembuh" in the bot's name stays (Juwen's name for it); the bot's own words promise control, not a cure.

## Rubric v2 (frozen before building)
Hard gates (checked by code):
- G1 app tests pass (tests/run_tests.py): logic, flows, layout (no overflow, no text under 12 px, no console errors)
- G2 bot checks pass (bot/tests/check.mjs): every answer in ID and EN, the clock, the store
- G3 two taps: from the evening question (bot) and from "Catat" (app), wheals + itch are saved after 2 taps
- G4 no typing needed: every step of start, check-in, reminders, sorter and doctor summary has buttons
- G5 danger first: every danger word (ID and EN) brings the emergency card, whatever the bot was asking
- G6 no dose advice: no bot or app text tells a patient to raise a dose; every guide answer names its source
- G7 privacy: "hapus data" removes every row of that chat; the token is in no file (grep) and the security audit passes
- G8 live: the Worker answers, Telegram holds its address with no failed delivery, the bot has its commands and words
- G9 four versions gate (platforms.py) and findable gate (findable.py)

Soft criteria (0 to 10; anchors 4 / 7 / 10), weights in brackets:
- C1 (30%) Usable without being techy. 4: needs commands, typing or clinic words. 7: buttons everywhere, one
  question at a time, everyday Indonesian, a two-tap diary. 10: a 60-year-old first-time user gets through
  the start and the first day without help and meets no dead end.
- C2 (25%) Answers the patient's real problems (allergy search, itch now, forgotten tablets, doctor visit,
  fear). 4: a diary only. 7: sorter, reminders, doctor summary and relief are there. 10: each of them has a
  direct, honest answer within two taps.
- C3 (20%) Safe and honest. 4: claims without source. 7: sourced, red flags, no dose changes. 10: honest
  about uncertainty wherever it matters, danger never missed, myths corrected kindly.
- C4 (15%) Keeps people coming back without nagging. 4: nothing. 7: reminders and weekly feedback. 10:
  forgives missed days, adapts, and stops politely.
- C5 (10%) Voice: warm, short, plain. 4: stiff or wordy. 7: kind and short. 10: sounds like a good nurse.

The judged text: bot/tools/week.mjs prints a made-up first week of one patient with the bot (the real code's
words), and tests/run_tests.py --words prints what the app's check-in and Patterns screens say.
v0 is Reda 1.0: its screens' words, no bot.

## Scores
| round | version | gates | C1 | C2 | C3 | C4 | C5 | weighted | judged by | pair | kept | what changed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 | v0 Reda 1.0, no bot | 48/48 app checks; G3, G4, G8 fail (no two-tap record, a long form, no bot) | 6 / 7 | 6 / 6 | 8 / 8 | 5 / 5 | 8 / 9 | 6.45 / 6.85 | opencode hy4-flash-free / mimo-v2.6-flash-free, each in an empty folder | - | baseline | - |
| 1 | v1 bot + guided app | 72/72 app, 449/449 bot, live | 9 / 8 | 9 / 9 | 10 / 9 | 10 / 9 | 10 / 9 | 9.45 / 8.70 | the same two | v1 wins both orders with both judges (4 of 4) | yes | the bot; guided check-in, sorter, questions, large text, plain words |
| 2 | v2 = v1 + the judges' fixes | 72/72 app, 465/465 bot, live | - | - | - | - | - | not scored | none: the free judges' daily limit was reached (5 models tried) | not run | yes, on gates only | "lupa minum obat" and "debu, tungau, bulu hewan" answered with sources; an estimate when 4 to 6 of 7 days are recorded; someone on CTM gets a "medicine was changed" button and a question for the doctor; each with its checks |

The reported score is the lower judge's: v0 6.45 -> v1 8.70 (rubric v2). Round 2 claims no score.
Gates at the end: G1 72/72, G2 467/467, G3 two taps (checked in both), G4 no typing (checked), G5 28 danger
phrases (checked), G6 no dose advice and a source on every answer (checked), G7 delete empties the chat, no
token in any file, audit clean, G8 live (Telegram sends to the Worker, no failed delivery, 8 commands; a made-up
update went through and delete emptied the desk; the desk's alarm moved on by itself), G9 four versions PASS and
findable 2 of 2. 9 of 9.
Not checked: a real phone from Start to a reminder that rings (nobody has pressed Start yet); the model's
answers and voice notes on real questions; many people at once.
stop: done (gates pass, 8.70 >= 8.5). What the judges asked for and is not done: one record shared by bot
and app (QUEUE.md).

---

# /hone run log — Reda v1.0

## Run queue
- [x] Build all-in-one app: diary + trigger patterns (#2), self-tests with photo references, treatment helper (#3)
- [x] Jeda/Cairn style: static PWA, warm paper, serif headings, bottom tabs, ID/EN, local-only, offline
- [x] Reference photos for self-tests (freely licensed, credited)
- [x] Tests (logic + flows + layout gates)
- [x] /hone loop (frozen rubric, baseline, judge, keep-best)
- [x] Publish GitHub repo + Pages
- [ ] Sync: portfolio card, landing page, profile README, Obsidian, cairn vibe

## Assumptions
- Assumed: name "Reda" (Indonesian: to subside/calm down, as hives do) — repo juw12/reda was free.
- Assumed: "Cairn or Jeda style" = Jeda's product shape (vanilla ES-module PWA, warm paper, serif heads, bottom tab bar, ID-first bilingual, no account) with its own palette/type so it is not a clone (design rule: never reuse font+layout+emblem combo).
- Assumed: UAS7 (public guideline instrument) instead of UCT (licensed questionnaire) for control tracking.
- Assumed: photos only from Wikimedia Commons with PD/CC0/CC BY/CC BY-SA; skipped a "solar urticaria" file carrying a third-party © watermark — sun and heat tests use drawn illustrations instead.
- Assumed: the app never recommends a dose increase on its own; it shows the guideline step and says "ask your doctor".

## Rubric (frozen before the loop)
Hard gates (checker = tests/run_tests.py + slop_check):
- G1 all logic tests pass (UAS7 sums/bands, trigger verdicts, step advice)
- G2 all flow tests pass (log → score, emergency banner, plan, dose, timer, test result, language, theme)
- G3 no horizontal overflow at 390 and 1280 on 11 routes
- G4 no text under 12 px; tap targets ≥ 32 px on Today
- G5 no console/page errors
- G6 slop_check 0 blockers
- G7 every medical number traceable to content.js sources (UAS bands, doses, test timings)

Soft criteria (0–10, anchors 4 / 7 / 10):
- C1 Usefulness for a chronic-hives patient (4: generic diary; 7: UAS7 + triggers + ladder; 10: a doctor would accept the report as-is)
- C2 Clarity & hierarchy on phone (4: crowded; 7: one obvious action per screen; 10: no second read needed)
- C3 Visual craft / not AI-looking (4: default cards; 7: coherent tokens + signature; 10: feels designed for this subject)
- C4 Trust & safety (4: claims without source; 7: sources + red flags; 10: honest uncertainty everywhere it matters)
- C5 Style fit with Jeda/Cairn family (4: unrelated; 7: same family; 10: sibling with own identity)

## Scores (self-judged against the frozen rubric; no external council run)
| round | change | gates | C1 | C2 | C3 | C4 | C5 | mean | kept |
|---|---|---|---|---|---|---|---|---|---|
| v0 | baseline build | 7/7 (48/48 tests, slop 0) | 7 | 7 | 7 | 8 | 8 | 7.4 | yes |
| v1 | "1 more day" plural fix (ID/EN), SW cache bump | 7/7 | 7 | 7 | 7 | 8 | 8 | 7.4 | yes (no regression) |

Notes: full-page desktop shots show the fixed rail border ending at viewport height; that is a screenshot artefact, not a layout bug.
stop: plateau. Remaining gains (C1 to 9+, C2 to 9) need real-patient use and doctor feedback on the report, not more self-polish.
