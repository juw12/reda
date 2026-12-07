<!-- HERO:START -->
<p align="center">
  <a href="https://juw12.github.io/reda/?demo=1"><img src="docs/shots/desktop-today.png" alt="Reda: a daily companion for chronic hives" width="100%"></a>
</p>

<p align="center">
  <b>Reda — a daily companion for chronic hives (biduran).</b><br>
  A two-tap daily record, "allergy or not?" in 7 questions, photo-guided self-tests, a summary for your doctor, and medicine reminders from a Telegram bot. No account.
</p>

<p align="center">
  <a href="https://juw12.github.io/reda/?demo=1"><b>Try it live (demo data)</b></a> ·
  <a href="https://juw12.github.io/reda/">Start fresh</a> ·
  <a href="https://t.me/Biduran_Sembuh_Bot"><b>Telegram bot</b></a> ·
  <a href="#what-it-does">What it does</a> ·
  <a href="https://github.com/juw12">More by juw12</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Web_%28PWA%29-24292f" alt="Web (PWA)">
  <img src="https://img.shields.io/badge/Offline-24292f" alt="Offline">
  <img src="https://img.shields.io/badge/ID_%2F_EN-24292f" alt="Bahasa Indonesia / English">
  <img src="https://img.shields.io/badge/license-MIT-1f5f55" alt="MIT">
</p>
<!-- HERO:END -->

## Get it on your device

