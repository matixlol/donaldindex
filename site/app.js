import { groups, menus, observed, quote, rates, reference, referenceName } from './data.js';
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
const items = Object.values(groups).flat();
const offerTooltip = $('#offer-tooltip');
let category = 'all';
let tipTarget = null;

const T = es
  ? {
      title: 'Donald Index · Precios de McDonald’s alrededor del mundo',
      hero: '¿Cómo se comparan los precios de McDonald’s en Buenos Aires<br />con el resto del mundo?',
      about: 'Fuentes y método',
      settingsAria: 'Opciones de comparación',
      compareAria: 'Comparar con',
      exchangeLabel: 'Tipo de cambio ARS',
      officialRate: 'Oficial',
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
      modeRegular: 'Precios regulares',
      modeOffers: (n) => `${n} ${n === 1 ? 'producto' : 'productos'} con ofertas`,
      modeNone: 'Sin ofertas equivalentes',
      thirdParty: 'guía de terceros: ',
      dialogSnapshot: (date, arDate) =>
        `Menú relevado: ${date}. App de Argentina relevada: ${arDate}. Las ofertas públicas se incluyen por defecto; desactivalas para comparar precios regulares. No se incluyen los cupones personalizados de la app que requieren iniciar sesión.`,
      pickup: (place) => `para retirar en ${place}`,
      sizeUpgrade: 'Las bebidas y comidas grandes incluyen el aumento de tamaño indicado.',
      publicEndpoint: 'Endpoint público del menú',
      offerLink: 'Oferta',
      regularPrice: 'Precio regular',
      fxHeading: 'Tipos de cambio por dólar estadounidense',
      fx: (arsLine, otherLine) =>
        `${arsLine} · cotización vendedora oficial de DolarAPI (${dateText(rates.Official.date)}). ${otherLine}`,
      differenceHeading: 'Cómo leer la diferencia',
      differenceText: (name) =>
        `Dividimos los precios locales por su tipo de cambio y comparamos los importes en USD sin redondear. Un porcentaje negativo significa que ${name} es más barato que Argentina. No agregamos impuestos ni costos de envío.`,
      matchingText:
        'Emparejamos productos por nombre, cantidad de piezas y tamaño local. Las comidas regulares se comparan con los combos medianos argentinos. Las porciones, guarniciones y recetas pueden variar. Solo aparecen los productos emparejados. Estos precios no representan promedios nacionales.',
    }
  : {
      title: 'Donald Index · McDonald’s prices around the world',
      hero: 'How do McDonald’s prices in Buenos Aires compare<br />with the rest of the world?',
      about: 'Sources & method',
      settingsAria: 'Comparison settings',
      compareAria: 'Compare against',
      exchangeLabel: 'ARS exchange rate',
      officialRate: 'Official',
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
      modeRegular: 'Regular prices',
      modeOffers: (n) => `${n} ${n === 1 ? 'item' : 'items'} with offers`,
      modeNone: 'No matching offers',
      thirdParty: 'third-party guide: ',
      dialogSnapshot: (date, arDate) =>
        `Menu snapshot: ${date}. Argentina app snapshot: ${arDate}. Public offers are included by default; switch them off to compare regular prices. Personalized in-app coupons require signing in and are not included.`,
      pickup: (place) => `pickup at ${place}`,
      sizeUpgrade: 'Large drinks and meals include the listed size upgrade.',
      publicEndpoint: 'Public menu endpoint',
      offerLink: 'Offer',
      regularPrice: 'Regular price',
      fxHeading: 'Exchange rates per US dollar',
      fx: (arsLine, otherLine) =>
        `${arsLine} · Official selling rate from DolarAPI (${dateText(rates.Official.date)}). ${otherLine}`,
      differenceHeading: 'Reading the difference',
      differenceText: (name) =>
        `We divide local prices by their exchange rates, then compare unrounded USD amounts. A negative percentage means ${name} is cheaper than Argentina. We add no taxes or delivery fees.`,
      matchingText:
        'We match products by name, piece count and local size tier. Regular meals compare with Argentine medium combos. Portions, sides and recipes can vary. Only matched items appear. These listings don’t represent national averages.',
    };

