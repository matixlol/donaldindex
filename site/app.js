import { groups, menus, observed, offers, rates, reference } from './data.js';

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
    ({ name, price, terms, url }) => `
    <li><div>${link(url, name)}<small>${terms}</small></div>
    <div>${price === 0 ? 'Free with purchase' : dollars(price / perDollar)}
    ${price && currency !== 'USD' ? `<small>${currency} ${number(price)}</small>` : ''}</div></li>`,
  );
  return `<div><h3>${title}</h3>${rows.length ? `<ul>${rows.join('')}</ul>` : '<p>No public offer verified for this menu.</p>'}</div>`;
}

function render() {
  const menu = menus[country.value];
  const ars = rates[rate.value].sell;
  $('#offers summary span').textContent =
    `🇦🇷 ${offers.AR.length}  ·  ${menu.flag} ${offers[country.value]?.length ?? 0}`;
  $('#offers p').textContent =
    `McDonald’s offers seen ${observed}. These may have ended. Public deals and app coupons are separate from regular prices. Your account may show different offers.`;
  $('#lists').innerHTML =
    offerList('AR', '🇦🇷 Lavalle 964 · Pickup', 'ARS', ars) +
    offerList(country.value, `${menu.flag} ${menu.name}`, menu.currency, menu.perDollar);
  $('#flag').textContent = menu.flag;
  $('#quote').textContent = `1 USD = ${number(ars)} ARS`;
  $('#other').innerHTML = `${menu.flag} <span>${menu.name}</span><b>${country.value}</b>`;
  const matched = items.filter(([id]) => id in menu.prices);
  const visible = matched.filter((item) => category === 'All items' || groups[category].includes(item));
  const rows = visible.map(([id, name, local, price, image]) => {
    const here = price / ars,
      there = menu.prices[id] / menu.perDollar;
    return { id, name, local, price, image, here, there, difference: (there / here - 1) * 100 };
  });
  const order = $('#sort select').selectedIndex;
  if (order === 1) rows.sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
  if (order === 2) rows.sort((a, b) => a.there - b.there);
  if (order === 3) rows.sort((a, b) => b.there - a.there);
  $('#context').textContent =
    `Regular prices in USD · Lavalle pickup vs ${menu.official ? '' : 'third-party guide: '}${menu.source} · Checked ${observed}. ${menu.note}`;
  $('tbody').innerHTML = rows
    .map(({ id, name, local, price, image, here, there, difference }) => {
      const delta = Math.round(difference * 10) / 10;
      const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
      const original = menu.currency === 'USD' ? 'USD' : `${menu.currency} ${number(menu.prices[id])}`;
      return `<tr><th scope="row"><button data-id="${id}" aria-label="${name}: price sources">
      <img alt="" src="images/${image}.webp"><span>${name}<small>${local === name ? 'Sandwich only' : local}</small></span></button></th>
      <td>${dollars(here)}<small>ARS ${number(price)}</small></td>
      <td>${dollars(there)}<small>${original}</small></td>
      <td><strong class="${delta < 0 ? 'less' : delta > 0 ? 'more' : ''}">${sign}${Math.abs(delta)}%</strong><em>›</em></td></tr>`;
    })
    .join('');
  $('#status').textContent = `${rows.length} of ${matched.length} matches · USD · Checked ${observed}`;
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

function sources(item) {
  const menu = menus[country.value];
  const fx = rates[rate.value];
  const [id, name, local, price] = item || [];
  const url = menu.url + (menu.paths?.[id] || '');
  $('article').innerHTML = `<h2 id="heading">${name || 'Sources & method'}</h2>
    <p>Menu listings checked ${observed}. This is a snapshot, not a live quote.</p>
    <h3>🇦🇷 Argentina ${item ? `· ARS ${number(price)}` : ''}</h3>
    <p>${local ? `${local}. ` : ''}${link(reference, 'McDonald’s Argentina')} pickup at Lavalle 964, Buenos Aires. Large drinks and meals include the listed size upgrade. Public web prices can differ from personalized app offers.</p>
    <h3>${menu.flag} ${menu.name} ${item ? `· ${menu.currency} ${number(menu.prices[id])}` : ''}</h3>
    <p>${link(url, menu.source)}. ${menu.note}</p>
    <h3>Exchange rates per US dollar</h3>
    <p>${number(fx.sell)} ARS · ${rate.value} selling rate from ${link('https://dolarapi.com/v1/dolares', 'DolarAPI')} (${fx.date}). MEP is listed as Bolsa. ${menu.currency === 'USD' ? '' : `${number(menu.perDollar)} ${menu.currency} from ${link('https://open.er-api.com/v6/latest/USD', 'ExchangeRate-API')} (${observed}).`}</p>
    <h3>Reading the difference</h3>
    <p>We divide local prices by their exchange rates, then compare unrounded USD amounts. A negative percentage means ${menu.name} is cheaper than Argentina. We add no taxes or delivery fees.</p>
    <p>We match products by name, piece count and local size tier. Regular meals compare with Argentine medium combos. Portions, sides and recipes can vary. Only matched items appear. These listings don’t represent national averages.</p>`;
  $('dialog').showModal();
  $('dialog').scrollTop = 0;
}

country.onchange = setMenu;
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
