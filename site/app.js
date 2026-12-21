import { groups, menus, observed, offers, quote, rates, reference, referenceName } from './data.js';
import { appdata } from './appdata.js';

const $ = (selector) => document.querySelector(selector);
const country = $('#country'),
  rate = $('#rate');
const dollars = (value) => `$${value.toFixed(2)}`;
const number = (value) => value.toLocaleString('en-US', { maximumFractionDigits: 6 });
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const link = (url, name) =>
  `<a target="_blank" rel="noopener" href="${esc(url)}">${esc(name)} ↗</a>`;
const items = Object.values(groups).flat();
let category = 'All items';

for (const official of [true, false]) {
  const group = document.createElement('optgroup');
  group.label = official ? 'McDonald’s menus' : 'Third-party price guides';
  for (const [code, menu] of Object.entries(menus)) {
    if (Boolean(menu.official) === official) group.append(new Option(menu.name, code));
  }
  country.append(group);
}
for (const type of Object.keys(rates)) rate.add(new Option(type));

function offerList(code, title, currency, perDollar) {
  const rows = (offers[code] || []).map(
    ({ name, price, terms, url, date = observed }) => `
    <li><div>${link(url, name)}<small>${esc(terms)} · ${esc(date)}</small></div>
    <div>${price === 0 ? 'Free with purchase' : dollars(price / perDollar)}
    ${price && currency !== 'USD' ? `<small>${esc(currency)} ${number(price)}</small>` : ''}</div></li>`,
  );
  return `<div><h3>${esc(title)}</h3>${rows.length ? `<ul>${rows.join('')}</ul>` : '<p>No public offer verified for this menu.</p>'}</div>`;
}

function pricesFor(id, price) {
  const include = $('#discounts').checked;
  return {
    ar: quote('AR', id, price, include),
    foreign: quote(country.value, id, menus[country.value].prices[id], include),
  };
}

function cell(quote, usd, currency) {
  const badge = quote.offer
    ? `<mark>${country.value === 'JP' && currency === 'JPY' ? 'Lunch' : 'Offer'}</mark>`
    : '';
  return `<td>${dollars(usd)} ${badge}<small>${esc(currency)} ${currency === 'USD' ? '' : number(quote.price)}</small></td>`;
}

function render() {
  const menu = menus[country.value];
  const ars = rates[rate.value].sell;
  const date = menu.date || observed;
  $('#offers p').textContent =
    'Public pickup offers are included by default. Only matching items and sizes change a comparison price. Bundles and conditional offers stay listed below. Personalized in-app coupons are not included. Offers may have ended or vary by account.';
  $('#lists').innerHTML =
    offerList('AR', `🇦🇷 ${referenceName} · Pickup`, 'ARS', ars) +
    offerList(country.value, `${menu.flag} ${menu.name}`, menu.currency, menu.perDollar);
  $('#flag').textContent = menu.flag;
  $('#quote').textContent = `1 USD = ${number(ars)} ARS`;
  $('#other').innerHTML = `${menu.flag} <span>${esc(menu.name)}</span><b>${esc(country.value)}</b>`;
  const matched = items.filter(([id]) => id in menu.prices);
  const visible = matched.filter((item) => category === 'All items' || groups[category].includes(item));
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
    ? 'Regular prices'
    : count
      ? `${count} ${count === 1 ? 'item' : 'items'} with offers`
      : 'No matching offers';
  $('#context').textContent = `${mode} · USD · ${referenceName} pickup vs ${menu.official ? '' : 'third-party guide: '}${menu.source} · Menu snapshot ${date}. ${menu.note}`;
  $('tbody').innerHTML = rows
    .map(({ id, name, local, ar, foreign, image, here, there, difference }) => {
      const delta = Math.round(difference * 10) / 10;
      const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
      return `<tr><th scope="row"><button data-id="${esc(id)}" aria-label="${esc(name)}: price sources">
      <img alt="" src="images/${esc(image)}.webp"><span>${esc(name)}<small>${esc(local === name ? 'Sandwich only' : local)}</small></span></button></th>
      ${cell(ar, here, 'ARS')}
      ${cell(foreign, there, menu.currency)}
      <td><strong class="${delta < 0 ? 'less' : delta > 0 ? 'more' : ''}">${sign}${Math.abs(delta)}%</strong><em>›</em></td></tr>`;
    })
    .join('');
  $('#status').textContent = `${rows.length} of ${matched.length} matches · ${mode} · USD · ${date}`;
}

