import { groups, menus, observed, quote, rates, reference } from './data.js';
import { appdata } from './appdata.js';
import { checked, perDollar, shops } from './franui.js';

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
      franui: {
        title: 'Índice Franuí · Precios de Franuí alrededor del mundo',
        heading: 'Índice Franuí',
        hero: '¿Dónde sale más barato un pote de Franuí: <br />en Argentina o en el resto del mundo?',
        disclaimer: 'Proyecto independiente. Sin afiliación con Franuí.',
        country: 'País',
        price: 'Pote de 150 g',
        baseline: 'Base',
        cheapest: (count) => `El más barato de ${count} países`,
        context:
          'El precio más bajo que encontramos en grandes cadenas de supermercados de cada país, con las ofertas por unidad incluidas.',
        method: (rate) =>
          `Precios convertidos a dólares con las cotizaciones del ${dateText(checked)} (1 USD = ${rate} ARS, tipo de cambio oficial).`,
        rules:
          'Tomamos el precio de un solo pote, en stock, de los sitios de grandes cadenas y supermercados online. No contamos almacenes chicos, mayoristas, promociones por cantidad ni descuentos con tarjeta o membresía.',
      },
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
      franui: {
        title: 'Franuí Index · Franuí prices around the world',
        heading: 'Franuí Index',
        hero: 'Is a tub of Franuí cheaper in Argentina <br />or in the rest of the world?',
        disclaimer: 'Independent project. Not affiliated with Franuí.',
        country: 'Country',
        price: '150 g tub',
        baseline: 'Baseline',
        cheapest: (count) => `Cheapest of ${count} countries`,
        context:
          'The lowest price we found at big supermarket chains in each country, including single-tub offers.',
        method: (rate) =>
          `Prices are converted to dollars at ${checked} rates (1 USD = ${rate} ARS, the official rate).`,
        rules:
          'We take the price of one tub in stock from the websites of big chains and online supermarkets. Small grocers, wholesalers, multi-buy deals and card or membership discounts don’t count.',
      },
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
  $('#tabs [href="#franui"]').textContent = T.franui.heading;
  $('#franui-country').textContent = T.franui.country;
  $('#franui-price').textContent = T.franui.price;
  $('#franui-diff').textContent = T.diffHeading;
  $('#franui-context').textContent = T.franui.context;
  $('dialog button').ariaLabel = T.close;
  const language = $('#language');
  language.textContent = es ? 'English' : 'Español';
  language.lang = language.hreflang = es ? 'en' : 'es';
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

const offerBadge = (tip, label) =>
  `<mark class="offer-badge" tabindex="0" data-tip="${esc(tip)}" aria-label="${esc(tip)}">${label}</mark>`;

function change(difference) {
  const delta = Math.round(difference * 10) / 10;
  const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
  return `<strong class="${delta < 0 ? 'less' : delta > 0 ? 'more' : ''}">${sign}${number(Math.abs(delta))}%</strong>`;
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
    badge = offerBadge(tip, label);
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
      <td>${change(difference)}<em>›</em></td></tr>`;
    })
    .join('');
  showStatus(date);
}

function showStatus(date) {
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

const franuiUsd = (shop) => shop.price / perDollar[shop.currency];

function renderFranui() {
  hideTip();
  const base = franuiUsd(shops.AR);
  const rows = Object.entries(shops).sort(([, a], [, b]) => franuiUsd(a) - franuiUsd(b));
  const [, cheapest] = rows.find(([code]) => code !== 'AR');
  const card = (shop, label) =>
    `<div class="base"><span class="flag">${shop.flag}</span><div>${esc(menuName(shop))} ${dollars(franuiUsd(shop))}<small>${esc(label)}</small></div></div>`;
  $('#franui-summary').innerHTML =
    `${card(shops.AR, shops.AR.store)}<i>vs</i>${card(cheapest, T.franui.cheapest(rows.length - 1))}`;
  $('#franui-rows').innerHTML = rows
    .map(([code, shop]) => {
      const tip = `${T.regularPrice}: ${shop.currency} ${number(shop.regular ?? 0)}`;
      const usd = franuiUsd(shop);
      const local = shop.currency === 'USD' ? 'USD' : `${shop.currency} ${number(shop.price)}`;
      return `<tr data-code="${code}"${code === 'AR' ? ' class="baseline"' : ''}><th scope="row"><button aria-label="${esc(menuName(shop))}: ${es ? 'fuentes de precios' : 'price sources'}">
      <span class="flag">${shop.flag}</span><span>${esc(menuName(shop))}<small>${esc(shop.store)}</small></span></button></th>
      <td>${dollars(usd)} ${shop.regular ? offerBadge(tip, T.offer) : ''}<small>${esc(local)}</small></td>
      <td>${code === 'AR' ? `<strong>${T.franui.baseline}</strong>` : change((usd / base - 1) * 100)}<em>›</em></td></tr>`;
    })
    .join('');
  showStatus(checked);
}

function franuiSources(shop) {
  const { AR } = shops;
  const block = (shop) => `<h3>${shop.flag} ${esc(menuName(shop))} <b>${esc(shop.currency)} ${number(shop.price)}</b></h3>
    <p>${esc(shop.product)}</p>
    ${shop.regular ? `<p>${T.regularPrice}: ${esc(shop.currency)} ${number(shop.regular)}</p>` : ''}
    ${noteFor(shop) ? `<p>${esc(noteFor(shop))}</p>` : ''}
    <p>${link(shop.url, shop.store)} · ${esc(dateText(shop.date))}</p>`;
  $('article').innerHTML = `<h2 id="heading">${esc(shop ? menuName(shop) : T.sourcesMethod)}</h2>
    ${block(AR)}
    ${shop && shop !== AR ? block(shop) : ''}
    ${shop ? '' : `<hr><p>${esc(T.franui.method(number(perDollar.ARS)))}</p><p>${esc(T.franui.rules)}</p>`}`;
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}

const onFranui = () => location.hash === '#franui';

function setView() {
  const franui = onFranui();
  const text = franui ? T.franui : T;
  document.documentElement.dataset.view = franui ? 'franui' : 'donald';
  document.title = text.title;
  $('h1').textContent = franui ? text.heading : 'Donald Index';
  $('#hero-subtitle').innerHTML = text.hero;
  $('#disclaimer').textContent = text.disclaimer;
  $('#language').href = `?lang=${es ? 'en' : 'es'}${location.hash}`;
  const image = $('.hero img');
  image.src = franui ? 'images/franui.webp' : 'images/big-mac-hero.webp';
  image.alt = franui ? 'Franuí' : 'Big Mac';
  $('#donald').hidden = franui;
  $('#franui').hidden = !franui;
  for (const tab of document.querySelectorAll('#tabs a')) {
    if ((tab.hash === '#franui') === franui) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (franui) renderFranui();
  else render();
  scrollTo(0, 0);
}

window.addEventListener('hashchange', setView);
$('#franui-rows').onclick = (event) => franuiSources(shops[event.target.closest('tr').dataset.code]);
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
$('#about').onclick = () => (onFranui() ? franuiSources() : sources());
$('tbody').onclick = (event) => {
  const id = event.target.closest('tr').querySelector('button').dataset.id;
  sources(items.find((item) => item[0] === id));
};
setupStatic();
setMenu();
setView();