const sourceEs = {
  'McDonald’s App': 'App de McDonald’s',
  'McDonald’s Japan official menu': 'Menú oficial de McDonald’s Japón',
  'McDonald’s Philippines': 'McDonald’s Filipinas',
  'MCD Menu Malaysia': 'Guía MCD Menu Malaysia',
};
const sourceLabel = (source) => (es ? sourceEs[source] || source : source);
const menuName = (menu) => (es ? menu.nameEs || menu.name : menu.name);

function setupStatic() {
  document.title = T.title;
  $('#hero-subtitle').innerHTML = T.hero;
  $('#about-label').textContent = T.about;
  $('#settings').ariaLabel = T.settingsAria;
  country.ariaLabel = T.compareAria;
  $('#exchange-label').textContent = T.exchangeLabel;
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
  $('#quote').textContent = `${T.officialRate} · 1 USD = ${number(ars)} ARS`;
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
  const count = rows.filter(({ ar, foreign }) => ar.offer || foreign.offer).length;
  const mode = !$('#discounts').checked
    ? T.modeRegular
    : count
      ? T.modeOffers(count)
      : T.modeNone;
  const source = sourceLabel(menu.source);
  const prefix = menu.official ? '' : T.thirdParty;
  const note = es ? menu.noteEs || menu.note : menu.note;
  $('#context').textContent = es
    ? `${mode} · USD · ${referenceName} para retirar vs ${prefix}${source} · Menú relevado el ${dateText(date)}. ${note}`
    : `${mode} · USD · ${referenceName} pickup vs ${prefix}${source} · Menu snapshot ${date}. ${note}`;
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
    ? `${rows.length} de ${matched.length} coincidencias · ${mode} · USD · ${dateText(date)}`
    : `${rows.length} of ${matched.length} matches · ${mode} · USD · ${date}`;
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
  return `<p>${link(offer.url, T.offerLink)} · ${esc(dateText(offer.date || observed))} · ${esc(offer.terms)} · ${T.regularPrice}: ${esc(currency)} ${number(regular)}</p>`;
}

function sources(item) {
  const menu = menus[country.value];
  const fx = rates.Official;
  const [id, name, local, price] = item || [];
  const { ar, foreign } = item ? pricesFor(id, price) : {};
  const date = menu.date || observed;
  const url = menu.url + (menu.paths?.[id] || '');
  const arMeta = appdata.AR;
  const arRestaurant = `${arMeta.restaurant.name}, ${arMeta.restaurant.address}`;
  const displayName = item ? (es ? local : name) : T.sourcesMethod;
  const otherLine =
    menu.currency === 'USD'
      ? ''
      : es
        ? `${number(menu.perDollar)} ${menu.currency} de ExchangeRate-API (${dateText(observed)}).`
        : `${number(menu.perDollar)} ${menu.currency} from ExchangeRate-API (${observed}).`;
  $('article').innerHTML = `<h2 id="heading">${esc(displayName)}</h2>
    <p>${esc(T.dialogSnapshot(dateText(date), dateText(arMeta.date)))}</p>
    <h3>🇦🇷 Argentina ${item ? `· ARS ${number(ar.price)}` : ''}</h3>
    ${item ? offerInfo(ar, 'ARS') : ''}
    <p>${esc(local ? `${local}. ` : '')}${link(reference, sourceLabel(arMeta.source))} ${esc(T.pickup(arRestaurant))}. ${esc(T.sizeUpgrade)} ${link(arMeta.apiUrl, T.publicEndpoint)}.</p>
    <h3>${menu.flag} ${esc(menuName(menu))} ${item ? `· ${esc(menu.currency)} ${number(foreign.price)}` : ''}</h3>
    ${item ? offerInfo(foreign, menu.currency) : ''}
    <p>${link(url, sourceLabel(menu.source))} · ${esc(dateText(date))}. ${esc(es ? menu.noteEs || menu.note : menu.note)}${menu.apiUrl ? ` ${link(menu.apiUrl, T.publicEndpoint)}.` : ''}</p>
    <h3>${esc(T.fxHeading)}</h3>
    <p>${esc(T.fx(`${number(fx.sell)} ARS`, otherLine))}</p>
    <h3>${esc(T.differenceHeading)}</h3>
    <p>${esc(T.differenceText(menuName(menu)))}</p>
    <p>${esc(T.matchingText)}</p>`;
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
