// The guide: what Reda says in plain words, the same in the app and in the Telegram bot.
// Three parts: the danger words, the sorter ("alergi atau bukan?") and the questions people ask.
// Every answer names its source (SRC). Text is { id, en }. Nothing here tells anyone to raise a dose.
// The research behind it: docs/research/patient-pov.md.

export const SRC = {
  g26: { label: 'International urticaria guideline, Allergy 2026', url: 'https://onlinelibrary.wiley.com/doi/full/10.1111/all.70210' },
  g22: { label: 'EAACI/GA²LEN/EuroGuiDerm/APAAACI urticaria guideline, Allergy 2022', url: 'https://onlinelibrary.wiley.com/doi/10.1111/all.15090' },
  bad: { label: 'BAD guideline for chronic urticaria 2021', url: 'https://onlinelibrary.wiley.com/doi/full/10.1111/bjd.20892' },
  cindu: { label: 'Maurer et al., chronic inducible urticaria algorithm, Allergy 2024', url: 'https://onlinelibrary.wiley.com/doi/10.1111/all.16250' },
  diet: { label: 'Jaros et al., Diet and chronic urticaria, 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6936629/' },
  sleep: { label: 'Kherallah et al., CSU and sleep, systematic review 2026', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13493649/' },
  kemenkes: { label: 'Kemenkes: Penyebab biduran dan cara mengatasinya', url: 'https://keslan.kemkes.go.id/view_artikel/853/penyebab-biduran-dan-cara-mengatasinya' },
  nhs: { label: 'NHS: How and when to take cetirizine', url: 'https://www.nhs.uk/medicines/cetirizine/how-and-when-to-take-cetirizine/' },
  alodokter: { label: 'Alodokter: Apakah biduran menular?', url: 'https://www.alodokter.com/apakah-biduran-menular-ini-jawabannya' },
};

// ---- Danger ---------------------------------------------------------------------------------------
// Words that mean "this may be an emergency". Checked before anything else, in both languages.
const DANGER_PATTERNS = [
  /sesak/, /s[ue]sah\s*(ber)?na(f|p)as/, /sulit\s*(ber)?na(f|p)as/, /tidak\s*bisa\s*(ber)?na(f|p)as/, /gak?\s*bisa\s*na(f|p)as/, /mengi/, /tercekik/,
  /(lidah|tenggorok\w*|leher)\s*(saya\s*|aku\s*|ku\s*)?(terasa\s*|jadi\s*|mulai\s*|agak\s*)?(bengkak|membengkak|menyempit|tersumbat)/,
  /bengkak\s*(di\s*|pada\s*)?(lidah|tenggorok\w*|leher)/,
  /s[ue]sah\s*(me)?nelan/, /sulit\s*(me)?nelan/, /pingsan/, /mau\s*pingsan/, /\bbahaya\b/, /\bdarurat\b/, /\bigd\b/, /\bugd\b/,
  /can'?t\s*breathe/, /cannot\s*breathe/, /trouble\s*breathing/, /short(ness)?\s*of\s*breath/, /wheez/, /chok/,
  /(tongue|throat)\s*(is\s*|feels\s*|getting\s*)?(swollen|swelling|tight|closing)/, /swollen\s*(tongue|throat)/, /swelling\s*(of|in)\s*(my\s*)?(tongue|throat)/,
  /(trouble|hard|difficult\w*)\s*(to\s*)?swallow/, /faint/, /passing\s*out/, /\bemergency\b/, /\bdanger\b/, /anaphyla/, /anafilaks/,
];

export function isDanger(text) {
  const words = String(text || '').toLowerCase();
  return DANGER_PATTERNS.some((pattern) => pattern.test(words));
}

export const DANGER = {
  title: { id: '🚨 Ini bisa darurat', en: '🚨 This may be an emergency' },
  signs: {
    id: ['Lidah, bibir atau tenggorokan bengkak', 'Sesak napas, napas berbunyi, atau susah menelan', 'Pusing berat atau mau pingsan', 'Muntah bersama bentol'],
    en: ['Swollen tongue, lips or throat', 'Trouble breathing, wheezing, or trouble swallowing', 'Very dizzy or about to faint', 'Vomiting together with the hives'],
  },
  act: {
    id: 'Kalau ada salah satu tanda itu SEKARANG:\n1. Telepon 112 atau 119, atau minta diantar ke IGD terdekat. Jangan menunggu.\n2. Jangan menyetir sendiri.\n3. Kalau punya suntikan epinefrin dari dokter, pakai sekarang.',
    en: 'If any of these is happening NOW:\n1. Call your emergency number (112 or 119 in Indonesia) or have someone take you to the nearest ER. Do not wait.\n2. Do not drive yourself.\n3. If a doctor gave you an adrenaline pen, use it now.',
  },
  calm: {
    id: 'Kalau hanya bentol dan gatal di kulit, tanpa tanda di atas: itu tidak berbahaya, walau sangat mengganggu.',
    en: 'If it is only wheals and itch on the skin, with none of the signs above: that is not dangerous, however miserable.',
  },
  src: 'g26',
};

// ---- Relief: the next 15 minutes ------------------------------------------------------------------
export const RELIEF = {
  title: { id: 'Lagi gatal? Coba ini sekarang', en: 'Itching now? Try this' },
  steps: {
    id: [
      'Kompres dingin 10 sampai 15 menit: handuk basah dingin atau es dibungkus kain. (Jangan kalau bidurannya muncul karena dingin.)',
      'Jangan digaruk. Tekan atau tepuk-tepuk saja.',
      'Ganti baju yang longgar dari katun. Cari tempat yang sejuk.',
      'Oles losion kalamin atau bedak dingin.',
      'Kalau dokter atau apoteker sudah memberi obat biduran dan hari ini belum diminum, minum sekarang sesuai aturannya.',
    ],
    en: [
      'Cool compress for 10 to 15 minutes: a cold wet towel, or ice wrapped in cloth. (Not if cold brings your hives on.)',
      'Do not scratch. Press or pat instead.',
      'Change into loose cotton clothes. Find a cool place.',
      'Dab on calamine lotion or a cooling powder.',
      'If a doctor or pharmacist gave you a hives tablet and you have not taken it today, take it now as directed.',
    ],
  },
  after: {
    id: 'Bentol biasanya pindah-pindah dan hilang sendiri dalam beberapa jam. Itu khas biduran.',
    en: 'Wheals usually move around and fade by themselves within hours. That is typical of hives.',
  },
  src: 'kemenkes',
};

// ---- The sorter: "alergi atau bukan?" -------------------------------------------------------------
// Seven yes/no questions. A yes names a suspect and what to do about it. All no (and more than 6 weeks)
// points at chronic spontaneous hives. A clue for the doctor, never a diagnosis.
export const SORTER_INTRO = {
  id: 'Banyak orang mengira biduran selalu karena alergi makanan. Pada biduran yang sudah lebih dari 6 minggu, itu jarang. 7 pertanyaan ini membantu memilah. Jawab Ya atau Tidak.',
  en: 'Many people think hives always mean a food allergy. In hives that have lasted more than 6 weeks, that is rare. These 7 questions help sort it out. Answer Yes or No.',
};

export const SORTER = [
  {
    id: 'allergy',
    q: {
      id: 'Apakah bentol muncul dalam 2 jam setelah makan makanan tertentu atau minum obat tertentu, DAN itu terjadi setiap kali?',
      en: 'Do the wheals appear within 2 hours of one particular food or medicine, AND does that happen every single time?',
    },
    name: { id: 'Mungkin alergi makanan atau obat', en: 'Possibly a food or medicine allergy' },
    advice: {
      id: 'Catat nama makanan atau obatnya, hindari dulu, dan ceritakan ke dokter. Tes alergi baru berguna kalau polanya sejelas ini.',
      en: 'Write down the food or medicine, avoid it for now, and tell your doctor. An allergy test is only useful when the pattern is this clear.',
    },
    src: 'bad',
  },
  {
    id: 'scratch',
    q: {
      id: 'Kalau kulit digaruk atau tergores, apakah muncul garis bentol dalam beberapa menit?',
      en: 'When your skin is scratched or rubbed, does a raised line appear within minutes?',
    },
    name: { id: 'Biduran karena garukan (dermografisme)', en: 'Hives from scratching (dermographism)' },
    advice: {
      id: 'Hindari menggaruk dan gesekan, pakai baju longgar. Obat biduran harian biasanya menolong.',
      en: 'Avoid scratching and friction, wear loose clothes. A daily hives tablet usually helps.',
    },
    src: 'cindu',
  },
  {
    id: 'cold',
    q: {
      id: 'Apakah bentol muncul di kulit yang kena dingin: es, air dingin, AC, angin, hujan?',
      en: 'Do wheals appear where your skin met cold: ice, cold water, air-conditioning, wind, rain?',
    },
    name: { id: 'Biduran karena dingin', en: 'Cold hives' },
    advice: {
      id: 'Lindungi kulit dari dingin. Jangan berenang sendirian di air dingin: reaksinya bisa berat. Ceritakan ke dokter.',
      en: 'Protect your skin from cold. Do not swim alone in cold water: the reaction can be severe. Tell your doctor.',
    },
    src: 'cindu',
  },
  {
    id: 'sweat',
    q: {
      id: 'Apakah muncul bentol kecil-kecil saat berkeringat: olahraga, mandi air panas, makan pedas, atau saat tegang?',
      en: 'Do small pinpoint wheals appear when you sweat: exercise, a hot shower, spicy food, or when tense?',
    },
    name: { id: 'Biduran karena keringat atau panas tubuh (kolinergik)', en: 'Hives from sweating or body heat (cholinergic)' },
    advice: {
      id: 'Mandi air suam-suam kuku, bukan panas. Dinginkan badan pelan-pelan setelah olahraga.',
      en: 'Take lukewarm showers, not hot. Cool down slowly after exercise.',
    },
    src: 'cindu',
  },
  {
    id: 'pressure',
    q: {
      id: 'Apakah muncul bengkak yang dalam atau nyeri beberapa jam setelah kulit tertekan: tali tas, ikat pinggang, duduk lama, berdiri lama?',
      en: 'Does a deep or sore swelling appear hours after pressure on the skin: a bag strap, a belt, long sitting or standing?',
    },
    name: { id: 'Biduran karena tekanan', en: 'Pressure hives' },
    advice: {
      id: 'Longgarkan ikat pinggang dan tali, pakai alas kaki empuk. Bengkaknya bisa muncul sampai 24 jam setelah tekanan.',
      en: 'Loosen belts and straps, wear cushioned shoes. The swelling can come up to 24 hours after the pressure.',
    },
    src: 'cindu',
  },
  {
    id: 'sun',
    q: {
      id: 'Apakah bentol muncul dalam beberapa menit di kulit yang kena sinar matahari?',
      en: 'Do wheals appear within minutes on skin that was in the sun?',
    },
    name: { id: 'Biduran karena sinar matahari', en: 'Sun hives' },
    advice: {
      id: 'Pakai baju lengan panjang dan topi, cari tempat teduh. Ceritakan ke dokter.',
      en: 'Wear long sleeves and a hat, keep to the shade. Tell your doctor.',
    },
    src: 'cindu',
  },
  {
    id: 'painkiller',
    q: {
      id: 'Apakah sering minum obat nyeri seperti ibuprofen, asam mefenamat, aspirin, atau natrium diklofenak?',
      en: 'Do you often take painkillers such as ibuprofen, mefenamic acid, aspirin or diclofenac?',
    },
    name: { id: 'Obat nyeri bisa memperparah', en: 'Painkillers may be making it worse' },
    advice: {
      id: 'Obat nyeri jenis itu memperparah biduran pada sampai 1 dari 4 orang. Parasetamol biasanya lebih aman. Tanyakan ke dokter atau apoteker sebelum mengganti obat.',
      en: 'Painkillers of that kind worsen hives in up to 1 in 4 people. Paracetamol is usually safer. Ask your doctor or pharmacist before changing a medicine.',
    },
    src: 'g26',
  },
];

export const SORTER_NONE = {
  chronic: {
    id: 'Semua jawabannya "tidak", dan bidurannya sudah lebih dari 6 minggu. Kemungkinan besar ini biduran kronis spontan: bukan alergi makanan, bukan karena kurang bersih, dan bukan salah siapa pun. Sel kekebalan di kulit melepas histamin dengan sendirinya. Ini bisa dikendalikan dengan obat yang diminum rutin, dan pada banyak orang hilang sendiri seiring waktu.',
    en: 'Every answer is "no", and the hives have lasted more than 6 weeks. This is most likely chronic spontaneous hives: not a food allergy, not poor hygiene, and not your fault. Immune cells in the skin release histamine by themselves. It can be controlled with a tablet taken every day, and in many people it goes away by itself in time.',
  },
  acute: {
    id: 'Semua jawabannya "tidak", dan bidurannya belum 6 minggu. Biduran yang baru sering dipicu infeksi (flu, radang tenggorokan), makanan, atau obat, lalu hilang sendiri dalam beberapa hari sampai minggu. Kalau lewat 6 minggu masih kambuh, periksa ke dokter.',
    en: 'Every answer is "no", and the hives are less than 6 weeks old. New hives are often set off by an infection (a cold, a sore throat), a food or a medicine, and go away by themselves within days to weeks. If they keep coming back after 6 weeks, see a doctor.',
  },
  src: 'g26',
};

export const SORTER_NO_ALLERGY = {
  id: 'Alergi makanan atau obat tidak tampak dari jawaban tadi: alergi muncul dalam 2 jam dan terjadi setiap kali.',
  en: 'A food or medicine allergy does not show in your answers: an allergy comes within 2 hours and happens every time.',
};

export const SORTER_NOTE = {
  id: 'Ini petunjuk untuk dibawa ke dokter, bukan diagnosis.',
  en: 'This is a clue to take to your doctor, not a diagnosis.',
};

// answers: { allergy: true, cold: false, ... }; chronic: hives for more than 6 weeks.
// -> { suspects: [sorter items answered yes], none: text or null, done: all seven answered }
export function sortResult(answers, chronic) {
  const given = answers || {};
  const suspects = SORTER.filter((item) => given[item.id] === true);
  const done = SORTER.every((item) => typeof given[item.id] === 'boolean');
  const none = done && suspects.length === 0 ? (chronic ? SORTER_NONE.chronic : SORTER_NONE.acute) : null;
  return { suspects, none, done };
}

// ---- The questions people ask ---------------------------------------------------------------------
// keys: word stems that point at the question (lower case, both languages).
export const FAQ = [
  {
    id: 'contagious',
    q: { id: 'Apakah biduran menular?', en: 'Is it contagious?' },
    a: {
      id: 'Tidak. Biduran tidak menular lewat sentuhan, handuk, baju, atau udara. Aman berdekatan dengan keluarga.',
      en: 'No. Hives do not spread by touch, towels, clothes or air. It is safe to be close to your family.',
    },
    keys: ['menular', 'nular', 'ketular', 'contagious', 'spread', 'catch it'],
    src: 'alodokter',
  },
  {
    id: 'why-long',
    q: { id: 'Kenapa tidak sembuh-sembuh?', en: 'Why does it not go away?' },
    a: {
      id: 'Biduran yang lebih dari 6 minggu disebut kronis. Biasanya tidak ada penyebab dari luar: sel kekebalan di kulit melepas histamin sendiri. Ini bukan salah siapa pun. Tujuan pengobatan adalah bebas bentol dan gatal dengan obat yang diminum rutin. Dalam 1 tahun, 21 sampai 47 dari 100 orang sudah bebas dari biduran.',
      en: 'Hives that last more than 6 weeks are called chronic. There is usually no outside cause: immune cells in the skin release histamine by themselves. It is not your fault. The goal of treatment is no wheals and no itch, with a tablet taken every day. Within 1 year, 21 to 47 in 100 people are free of it.',
    },
    keys: ['tidak sembuh', 'gak sembuh', 'ga sembuh', 'nggak sembuh', 'sembuh', 'kambuh terus', 'kronis', 'berbulan', 'bertahun', 'cure', 'go away', 'chronic', 'keeps coming', 'how long', 'sampai kapan'],
    src: 'g26',
  },
  {
    id: 'night',
    q: { id: 'Kenapa lebih parah malam hari?', en: 'Why is it worse at night?' },
    a: {
      id: 'Itu umum: bentol dan gatal pada biduran kronis sering memuncak sore dan malam, dan lebih dari separuh penderita terganggu tidurnya. Itu bukan tanda bahaya. Kamar sejuk, baju longgar, dan obat yang diminum rutin membantu. Kalau tidur terus terganggu, ceritakan ke dokter.',
      en: 'That is common: wheals and itch in chronic hives often peak in the evening and at night, and more than half of patients sleep badly because of it. It is not a danger sign. A cool room, loose clothes and a tablet taken every day help. If your sleep stays poor, tell your doctor.',
    },
    keys: ['malam', 'tidur', 'night', 'sleep', 'evening', 'sore hari'],
    src: 'sleep',
  },
  {
    id: 'food',
    q: { id: 'Makanan apa yang harus dipantang?', en: 'Which foods should I avoid?' },
    a: {
      id: 'Tidak ada daftar pantangan umum. Pada biduran kronis, makanan jarang jadi penyebab. Alergi makanan yang sebenarnya muncul dalam 2 jam setelah makan dan terjadi setiap kali. Kalau polanya begitu, hindari makanan itu dan beri tahu dokter. Kalau tidak, jangan memantang banyak makanan: itu merugikan gizi dan jarang menolong.',
      en: 'There is no general list of forbidden foods. In chronic hives food is rarely the cause. A true food allergy shows within 2 hours of eating and happens every time. If you see that pattern, avoid that food and tell your doctor. If not, do not cut out many foods: it harms your nutrition and rarely helps.',
    },
    keys: ['pantang', 'makanan', 'makan apa', 'telur', 'seafood', 'udang', 'ayam', 'ikan', 'food', 'foods', 'avoid', 'diet', 'egg', 'eat', 'alergi makan'],
    src: 'diet',
  },
  {
    id: 'bath',
    q: { id: 'Bolehkah mandi?', en: 'May I bathe?' },
    a: {
      id: 'Boleh. Pakai air sejuk atau suam-suam kuku, jangan air panas. Sabun yang lembut, lalu keringkan dengan ditepuk, jangan digosok.',
      en: 'Yes. Use cool or lukewarm water, not hot. A mild soap, then pat dry, do not rub.',
    },
    keys: ['mandi', 'air hangat', 'air panas', 'sabun', 'bath', 'shower', 'wash'],
    src: 'kemenkes',
  },
  {
    id: 'daily',
    q: { id: 'Amankah minum obat biduran tiap hari?', en: 'Is a hives tablet every day safe?' },
    a: {
      id: 'Obat biduran yang tidak bikin kantuk (misalnya cetirizine, loratadine) memang untuk diminum setiap hari, bukan hanya saat gatal. Pedoman dokter kulit dunia tidak menemukan bahaya serius dari pemakaian jangka panjang. Minum sesuai aturan dokter atau apoteker, dan jangan berhenti atau mengubah dosis sendiri.',
      en: 'Non-drowsy hives tablets (cetirizine, loratadine and the like) are meant to be taken every day, not only when it itches. The international guideline found no serious harm from long-term use. Take it as your doctor or pharmacist directs, and do not stop or change the dose on your own.',
    },
    keys: ['tiap hari', 'setiap hari', 'ketergantungan', 'kecanduan', 'jangka panjang', 'terus menerus', 'obat terus', 'ginjal', 'every day', 'daily', 'long term', 'addict', 'kidney', 'cetirizine', 'loratadine', 'antihistamin'],
    src: 'g26',
  },
  {
    id: 'ctm',
    q: { id: 'Bagaimana dengan CTM, deksametason, atau obat racikan?', en: 'What about CTM, dexamethasone or mixed pills?' },
    a: {
      id: 'CTM membuat kantuk dan tidak dianjurkan sebagai obat harian. Tablet steroid (deksametason, prednison, juga yang ada di dalam obat racikan) cepat meredakan, tetapi kalau dipakai lama efek sampingnya serius dan bentol kembali lagi. Steroid hanya untuk kambuh berat, paling lama 10 hari, dari dokter. Tanyakan obat biduran yang tidak bikin kantuk ke dokter atau apoteker.',
      en: 'CTM (chlorpheniramine) causes drowsiness and is not advised as the daily medicine. Steroid tablets (dexamethasone, prednisone, also inside mixed "racikan" pills) work fast, but used for long they have serious side effects and the wheals return. Steroids are only for a bad flare, for at most 10 days, from a doctor. Ask your doctor or pharmacist for a non-drowsy hives tablet.',
    },
    keys: ['ctm', 'deksa', 'dexa', 'racikan', 'steroid', 'prednison', 'metilprednisolon', 'ngantuk', 'kantuk', 'drowsy', 'sleepy'],
    first: true,
    src: 'g26',
  },
  {
    id: 'painkiller',
    q: { id: 'Obat nyeri apa yang aman?', en: 'Which painkiller is safe?' },
    a: {
      id: 'Ibuprofen, asam mefenamat, aspirin dan natrium diklofenak memperparah biduran pada sampai 1 dari 4 orang. Parasetamol biasanya lebih aman. Kalau minum aspirin untuk jantung, jangan berhenti sendiri: tanyakan dulu ke dokter.',
      en: 'Ibuprofen, mefenamic acid, aspirin and diclofenac worsen hives in up to 1 in 4 people. Paracetamol is usually safer. If you take aspirin for your heart, do not stop on your own: ask your doctor first.',
    },
    keys: ['obat nyeri', 'sakit kepala', 'sakit gigi', 'ibuprofen', 'mefenamat', 'aspirin', 'diklofenak', 'parasetamol', 'paracetamol', 'painkiller', 'pain'],
    src: 'g26',
  },
  {
    id: 'missed',
    q: { id: 'Bagaimana kalau lupa minum obat?', en: 'What if I forget a tablet?' },
    a: {
      id: 'Minum begitu ingat. Kalau sudah dekat waktu minum berikutnya, lewati saja yang terlupa dan lanjutkan seperti biasa. Jangan minum dobel untuk mengganti yang terlupa. Kalau sering lupa, nyalakan pengingat di sini.',
      en: 'Take it as soon as you remember. If it is nearly time for the next one, skip the missed one and carry on as usual. Never take a double amount to make up for it. If you often forget, turn on the reminder here.',
    },
    keys: ['lupa', 'kelupaan', 'terlewat', 'telat minum', 'forgot', 'forget', 'missed', 'dobel', 'double'],
    src: 'nhs',
  },
  {
    id: 'dust',
    q: { id: 'Apakah karena debu, tungau, atau bulu hewan?', en: 'Is it dust, mites or pet hair?' },
    a: {
      id: 'Pada biduran kronis, alergi terhadap debu, tungau, bulu hewan, serbuk sari atau jamur bukan penyebab yang dikenal, dan tes alergi untuk itu tidak dianjurkan sebagai pemeriksaan rutin. Kalau bentol selalu muncul dalam hitungan menit setelah menyentuh satu hal tertentu (misalnya seekor hewan), catat dan ceritakan ke dokter.',
      en: 'In chronic hives, allergy to dust, mites, pet hair, pollen or mould is not a recognised cause, and allergy tests for them are not advised as routine. If wheals always appear within minutes of touching one particular thing (an animal, for instance), note it and tell your doctor.',
    },
    keys: ['debu', 'tungau', 'bulu', 'kucing', 'anjing', 'serbuk', 'jamur', 'kasur', 'dust', 'mite', 'mites', 'pet', 'cat', 'dog', 'pollen', 'mould', 'mold', 'tes alergi', 'allergy test'],
    src: 'g26',
  },
  {
    id: 'pregnant',
    q: { id: 'Bagaimana kalau hamil atau menyusui?', en: 'What if I am pregnant or breastfeeding?' },
    a: {
      id: 'Bicarakan dulu dengan dokter atau bidan sebelum minum obat apa pun. Pedoman menyebut loratadine dan cetirizine sebagai pilihan yang paling banyak datanya untuk ibu hamil dan menyusui; CTM dihindari. Dosisnya dokter yang menentukan.',
      en: 'Talk to your doctor or midwife before taking any medicine. The guideline names loratadine and cetirizine as the options with the most data in pregnancy and breastfeeding; CTM is avoided. The doctor sets the dose.',
    },
    keys: ['hamil', 'menyusui', 'kehamilan', 'busui', 'bumil', 'asi', 'pregnan', 'breastfeed', 'nursing'],
    src: 'g26',
  },
  {
    id: 'child',
    q: { id: 'Bagaimana kalau anak yang biduran?', en: 'What if my child has hives?' },
    a: {
      id: 'Pengobatannya sama arahnya: obat biduran yang tidak bikin kantuk, dengan dosis menurut umur dan berat badan. Dosis anak harus dari dokter atau apoteker, jangan dikira-kira. Biduran pada anak sering muncul saat flu atau infeksi dan hilang sendiri dalam beberapa hari.',
      en: 'The approach is the same: a non-drowsy hives medicine, dosed by age and weight. A child\'s dose must come from a doctor or pharmacist, never a guess. Hives in children often come with a cold or infection and go within days.',
    },
    keys: ['anak', 'bayi', 'balita', 'child', 'kid', 'baby', 'toddler'],
    src: 'g26',
  },
  {
    id: 'cold',
    q: { id: 'Apakah ini alergi dingin?', en: 'Is this a cold allergy?' },
    a: {
      id: 'Bisa jadi, kalau bentolnya muncul di kulit yang kena dingin (es, air dingin, AC, angin) dalam beberapa menit. Lindungi kulit dari dingin dan jangan berenang sendirian di air dingin, karena reaksinya bisa berat. Dokter bisa memastikannya dengan tes es batu. Aplikasi Reda punya panduan tes itu dengan foto.',
      en: 'It may be, if wheals appear within minutes where the skin met cold (ice, cold water, air-conditioning, wind). Protect your skin from cold and do not swim alone in cold water, because the reaction can be severe. A doctor can confirm it with an ice-cube test. The Reda app has a photo guide to that test.',
    },
    keys: ['dingin', 'ac', 'hujan', 'angin', 'cold', 'es batu', 'ice'],
    src: 'cindu',
  },
  {
    id: 'stress',
    q: { id: 'Apakah stres berpengaruh?', en: 'Does stress matter?' },
    a: {
      id: 'Ya. Stres memperparah biduran pada sampai 1 dari 3 orang, dan kurang tidur juga. Itu bukan berarti bidurannya "hanya pikiran": penyakitnya nyata di kulit. Istirahat cukup dan cara menenangkan diri membantu, di samping obat.',
      en: 'Yes. Stress worsens hives in up to 1 in 3 people, and so does poor sleep. That does not mean it is "all in your head": the disease is real, in the skin. Enough rest and ways to calm down help, alongside the medicine.',
    },
    keys: ['stres', 'stress', 'pikiran', 'cemas', 'capek', 'lelah', 'anxious', 'anxiety', 'tired', 'worry'],
    src: 'g26',
  },
  {
    id: 'doctor',
    q: { id: 'Kapan harus ke dokter, dan dokter apa?', en: 'When should I see a doctor, and which one?' },
    a: {
      id: 'Periksa kalau: biduran sudah lebih dari 6 minggu; masih kambuh setelah 2 sampai 4 minggu minum obat rutin; ada bengkak di bibir atau mata; satu bentol menetap lebih dari 24 jam atau meninggalkan lebam; atau ada demam dan nyeri sendi. Mulai dari puskesmas atau dokter umum; kalau perlu dirujuk ke dokter spesialis kulit (Sp.KK / Sp.DVE) atau alergi-imunologi. Bawa catatan dan foto dari sini.',
      en: 'See a doctor if: the hives have lasted more than 6 weeks; they still come back after 2 to 4 weeks of a daily tablet; your lips or eyelids swell; a single wheal stays more than 24 hours or leaves a bruise; or you have fever and joint pain. Start with a GP; if needed you are referred to a dermatologist or an allergist. Bring your notes and photos from here.',
    },
    keys: ['dokter', 'periksa', 'berobat', 'spesialis', 'puskesmas', 'rumah sakit', 'doctor', 'specialist', 'dermatolog', 'clinic', 'hospital', 'bpjs'],
    src: 'g26',
  },
  {
    id: 'injection',
    q: { id: 'Apa itu suntik biduran?', en: 'What is the hives injection?' },
    a: {
      id: 'Untuk biduran kronis yang belum terkendali dengan obat tablet, dokter spesialis bisa memberi suntikan omalizumab tiap 4 minggu. Itu berbeda dengan suntikan steroid, yang hanya meredakan sebentar dan tidak untuk dipakai rutin. Tanyakan ke dokter spesialis apakah itu diperlukan.',
      en: 'For chronic hives that tablets do not control, a specialist can give an omalizumab injection every 4 weeks. That is different from a steroid shot, which only helps briefly and is not for routine use. Ask a specialist whether you need it.',
    },
    keys: ['suntik', 'injeksi', 'omalizumab', 'xolair', 'injection', 'shot'],
    src: 'g26',
  },
];

// The best matching question for what someone typed, or null. Longer keys count more.
export function findAnswer(text) {
  const words = ' ' + String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
  let best = null;
  let bestScore = 0;
  for (const item of FAQ) {
    let score = 0;
    for (const key of item.keys) {
      if (words.includes(' ' + key + ' ') || (key.length >= 5 && words.includes(key))) score += key.includes(' ') ? 3 : key.length >= 6 ? 2 : 1;
    }
    // A question that names one of these medicines is about that medicine, whatever else it says.
    if (item.first && score > 0) score += 5;
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return best;
}

// The whole guide as one text: what a model may answer from, and nothing else.
export function guideText(lang) {
  const pick = (text) => text[lang] || text.id;
  const lines = [];
  for (const item of FAQ) lines.push('Q: ' + pick(item.q), 'A: ' + pick(item.a), '');
  for (const item of SORTER) lines.push(pick(item.name) + ': ' + pick(item.advice));
  lines.push('', pick(SORTER_NONE.chronic), pick(SORTER_NONE.acute), '', pick(RELIEF.title) + ':', ...pick(RELIEF.steps), '', pick(DANGER.title) + ':', ...pick(DANGER.signs), pick(DANGER.act));
  return lines.join('\n');
}
