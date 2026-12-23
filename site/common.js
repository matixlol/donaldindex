export const $ = (selector) => document.querySelector(selector);
const params = new URLSearchParams(location.search);
const primaryLanguage = (navigator.languages?.[0] || navigator.language || 'en').toLowerCase();
const requested = params.get('lang');
const lang =
  requested === 'es'
    ? 'es'
    : requested === 'en'
      ? 'en'
      : primaryLanguage.startsWith('es')
        ? 'es'
        : 'en';
export const es = lang === 'es';
const locale = es ? 'es-AR' : 'en-US';
document.documentElement.lang = es ? 'es-AR' : 'en';

export const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
export const link = (url, name) =>
  `<a target="_blank" rel="noopener" href="${esc(url)}">${esc(name)} ↗</a>`;
export const number = (value) => value.toLocaleString(locale, { maximumFractionDigits: 6 });
export const dollars = (value) =>
  `$${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const monthsEs = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const dateText = (value) => {
  if (!es || !value) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return `${parsed.getUTCDate()} ${monthsEs[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
};

export const shared = es
  ? {
      about: 'Fuentes y método',
      diffHeading: 'vs Argentina',
      credit: 'un proyecto de <a href="https://mati.lol">mati.lol</a>',
      close: 'Cerrar',
      sourcesMethod: 'Fuentes y método',
      offer: 'Oferta',
      regularPrice: 'Precio regular',
    }
  : {
      about: 'Sources & method',
      diffHeading: 'vs Argentina',
      credit: 'a <a href="https://mati.lol">mati.lol</a> project',
      close: 'Close',
      sourcesMethod: 'Sources & method',
      offer: 'Offer',
      regularPrice: 'Regular price',
    };

export const menuName = (menu) => (es ? menu.nameEs || menu.name : menu.name);
export const noteFor = (menu) => (es ? menu.noteEs : menu.note);

const offerTooltip = $('#offer-tooltip');
let tipTarget = null;

export function hideTip() {
  offerTooltip.hidden = true;
  tipTarget = null;
}

function showTip(target, force = false) {
  if (!target?.dataset.tip) return hideTip();
  if (!force && tipTarget === target && !offerTooltip.hidden) return;
  tipTarget = target;
  offerTooltip.textContent = target.dataset.tip;
  offerTooltip.style.left = '0px';
  offerTooltip.style.top = '0px';
  offerTooltip.hidden = false;
  const rect = target.getBoundingClientRect();
  const box = offerTooltip.getBoundingClientRect();
  let left = rect.left + rect.width / 2 - box.width / 2;
  left = Math.min(Math.max(12, left), window.innerWidth - box.width - 12);
  let top = rect.top - box.height - 8;
  if (top < 8) top = rect.bottom + 8;
  offerTooltip.style.left = `${Math.round(left)}px`;
  offerTooltip.style.top = `${Math.round(top)}px`;
}

document.addEventListener('pointerover', (event) => {
  const target = event.target.closest?.('mark[data-tip]');
  if (target) showTip(target);
});
document.addEventListener('pointerout', (event) => {
  const target = event.target.closest?.('mark[data-tip]');
  if (target && !target.contains(event.relatedTarget)) hideTip();
});
document.addEventListener('focusin', (event) => {
  const target = event.target.closest?.('mark[data-tip]');
  if (target) showTip(target);
});
document.addEventListener('focusout', (event) => {
  if (event.target.closest?.('mark[data-tip]')) hideTip();
});
const repositionTip = () => {
  if (tipTarget) showTip(tipTarget, true);
};
window.addEventListener('scroll', repositionTip, true);
window.addEventListener('resize', repositionTip);

export const offerBadge = (tip, label) =>
  `<mark class="offer-badge" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${label}</mark>`;

export function change(difference) {
  const delta = Math.round(difference * 10) / 10;
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `<strong class="${delta < 0 ? 'less' : delta > 0 ? 'more' : ''}">${sign}${number(Math.abs(delta))}%</strong>`;
}

export function showStatus(date) {
  $('#status').textContent = es
    ? `Precios relevados el ${dateText(date)}`
    : `Prices checked ${date}`;
}

export function showSources(html) {
  $('article').innerHTML = html;
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}

export function setupPage(text) {
  document.title = text.title;
  $('h1').textContent = text.heading;
  $('#hero-subtitle').innerHTML = text.hero;
  $('#about-label').textContent = text.about;
  $('dialog button').ariaLabel = text.close;
  $('#credit').innerHTML = text.credit;
  $('#tabs [href="/franui"]').textContent = es ? 'Índice Franuí' : 'Franuí Index';
  // A language picked with ?lang must survive moving between pages.
  if (requested) for (const tab of document.querySelectorAll('#tabs a')) tab.search = `?lang=${lang}`;
  const language = $('#language');
  language.textContent = es ? 'English' : 'Español';
  language.lang = language.hreflang = es ? 'en' : 'es';
  language.href = `?lang=${language.lang}`;
}
