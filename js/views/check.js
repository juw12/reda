// The guided parts, made for people who are not at home with apps: one question a screen, large buttons,
// nothing to type. The check-in saves after two taps; the sorter is the bot's "alergi atau bukan?" (js/guide.js).
import { entries as entryStore, prefs } from '../store.js';
import { t, L } from '../i18n.js';
import { esc, icon, scaleMark, $, $$ } from '../ui.js';
import { isoDate } from '../logic.js';
import { UAS_WHEALS, UAS_ITCH } from '../content.js';
import { SORTER, SORTER_INTRO, SORTER_NOTE, SORTER_NO_ALLERGY, sortResult, FAQ, RELIEF, SRC } from '../guide.js';

export const BOT_URL = 'https://t.me/Biduran_Sembuh_Bot';

function bigChoices(options, name) {
  return `<div class="big-choices">${options.map((option) => `
    <button class="big-choice" data-${name}="${option.v}">
      ${scaleMark(option.v)}
      <span class="choice-text"><strong>${esc(L(option))}</strong><small>${esc(L(option.hint))}</small></span>
    </button>`).join('')}</div>`;
}

const dayWords = (score) => t(score === 0 ? 'dayFree' : score <= 2 ? 'dayMild' : score <= 4 ? 'dayModerate' : 'daySevere');

// #/check/<iso>: wheals, then itch, then saved. Two taps.
export function renderCheck(main, iso, step = 'wheals', wheals = null) {
  const today = isoDate(new Date());
  const head = `
    <header class="page-head with-back">
      <a class="icon-btn" href="#/" aria-label="${esc(t('back'))}">${icon('back')}</a>
      <div><p class="eyebrow">${esc(iso === today ? t('today') : iso)}</p><h1>${esc(t('checkinTitle'))}</h1></div>
    </header>`;
  if (step === 'done') {
    const entry = entryStore.get(iso);
    main.innerHTML = `
      <div class="page guided">
        ${head}
        <section class="card saved-card" id="check-saved">
          <p class="saved-mark">${icon('check', 28)}</p>
          <h2 class="card-title">${esc(t('saved'))}. ${esc(dayWords(entry.wheals + entry.itch))}</h2>
          <p class="muted">${esc(t('checkMore'))}</p>
          <div class="stack">
            ${entry.angio ? '' : `<button class="btn ghost wide" id="check-swell">${esc(t('checkSwell'))}</button>`}
            <a class="btn ghost wide" href="#/log/${iso}">${esc(t('checkFactors'))}</a>
            <a class="btn primary wide" href="#/" id="check-done">${esc(t('checkDone'))}</a>
          </div>
        </section>
      </div>`;
    const swell = $('#check-swell', main);
    if (swell) swell.addEventListener('click', () => renderCheck(main, iso, 'throat'));
    return;
  }
  if (step === 'throat') {
    main.innerHTML = `
      <div class="page guided">
        ${head}
        <section class="card">
          <h2 class="q-big">${esc(t('checkThroatQ'))}</h2>
          <div class="big-choices">
            <button class="big-choice" data-throat="0"><span class="choice-text"><strong>${esc(t('checkThroatNo'))}</strong></span></button>
            <button class="big-choice danger-choice" data-throat="1"><span class="choice-text"><strong>${esc(t('checkThroatYes'))}</strong></span></button>
          </div>
        </section>
      </div>`;
    $$('[data-throat]', main).forEach((button) => button.addEventListener('click', () => {
      const throat = button.dataset.throat === '1';
      entryStore.put(iso, { ...entryStore.get(iso), angio: true, throat });
      // A swollen throat is the emergency card on Today; anything else goes back to what was saved.
      if (throat) location.hash = '#/';
      else renderCheck(main, iso, 'done');
    }));
    return;
  }
  const asking = step === 'itch' ? 'itch' : 'wheals';
  main.innerHTML = `
    <div class="page guided">
      ${head}
      <section class="card">
        <p class="eyebrow">${esc(t('stepOf', { a: asking === 'itch' ? 2 : 1, b: 2 }))}</p>
        <h2 class="q-big">${esc(t(asking === 'itch' ? 'itchQ' : 'whealsQ'))}</h2>
        ${bigChoices(asking === 'itch' ? UAS_ITCH : UAS_WHEALS, asking)}
      </section>
    </div>`;
  $$('[data-wheals]', main).forEach((button) => button.addEventListener('click', () => renderCheck(main, iso, 'itch', Number(button.dataset.wheals))));
  $$('[data-itch]', main).forEach((button) => button.addEventListener('click', () => {
    const before = entryStore.get(iso) || { factors: [], photos: [] };
    entryStore.put(iso, { ...before, wheals, itch: Number(button.dataset.itch) });
    renderCheck(main, iso, 'done');
  }));
}

