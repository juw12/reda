# Biduran from the patient's side: what the research says, and what Reda does about it

Written 7 Dec 2026, before the bot and the guided check-in were built. Every design choice below points at a
finding; every finding points at a source. General information, not medical advice.

## 1. What patients say is hardest

| Finding | Figure | Source |
|---|---|---|
| They keep searching for a cause and are frustrated when none is found; "idiopathic" confuses them | qualitative, US patients | [Goldstein et al., Acta Derm Venereol 2019](https://www.medicaljournals.se/acta/content/html/10.2340/00015555-3282) |
| Diagnosis comes late and after many doctors | 1.6 years, 4.6 specialists on average (US) | [Urticaria Voices, JACI 2025](https://www.jacionline.org/article/S0091-6749(24)01890-6/fulltext) |
| Treatment often does not control it | 65% say current treatment does not control symptoms (n = 582) | [Urticaria Voices, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12256385/) |
| Unpredictability is a stress of its own | 37% stressed by not knowing when it flares; 31% anxious | same |
| Itch, sleep and looks carry the burden; anxiety or depression is common | 47.4% anxiety/depression | [ASSURE-CSU, Allergy 2017](https://pmc.ncbi.nlm.nih.gov/articles/PMC5724512/) |
| They want to know the cause and the treatments | 45% want information on underlying causes, 44% on treatment | [Urticaria Voices, 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC11909366/) |

## 2. What is true about "what am I allergic to?"

- Hives for 6 weeks or less are acute; more than 6 weeks is chronic. Chronic hives are spontaneous (no
  definite trigger) or inducible (a physical trigger: scratching, cold, pressure, sweat, sun, heat).
  [International guideline 2022](https://onlinelibrary.wiley.com/doi/10.1111/all.15090),
  [2026 revision](https://onlinelibrary.wiley.com/doi/full/10.1111/all.70210)
- A true allergy shows itself: within minutes to 2 hours of the food or medicine, every time, and it fades
  within about a day. Chronic spontaneous hives come and go with no such link; food allergy is rare in it.
  [BAD guideline 2021](https://onlinelibrary.wiley.com/doi/full/10.1111/bjd.20892)
- What does make chronic hives worse: NSAID painkillers (up to about a quarter of patients), stress (up to a
  third), infections. Paracetamol is the safer painkiller. (2026 guideline)
- Inducible hives appear within about 10 minutes of the trigger and fade in 1 to 3 hours; delayed pressure
  takes 30 minutes to 24 hours. [Maurer et al., Allergy 2024](https://onlinelibrary.wiley.com/doi/10.1111/all.16250)
- Long restrictive diets do harm and seldom help; a short diagnostic diet is a doctor's decision.
  [Jaros et al., 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6936629/)
- A diary and photos of real wheals are what the doctor asks for. (2024 algorithm, 2026 guideline)

## 3. Treatment facts the tools may say

- First step: a second-generation (non-drowsy) antihistamine every day, not only on itchy days. If not
  controlled after 2 to 4 weeks a doctor may raise it up to fourfold; then omalizumab; then others
  (2026: dupilumab, remibrutinib, ciclosporin). The goal is complete control (UAS7 = 0).
- No serious harm is reported from long-term daily second-generation antihistamines. (2026 guideline)
- First-generation sedating antihistamines (CTM) are advised against; long-term steroid tablets are advised
  against, a short course of at most 10 days is for flares, from a doctor.
- Pregnancy and breastfeeding: loratadine and cetirizine are the preferred ones, decided with the doctor.
- It often goes away by itself: 21 to 47% are free of it within 1 year. (2026 guideline)
- Red flags: a wheal that stays more than 24 hours, bruising, fever, joint pain (see a doctor soon); swelling
  of tongue or throat, trouble breathing, fainting (emergency, 112 or 119 in Indonesia).
- UAS7: wheals 0 to 3 plus itch 0 to 3 a day, summed over 7 days (0 to 42).

## 4. Indonesia

- Common beliefs: food allergy (egg, seafood, chicken), weather, "alergi dingin"; common habits: food taboos
  (pantangan), CTM or mixed steroid tablets from the pharmacy, warm baths, powder.
  [Kemenkes](https://keslan.kemkes.go.id/view_artikel/853/penyebab-biduran-dan-cara-mengatasinya),
  [Alodokter](https://www.alodokter.com/obat-biduran-di-apotek-dan-dengan-resep-dokter),
  [Halodoc](https://www.halodoc.com/artikel/ini-5-hal-yang-perlu-dilakukan-saat-kaligata-atau-biduran-kambuh)
- The questions asked most on Indonesian health sites: is it contagious, why does it not heal, why at
  night, which foods to avoid, may I bathe, is a tablet every day safe, pregnancy and children, cold, stress,
  when to see a skin doctor, the injection. [Alodokter](https://www.alodokter.com/apakah-biduran-menular-ini-jawabannya),
  [KlikDokter](https://www.klikdokter.com/info-sehat/kulit/penyebab-biduran-tak-kunjung-sembuh)
- Messaging: WhatsApp is used by 91.7% and Telegram by 61.6% of Indonesian social media users (Feb 2025).
  [Databoks](https://databoks.katadata.co.id/en/technology-telecommunications/statistics/67ca734b43927/list-of-most-used-social-media-in-indonesia-early-2025)
  Telegram reaches about 6 in 10; WhatsApp would reach more but its business API is paid and needs a
  verified business, so it is a proposal, not part of this run.

## 5. Why apps alone are not enough

- The reference urticaria app (CRUSE Control): 2,540 users, median use on 24.4% of the first 90 days; only
  19.8% logged 4 or more days a week. [Viegas et al., 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12619656/),
  [Neisinger et al., 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC10764293/)
- 16 patients who reviewed urticaria apps valued symptom tracking, photos, medicine management and
  reminders most. [Glatzel et al., 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12954719/)
- Older and low-literacy users need: one question at a time, large buttons, almost no typing, plain words,
  no account, reminders. [Liu et al., 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8510293/)
- Not found: a trial comparing a chat reminder bot with a standalone app for hives. That part is a design
  bet, not evidence.

## 6. Where Reda 1.0 fell short for a person who is not at home with apps

Seen on its own screens (docs/shots, 10 Nov 2026):

1. The daily record is one long form of seven blocks (2,660 px on a phone). The two answers that matter
   sit among chips, a food field, a dose row and a photo.
2. Words from the clinic: "UAS7", "Pola pemicu", "Tes diri", "Tangga terapi".
3. It never reminds. A web app on a phone cannot ring reliably when it is closed.
4. It has no plain answer to the first question a patient has: "alergi apa saya?"
5. The Care page is dense, small text.
6. Nothing answers the questions people actually type (contagious? bathe? every day safe?).

## 7. What follows for the design

| Patient problem | In the Telegram bot | In the app |
|---|---|---|
| "What am I allergic to?" | "Cari pemicu": 7 yes/no questions that sort allergy, physical trigger, painkiller, or none (spontaneous), then patterns from the diary | the same questions on the Patterns tab |
| Forgetting the tablet | reminder at the hour they pick, one tap "Sudah minum", snooze 30 minutes | card that opens the bot |
| Diary fatigue | the evening question arrives with its buttons: two taps, saved; it stops asking after a week of silence | guided check-in, one question a screen, saved after two taps |
| Itching right now | "Lagi gatal": what to do in the next 15 minutes | same list on Today |
| The doctor visit | "Untuk dokter": one message to show on the phone: 4 weeks, tablets taken, suspects, photos | the report page (already there) |
| Fear, myths | "Tanya": the 12 questions people ask, plain answers with their source; typed questions are answered from the same guide | the same answers under Care |
| Danger | danger words and the danger button always answer first: 112 / 119, go to the IGD | emergency card (already there) |
| Hard to read | short messages, everyday Indonesian | large-text switch, plain tab names |