function setMenu() {
  category = 'All items';
  const prices = menus[country.value].prices;
  const tabs = Object.keys(groups).filter((key) => groups[key].some(([id]) => id in prices));
  $('nav').innerHTML = [category, ...tabs]
    .map(
      (key) =>
        `<button aria-pressed="${key === category}">${esc(key)}${key === category ? ` <b>${Object.keys(prices).length}</b>` : ''}</button>`,
    )
    .join('');
  $('nav').scrollLeft = 0;
  render();
}

function offerInfo({ offer, regular }, currency) {
  if (!offer) return '';
  return `<p>${link(offer.url, 'Offer')} · ${esc(offer.date || observed)} · ${esc(offer.terms)} · Regular price: ${esc(currency)} ${number(regular)}</p>`;
}

function sources(item) {
  const menu = menus[country.value];
  const fx = rates[rate.value];
  const [id, name, local, price] = item || [];
  const { ar, foreign } = item ? pricesFor(id, price) : {};
  const date = menu.date || observed;
  const url = menu.url + (menu.paths?.[id] || '');
  const arMeta = appdata.AR;
  const arRestaurant = `${arMeta.restaurant.name}, ${arMeta.restaurant.address}`;
  $('article').innerHTML = `<h2 id="heading">${esc(name || 'Sources & method')}</h2>
    <p>Menu snapshot: ${esc(date)}. Argentina app snapshot: ${esc(arMeta.date)}. Public app pickup offers are included by default; switch them off to compare regular prices. Personalized in-app coupons require signing in and are not included.</p>
    <h3>🇦🇷 Argentina ${item ? `· ARS ${number(ar.price)}` : ''}</h3>
    ${item ? offerInfo(ar, 'ARS') : ''}
    <p>${esc(local ? `${local}. ` : '')}${link(reference, arMeta.source)} pickup at ${esc(arRestaurant)}. Large drinks and meals include the listed size upgrade. ${link(arMeta.apiUrl, 'Public menu endpoint')}.</p>
    <h3>${menu.flag} ${esc(menu.name)} ${item ? `· ${esc(menu.currency)} ${number(foreign.price)}` : ''}</h3>
    ${item ? offerInfo(foreign, menu.currency) : ''}
    <p>${link(url, menu.source)} · ${esc(date)}. ${esc(menu.note)}${menu.apiUrl ? ` ${link(menu.apiUrl, 'Public menu endpoint')}.` : ''}</p>
    <h3>Exchange rates per US dollar</h3>
    <p>${number(fx.sell)} ARS · ${esc(rate.value)} selling rate from ${link('https://dolarapi.com/v1/dolares', 'DolarAPI')} (${esc(fx.date)}). MEP is listed as Bolsa. ${menu.currency === 'USD' ? '' : `${number(menu.perDollar)} ${esc(menu.currency)} from ${link('https://open.er-api.com/v6/latest/USD', 'ExchangeRate-API')} (${esc(observed)}).`}</p>
    <h3>Reading the difference</h3>
    <p>We divide local prices by their exchange rates, then compare unrounded USD amounts. A negative percentage means ${esc(menu.name)} is cheaper than Argentina. We add no taxes or delivery fees.</p>
    <p>We match products by name, piece count and local size tier. Regular meals compare with Argentine medium combos. Portions, sides and recipes can vary. Only matched items appear. These listings don’t represent national averages.</p>`;
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}

country.onchange = setMenu;
$('#discounts').onchange = render;
rate.onchange = render;
$('#sort select').onchange = render;
$('nav').onclick = (event) => {
  const tab = event.target.closest('button');
  if (!tab) return;
  $('nav [aria-pressed=true]').ariaPressed = 'false';
  tab.ariaPressed = 'true';
  category = tab.firstChild.textContent.trim();
  render();
};
$('#about').onclick = () => sources();
$('tbody').onclick = (event) => {
  const id = event.target.closest('tr').querySelector('button').dataset.id;
  sources(items.find((item) => item[0] === id));
};
setMenu();