- **Windows:** [`Reda-Windows-Setup.exe`](https://github.com/juw12/reda/releases/download/desktop/Reda-Windows-Setup.exe) (no admin needed; if Windows says it protected your PC, choose *More info → Run anyway*), or without installing [`Reda-Windows-Portable.zip`](https://github.com/juw12/reda/releases/download/desktop/Reda-Windows-Portable.zip).
- **Mac:** [`Reda-macOS-AppleSilicon.dmg`](https://github.com/juw12/reda/releases/download/desktop/Reda-macOS-AppleSilicon.dmg) (M1 and newer) or [`Reda-macOS-Intel.dmg`](https://github.com/juw12/reda/releases/download/desktop/Reda-macOS-Intel.dmg). The first time, macOS blocks it because it is not notarized: **System Settings → Privacy & Security → Open Anyway**.
- **Android:** [`Reda-android.apk`](https://github.com/juw12/reda/releases/download/android/Reda-android.apk): open the file on the phone and allow your browser to install apps once.
- **iPhone:** open https://juw12.github.io/reda/ in Safari, tap Share, then **Add to Home Screen**.

The Windows, Mac and Android apps are the web app in its own window ([`desktop/`](desktop/README.md), [`android/`](android/README.md)) and change with it. Each build is opened on GitHub's machines before it is published: on Windows and on a Mac the page loads, the app starts and can store data; on an Android emulator it installs, opens and stays up. They are not code-signed or notarised, and no real phone or PC has run them yet.

## The Telegram bot: [@Biduran_Sembuh_Bot](https://t.me/Biduran_Sembuh_Bot)

For people who are not at home with apps. Nothing to install beyond Telegram, nothing to type: every step
is a button. Indonesian first, English with one tap.

| The patient's problem | What the bot does |
|---|---|
| "What am I allergic to?" | **Cari pemicu**: 7 yes/no questions that sort a real allergy (within 2 hours, every time) from a physical trigger (scratching, cold, sweat, pressure, sun), a painkiller, or none of them. Then it compares hard days with easy days in the person's own record. |
| Forgetting the tablet | A reminder at the hour they pick, with **Sudah minum**, **30 menit lagi**, **Lewati**. Up to 4 times a day. |
| Diary fatigue | The evening question arrives with its buttons: two taps and the day is saved. After 3 silent evenings it says missing days is fine; after 7 it stops asking and says how to start again. |
| Itching right now | **Lagi gatal**: what to do in the next 15 minutes. |
| The doctor visit | **Untuk dokter**: one message to show on the phone: 4 weeks as a calendar, the weekly score (UAS7), tablets taken, swelling days, suspects, photos. |
| Fear and myths | **Tanya**: the 14 questions people ask (contagious? which foods? may I bathe? a tablet every day?), each answer with its source. A typed or spoken question finds the same answers. |
| Danger | Danger words (sesak, lidah bengkak, ...) and the **BAHAYA** button always answer first: 112 / 119, go to the IGD. |

A photo of the wheals is kept for the doctor, and a day later the bot asks whether that wheal has gone
(one that stays more than 24 hours is for a doctor). **Hapus data saya** deletes everything at once.
How it runs, what it keeps and what was checked: [`bot/README.md`](bot/README.md). The research behind
it, from the patient's side: [`docs/research/patient-pov.md`](docs/research/patient-pov.md).

## Why

In about half of people with chronic hives no trigger is ever found, and allergy tests are often negative.
What helps is (1) measuring the disease the way doctors do, (2) spotting real patterns instead of guessing,
(3) checking for physical triggers, and (4) taking a non-drowsy antihistamine every day and stepping up with
a doctor when it is not enough. Reda puts those four things in one small offline app.

## What it does

| Tab | What you get |
|---|---|
| **Hari ini / Today** | A guided check-in: one question a screen, large buttons, saved after two taps (wheals 0–3, itch 0–3). "Itching now?" steps, a 7-day *welt ribbon*, the **UAS7** score with its band (0 / 1–6 / 7–15 / 16–27 / 28–42), today's dose ticks, and red-flag signs with a one-tap emergency call. |
| **Pemicu / Triggers** | "Allergy or not?": the bot's 7 questions and what they point at. Weekly score (UAS7) over time, 28-day calendar, and a trigger finder that compares your score on days with vs without each factor (same day and next day for foods). It only says "possible trigger" with at least 3 days on each side and a gap of 1 point or more. |
| **Tes diri / Self-tests** | Scratch (dermographism), ice cube (cold), bag strap (pressure), warm glass (heat), exercise (cholinergic) and sunlight. Step-by-step instructions, built-in timers, **reference photos of a positive result** (Wikimedia Commons, credited), safety notes, and a result log. Plus a "Is this hives?" gallery with angioedema warning signs. |
| **Perawatan / Care** | The 14 questions people ask, each with its source. Your antihistamine plan (standard adult doses), the guideline treatment ladder with *you are here*, weekly advice (log more / controlled / wait 2–4 weeks / ask about the next step), what to avoid, what calms the itch, what not to do (long-term steroids, "racikan", CTM), doctor tests and questions. |
| **Laporan / Report** | One page for your doctor: 4 weeks of UAS7, average score, swelling days, plan, possible triggers, self-test results. Print / save as PDF, copy summary, or CSV. |

Settings has a large-text switch (checked down to a 360 px wide phone).

Privacy: the app has no server, no account, no analytics. Logs and photos live in `localStorage` / IndexedDB on the device; export/import a JSON backup from Settings. The bot keeps its own record, apart from the app's ([what it keeps](bot/README.md#what-it-keeps)).

## Medical basis

- Zuberbier T. et al. *The international EAACI/GA²LEN/EuroGuiDerm/APAAACI guideline for urticaria.* Allergy 2022 — UAS7 wording and bands, treatment algorithm, provocation tests.
- Sabroe R.A. et al. *BAD guidelines for the management of people with chronic urticaria 2021.* Br J Dermatol 2022.
- Ryan D. et al. *Suggested management pathway for urticaria in primary care.* Clin Transl Allergy 2022.

Reda gives general information, not a diagnosis. Up-dosing above one tablet a day, omalizumab and ciclosporin are doctor decisions; the app says so wherever they appear.

## Run locally

```bash
python -m http.server 8000      # then open http://localhost:8000/?demo=1
python tests/run_tests.py       # 72 checks: logic, flows, layout gates (needs playwright)
node bot/tests/check.mjs        # 449 checks of the bot (Node 22.13 or newer, or Bun)
node bot/tools/week.mjs         # a made-up first week of a patient with the bot, as text
```

Static files only (vanilla ES modules, no build step). Design tokens and rules: [design.md](design.md).

## Versions

- **1.1.0** (7 Dec 2026): for people who are not at home with apps. The Telegram bot; in the app a guided
  two-tap check-in, "Allergy or not?", the questions people ask, "Itching now?", large text, plainer words
  (Pemicu, Perawatan, "skor mingguan" beside UAS7).
- **1.0.0** (10 Nov 2026): the diary, trigger patterns, self-tests with photos, the care ladder, the report.

## Credits

Reference photos: Wikimedia Commons contributors (Mysid, Nandini Velho, Allergyresearch, SecretName101, Genzpro, PKeMcG, Psixtras, Heckat, Ravn, Boussetta N. et al.) under PD / CC0 / CC BY / CC BY-SA — full links on the Settings screen and in `js/content.js`.

MIT © juw12