// #/sorter: how long, then seven yes/no questions, then what they point at.
export function renderSorter(main, index = -1) {
  const kept = prefs.get().sorter || {};
  const head = `
    <header class="page-head with-back">
      <a class="icon-btn" href="#/pattern" aria-label="${esc(t('back'))}">${icon('back')}</a>
      <h1>${esc(t('sorterTitle'))}</h1>
    </header>`;
  if (index === 'result') {
    const result = sortResult(kept.answers, kept.chronic);
    // No answers yet (the address was opened by hand): start with the first question.
    if (!result.done) return renderSorter(main, -1);
    main.innerHTML = `
      <div class="page guided">
        ${head}
        <section class="card" id="sorter-result">
          <h2 class="card-title">${esc(t('sorterResult'))}</h2>
          ${result.suspects.map((item) => `<div class="suspect"><strong>${esc(L(item.name))}</strong><p>${esc(L(item.advice))}</p></div>`).join('')}
          ${result.none ? `<p>${esc(L(result.none))}</p>` : kept.answers && kept.answers.allergy === false ? `<p class="note">${esc(L(SORTER_NO_ALLERGY))}</p>` : ''}
          <p class="note">${esc(L(SORTER_NOTE))}</p>
          <div class="stack">
            <a class="btn primary wide" href="#/tests">${esc(t('sorterTests'))}</a>
            <button class="btn ghost wide" id="sorter-again">${esc(t('sorterAgain'))}</button>
          </div>
        </section>
      </div>`;
    $('#sorter-again', main).addEventListener('click', () => {
      prefs.set({ sorter: {} });
      renderSorter(main, -1);
    });
    return;
  }
  if (index === -1) {
    main.innerHTML = `
      <div class="page guided">
        ${head}
        <section class="card">
          <p class="lead">${esc(L(SORTER_INTRO))}</p>
          <h2 class="q-big">${esc(t('sorterSince'))}</h2>
          <div class="big-choices">
            <button class="big-choice" data-chronic="0"><span class="choice-text"><strong>${esc(t('sorterSinceNo'))}</strong></span></button>
            <button class="big-choice" data-chronic="1"><span class="choice-text"><strong>${esc(t('sorterSinceYes'))}</strong></span></button>
          </div>
        </section>
      </div>`;
    $$('[data-chronic]', main).forEach((button) => button.addEventListener('click', () => {
      prefs.set({ sorter: { chronic: button.dataset.chronic === '1', answers: {} } });
      renderSorter(main, 0);
    }));
    return;
  }
  const item = SORTER[index];
  main.innerHTML = `
    <div class="page guided">
      ${head}
      <section class="card">
        <p class="eyebrow">${esc(t('stepOf', { a: index + 1, b: SORTER.length }))}</p>
        <h2 class="q-big">${esc(L(item.q))}</h2>
        <div class="big-choices two">
          <button class="big-choice" data-answer="y"><span class="choice-text"><strong>${esc(t('yes'))}</strong></span></button>
          <button class="big-choice" data-answer="n"><span class="choice-text"><strong>${esc(t('no'))}</strong></span></button>
        </div>
      </section>
    </div>`;
  $$('[data-answer]', main).forEach((button) => button.addEventListener('click', () => {
    const now = prefs.get().sorter || {};
    prefs.set({ sorter: { ...now, answers: { ...(now.answers || {}), [item.id]: button.dataset.answer === 'y' } } });
    renderSorter(main, index + 1 < SORTER.length ? index + 1 : 'result');
  }));
}

// On the Triggers tab: the way into the sorter, or its result once it is done.
export function sorterCard() {
  const kept = prefs.get().sorter || {};
  const done = sortResult(kept.answers, kept.chronic).done;
  return `
    <section class="card sorter-card">
      <h2 class="card-title">${esc(t('sorterTitle'))}</h2>
      <p>${esc(L(SORTER_INTRO))}</p>
      <a class="btn primary wide" href="#/sorter${done ? '/result' : ''}">${esc(t(done ? 'sorterSee' : 'sorterStart'))}</a>
    </section>`;
}

// On Today: what to do in the next 15 minutes.
export function reliefCard() {
  return `
    <details class="card fold relief">
      <summary>${esc(L(RELIEF.title))}</summary>
      <ol>${L(RELIEF.steps).map((step) => `<li>${esc(step)}</li>`).join('')}</ol>
      <p class="muted small">${esc(L(RELIEF.after))}</p>
    </details>`;
}

// On Today and in Settings: reminders come from the Telegram bot, because a web app cannot ring when closed.
export function botCard() {
  return `
    <section class="card bot-card">
      <h2 class="card-title">${esc(t('botTitle'))}</h2>
      <p>${esc(t('botBody'))}</p>
      <a class="btn ghost wide" href="${BOT_URL}?start=app" target="_blank" rel="noopener">${esc(t('botOpen'))}</a>
      <p class="muted small">${esc(t('botNote'))}</p>
    </section>`;
}

// Under Care: the questions people ask, each with its source.
export function faqCard() {
  return `
    <section class="card faq">
      <h2 class="card-title">${esc(t('faqTitle'))}</h2>
      ${FAQ.map((item) => `
        <details class="fold">
          <summary>${esc(L(item.q))}</summary>
          <p>${esc(L(item.a))}</p>
          <p class="muted small">${esc(t('sourceWord'))}: <a href="${SRC[item.src].url}" target="_blank" rel="noopener">${esc(SRC[item.src].label)}</a></p>
        </details>`).join('')}
    </section>`;
}
