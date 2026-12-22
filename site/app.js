import { groups, menus, observed, quote, rates, reference } from './data.js';
import { appdata } from './appdata.js';

const $ = (selector) => document.querySelector(selector);
const country = $('#country');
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
const es = lang === 'es';
const locale = es ? 'es-AR' : 'en-US';
document.documentElement.lang = es ? 'es-AR' : 'en';

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const link = (url, name) =>
  `<a target="_blank" rel="noopener" href="${esc(url)}">${esc(name)} ↗</a>`;
const number = (value) => value.toLocaleString(locale, { maximumFractionDigits: 6 });
const dollars = (value) =>
  `$${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const monthsEs = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const dateText = (value) => {
  if (!es || !value) return value;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return `${parsed.getUTCDate()} ${monthsEs[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
};
// Regular meals lead; large sizes and Happy Meals go last so they don't bury the burgers.
const isExtraMeal = ([id]) => /^happy|Large$/.test(id);
const items = Object.values(groups)
  .flat()
  .sort((a, b) => isExtraMeal(a) - isExtraMeal(b));
const offerTooltip = $('#offer-tooltip');
let category = 'all';
let tipTarget = null;

const T = es
  ? {
      title: 'Donald Index · Precios de McDonald’s alrededor del mundo',
      hero: '¿Cómo se comparan los precios de McDonald’s en Buenos Aires <br />con el resto del mundo?',
      about: 'Fuentes y método',
      settingsAria: 'Opciones de comparación',
      compareAria: 'Comparar con',
      menuCategories: 'Categorías del menú',
      includeOffers: 'Incluir ofertas',
      sortBy: 'Ordenar por',
      sortOptions: ['Orden del menú', 'Mayor diferencia', 'Precio más bajo', 'Precio más alto'],
      itemHeading: 'Producto',
      diffHeading: 'vs Argentina',
      disclaimer: 'Proyecto independiente. Sin afiliación con McDonald’s.',
      close: 'Cerrar',
      sourcesMethod: 'Fuentes y método',
      categories: {
        all: 'Todos los productos',
        Burgers: 'Hamburguesas',
        Chicken: 'Pollo',
        Sides: 'Acompañamientos',
        Drinks: 'Bebidas',
        Desserts: 'Postres',
        Combos: 'Combos',
      },
      menusOfficial: 'Menús de McDonald’s',
      menusGuides: 'Guías de precios de terceros',
      sandwichOnly: 'Solo sándwich',
      offer: 'Oferta',
      lunch: 'Almuerzo',
      regular: 'precio regular',
      regularPrice: 'Precio regular',
      weekdays: 'Solo almuerzo de días hábiles.',
      daily: (hours, end) => `Todos los días, ${hours}, hasta el ${end}.`,
      method: (rate) =>
        `Precios convertidos a dólares al tipo de cambio oficial (1 USD = ${rate} ARS). Los tamaños y las recetas varían según el país.`,
      offersNote: 'Las ofertas son las públicas de cada menú, no los cupones personales de la app.',
    }
  : {
      title: 'Donald Index · McDonald’s prices around the world',
      hero: 'How do McDonald’s prices in Buenos Aires compare <br />with the rest of the world?',
      about: 'Sources & method',
      settingsAria: 'Comparison settings',
      compareAria: 'Compare against',
      menuCategories: 'Menu categories',
      includeOffers: 'Include offers',
      sortBy: 'Sort by',
      sortOptions: ['Menu order', 'Biggest gap', 'Lowest price', 'Highest price'],
      itemHeading: 'Menu item',
      diffHeading: 'vs Argentina',
      disclaimer: 'Independent project. Not affiliated with McDonald’s.',
      close: 'Close',
      sourcesMethod: 'Sources & method',
      categories: {
        all: 'All items',
        Burgers: 'Burgers',
        Chicken: 'Chicken',
        Sides: 'Sides',
        Drinks: 'Drinks',
        Desserts: 'Desserts',
        Combos: 'Combos',
      },
      menusOfficial: 'McDonald’s menus',
      menusGuides: 'Third-party price guides',
      sandwichOnly: 'Sandwich only',
      offer: 'Offer',
      lunch: 'Lunch',
      regular: 'regular',
      regularPrice: 'Regular price',
      weekdays: 'Weekday lunch only.',
      daily: (hours, end) => `Daily ${hours}, until ${end}.`,
      method: (rate) =>
        `Prices are converted to dollars at the official rate (1 USD = ${rate} ARS). Sizes and recipes vary by country.`,
      offersNote: 'Offers are the public ones on each menu, not personal app coupons.',
    };

const sourceEs = {
  'McDonald’s App': 'App de McDonald’s',
  'McDonald’s Japan official menu': 'Menú oficial de McDonald’s Japón',
  'McDonald’s Philippines': 'McDonald’s Filipinas',
  'MCD Menu Malaysia': 'Guía MCD Menu Malaysia',
};
const sourceLabel = (source) => (es ? sourceEs[source] || source : source);
const menuName = (menu) => (es ? menu.nameEs || menu.name : menu.name);
const noteFor = (menu) => (es ? menu.noteEs : menu.note);

function setupStatic() {
  document.title = T.title;
  $('#hero-subtitle').innerHTML = T.hero;
  $('#about-label').textContent = T.about;
  $('#settings').ariaLabel = T.settingsAria;
  country.ariaLabel = T.compareAria;
  $('nav').ariaLabel = T.menuCategories;
  $('#offer-label').textContent = T.includeOffers;
  const sortSelect = $('#sort select');
  sortSelect.ariaLabel = T.sortBy;
  sortSelect.innerHTML = T.sortOptions.map((label) => `<option>${esc(label)}</option>`).join('');
  $('#item-heading').textContent = T.itemHeading;
  $('#diff-heading').textContent = T.diffHeading;
  $('#disclaimer').textContent = T.disclaimer;
  $('dialog button').ariaLabel = T.close;
}

for (const official of [true, false]) {
  const group = document.createElement('optgroup');
  group.label = official ? T.menusOfficial : T.menusGuides;
  for (const [code, menu] of Object.entries(menus)) {
    if (Boolean(menu.official) === official) group.append(new Option(menuName(menu), code));
  }
  country.append(group);
}

function hideTip() {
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

function pricesFor(id, price) {
  const include = $('#discounts').checked;
  return {
    ar: quote('AR', id, price, include),
    foreign: quote(country.value, id, menus[country.value].prices[id], include),
  };
}

function cell(quote, usd, currency) {
  let badge = '';
  if (quote.offer) {
    const label = country.value === 'JP' && currency === 'JPY' ? T.lunch : T.offer;
    const terms =
      quote.offer.terms.length > 300
        ? `${quote.offer.terms.slice(0, 299).trimEnd()}…`
        : quote.offer.terms;
    const tip = `${quote.offer.name} · ${currency} ${number(quote.offer.price)} (${T.regular} ${number(quote.regular)}) · ${terms} · ${dateText(quote.offer.date || observed)}`;
    badge = `<mark class="offer-badge" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${label}</mark>`;
  }
  return `<td>${dollars(usd)} ${badge}<small>${esc(currency)} ${currency === 'USD' ? '' : number(quote.price)}</small></td>`;
}

function render() {
  hideTip();
  const menu = menus[country.value];
  const ars = rates.Official.sell;
  const date = menu.date || observed;
  $('#flag').textContent = menu.flag;
  $('#other').innerHTML = `${menu.flag} <span>${esc(menuName(menu))}</span><b>${esc(country.value)}</b>`;
  const matched = items.filter(([id]) => id in menu.prices);
  const visible = matched.filter(
    (item) => category === 'all' || groups[category]?.includes(item),
  );
  const rows = visible.map(([id, name, local, price, image]) => {
    const { ar, foreign } = pricesFor(id, price);
    const here = ar.price / ars,
      there = foreign.price / menu.perDollar;
    return { id, name, local, ar, foreign, image, here, there, difference: (there / here - 1) * 100 };
  });
  const order = $('#sort select').selectedIndex;
  if (order === 1) rows.sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
  if (order === 2) rows.sort((a, b) => a.there - b.there);
  if (order === 3) rows.sort((a, b) => b.there - a.there);
  $('#context').textContent = noteFor(menu);
  $('tbody').innerHTML = rows
    .map(({ id, name, local, ar, foreign, image, here, there, difference }) => {
      const delta = Math.round(difference * 10) / 10;
      const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
      const displayName = es ? local : name;
      const sub = es
        ? local === name
          ? T.sandwichOnly
          : name
        : local === name
          ? T.sandwichOnly
          : local;
      return `<tr><th scope="row"><button data-id="${esc(id)}" aria-label="${esc(displayName)}: ${es ? 'fuentes de precios' : 'price sources'}">
      <img alt="" src="images/${esc(image)}.webp"><span>${esc(displayName)}<small>${esc(sub)}</small></span></button></th>
      ${cell(ar, here, 'ARS')}
      ${cell(foreign, there, menu.currency)}
      <td><strong class="${delta < 0 ? 'less' : delta > 0 ? 'more' : ''}">${sign}${number(Math.abs(delta))}%</strong><em>›</em></td></tr>`;
    })
    .join('');
  $('#status').textContent = es
    ? `Precios relevados el ${dateText(date)}`
    : `Prices checked ${date}`;
}

function setMenu() {
  category = 'all';
  const prices = menus[country.value].prices;
  const tabs = Object.keys(groups).filter((key) => groups[key].some(([id]) => id in prices));
  $('nav').innerHTML = ['all', ...tabs]
    .map((key) => {
      const label = T.categories[key] || key;
      const count = key === 'all' ? ` <b>${Object.keys(prices).length}</b>` : '';
      return `<button data-category="${esc(key)}" aria-pressed="${key === category}">${esc(label)}${key === category ? count : ''}</button>`;
    })
    .join('');
  $('nav').scrollLeft = 0;
  render();
}

function offerInfo({ offer, regular }, currency) {
  if (!offer) return '';
  const [, end, hours] = offer.terms.match(/ to (\S+), daily (\S+)/) || [];
  const when = hours
    ? T.daily(hours, dateText(end))
    : offer.terms.includes('weekday lunch')
      ? T.weekdays
      : '';
  return `<p>${link(offer.url, offer.name)}<br>${T.regularPrice}: ${esc(currency)} ${number(regular)}. ${esc(when)}</p>`;
}

function sources(item) {
  const menu = menus[country.value];
  const [id, name, local, price] = item || [];
  const { ar, foreign } = item ? pricesFor(id, price) : {};
  const amount = (quote, currency) => (item ? `<b>${esc(currency)} ${number(quote.price)}</b>` : '');
  const source = (url, label, date) => `<p>${link(url, sourceLabel(label))} · ${esc(dateText(date))}</p>`;
  $('article').innerHTML = `<h2 id="heading">${esc(item ? (es ? local : name) : T.sourcesMethod)}</h2>
    <h3>🇦🇷 Argentina ${amount(ar, 'ARS')}</h3>
    <p>Obelisco, Av. Corrientes 992.</p>
    ${item ? offerInfo(ar, 'ARS') : ''}
    ${source(reference, appdata.AR.source, appdata.AR.date)}
    <h3>${menu.flag} ${esc(menuName(menu))} ${amount(foreign, menu.currency)}</h3>
    <p>${esc(noteFor(menu))}</p>
    ${item ? offerInfo(foreign, menu.currency) : ''}
    ${source(menu.url + (menu.paths?.[id] || ''), menu.source, menu.date || observed)}
    ${item ? '' : `<hr><p>${esc(T.method(number(rates.Official.sell)))}</p><p>${esc(T.offersNote)}</p>`}`;
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}

country.onchange = setMenu;
$('#discounts').onchange = render;
$('#sort select').onchange = render;
$('nav').onclick = (event) => {
  const tab = event.target.closest('button');
  if (!tab) return;
  $('nav [aria-pressed=true]').ariaPressed = 'false';
  tab.ariaPressed = 'true';
  category = tab.dataset.category;
  render();
};
$('#about').onclick = () => sources();
$('tbody').onclick = (event) => {
  const id = event.target.closest('tr').querySelector('button').dataset.id;
  sources(items.find((item) => item[0] === id));
};
setupStatic();
setMenu();
