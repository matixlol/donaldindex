import { groups, menus, observed, offers, quote, rates, reference } from './data.js';
import { pickup } from './pickup.js';

const $ = (selector) => document.querySelector(selector);
const country = $('#country'),
  rate = $('#rate');
const dollars = (value) => `$${value.toFixed(2)}`;
const number = (value) => value.toLocaleString('en-US', { maximumFractionDigits: 6 });
const link = (url, name) => `<a target="_blank" rel="noopener" href="${url}">${name} ↗</a>`;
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
    <li><div>${link(url, name)}<small>${terms} · ${date}</small></div>
    <div>${price === 0 ? 'Free with purchase' : dollars(price / perDollar)}
    ${price && currency !== 'USD' ? `<small>${currency} ${number(price)}</small>` : ''}</div></li>`,
  );
  return `<div><h3>${title}</h3>${rows.length ? `<ul>${rows.join('')}</ul>` : '<p>No public offer verified for this menu.</p>'}</div>`;
}

function pricesFor(id, price) {
  const include = $('#discounts').checked;
  return {
    ar: quote('AR', id, price, include),
    foreign: quote(country.value, id, menus[country.value].prices[id], include),
  };
}

function cell(quote, usd, currency) {
  const badge = quote.offer ? `<mark>${country.value === 'JP' && currency === 'JPY' ? 'Lunch' : 'Offer'}</mark>` : '';
  return `<td>${dollars(usd)} ${badge}<small>${currency} ${currency === 'USD' ? '' : number(quote.price)}</small></td>`;
}

function render() {
  const menu = menus[country.value];
  const ars = rates[rate.value].sell;
  $('#offers p').textContent =
    'Only matching items and sizes count toward prices. Bundles and coupons requiring another purchase stay here. Offers may have ended or vary by account.';
  $('#lists').innerHTML =
    offerList('AR', '🇦🇷 Lavalle 964 · Pickup', 'ARS', ars) +
    offerList(country.value, `${menu.flag} ${menu.name}`, menu.currency, menu.perDollar);
  $('#flag').textContent = menu.flag;
  $('#quote').textContent = `1 USD = ${number(ars)} ARS`;
  $('#other').innerHTML = `${menu.flag} <span>${menu.name}</span><b>${country.value}</b>`;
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
  const mode = !$('#discounts').checked ? 'Regular prices' : count ? `${count} ${count === 1 ? 'item' : 'items'} with offers` : 'No matching offers';
  $('#context').textContent =
    `${mode} · USD · Lavalle pickup vs ${menu.official ? '' : 'third-party guide: '}${menu.source} · Menu snapshot ${observed}. ${menu.note}`;
  $('tbody').innerHTML = rows
    .map(({ id, name, local, ar, foreign, image, here, there, difference }) => {
      const delta = Math.round(difference * 10) / 10;
      const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
      return `<tr><th scope="row"><button data-id="${id}" aria-label="${name}: price sources">
      <img alt="" src="images/${image}.webp"><span>${name}<small>${local === name ? 'Sandwich only' : local}</small></span></button></th>
      ${cell(ar, here, 'ARS')}
      ${cell(foreign, there, menu.currency)}
      <td><strong class="${delta < 0 ? 'less' : delta > 0 ? 'more' : ''}">${sign}${Math.abs(delta)}%</strong><em>›</em></td></tr>`;
    })
    .join('');
  $('#status').textContent = `${rows.length} of ${matched.length} matches · ${mode} · USD`;
}

function setMenu() {
  category = 'All items';
  const prices = menus[country.value].prices;
  const tabs = Object.keys(groups).filter((key) => groups[key].some(([id]) => id in prices));
  $('nav').innerHTML = [category, ...tabs]
    .map(
      (key) =>
        `<button aria-pressed="${key === category}">${key}${key === category ? ` <b>${Object.keys(prices).length}</b>` : ''}</button>`,
    )
    .join('');
  $('nav').scrollLeft = 0;
  render();
}

function offerInfo({ offer, regular }, currency) {
  if (!offer) return '';
  return `<p>${link(offer.url, 'Offer')} · ${offer.date || observed} · ${offer.terms} · Regular price: ${currency} ${number(regular)}</p>`;
}

function sources(item) {
  const menu = menus[country.value];
  const fx = rates[rate.value];
  const [id, name, local, price] = item || [];
  const { ar, foreign } = item ? pricesFor(id, price) : {};
  const date = country.value === 'BR' && id === 'cheese' ? pickup.date : observed;
  const url = menu.url + (menu.paths?.[id] || '');
  $('article').innerHTML = `<h2 id="heading">${name || 'Sources & method'}</h2>
    <p>Menu snapshot: ${observed}. Argentine and Brazilian pickup promotions checked ${pickup.date}. Only matching offers count, without extra purchases.</p>
    <h3>🇦🇷 Argentina ${item ? `· ARS ${number(ar.price)}` : ''}</h3>
    ${item ? offerInfo(ar, 'ARS') : ''}
    <p>${local ? `${local}. ` : ''}${link(reference, 'McDonald’s Argentina')} pickup at Lavalle 964, Buenos Aires. Large drinks and meals include the listed size upgrade. Public web prices can differ from personalized app offers.</p>
    <h3>${menu.flag} ${menu.name} ${item ? `· ${menu.currency} ${number(foreign.price)}` : ''}</h3>
    ${item ? offerInfo(foreign, menu.currency) : ''}
    <p>${link(url, menu.source)} · ${date}. ${menu.note}</p>
    <h3>Exchange rates per US dollar</h3>
    <p>${number(fx.sell)} ARS · ${rate.value} selling rate from ${link('https://dolarapi.com/v1/dolares', 'DolarAPI')} (${fx.date}). MEP is listed as Bolsa. ${menu.currency === 'USD' ? '' : `${number(menu.perDollar)} ${menu.currency} from ${link('https://open.er-api.com/v6/latest/USD', 'ExchangeRate-API')} (${observed}).`}</p>
    <h3>Reading the difference</h3>
    <p>We divide local prices by their exchange rates, then compare unrounded USD amounts. A negative percentage means ${menu.name} is cheaper than Argentina. We add no taxes or delivery fees.</p>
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
