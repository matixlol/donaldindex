import { checked, perDollar, shops } from './franui.js';
import {
  $,
  change,
  dateText,
  dollars,
  es,
  esc,
  link,
  menuName,
  noteFor,
  number,
  offerBadge,
  setupPage,
  shared,
  showSources,
  showStatus,
} from './common.js';

const T = es
  ? {
      ...shared,
      title: 'Índice Franuí · Precios de Franuí alrededor del mundo',
      heading: 'Índice Franuí',
      hero: '¿Dónde sale más barato un pote de Franuí: <br />en Argentina o en el resto del mundo?',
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
    }
  : {
      ...shared,
      title: 'Franuí Index · Franuí prices around the world',
      heading: 'Franuí Index',
      hero: 'Is a tub of Franuí cheaper in Argentina <br />or in the rest of the world?',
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
    };

setupPage(T);
$('#franui-country').textContent = T.country;
$('#franui-price').textContent = T.price;
$('#franui-diff').textContent = T.diffHeading;
$('#franui-context').textContent = T.context;

const usdPrice = (shop) => shop.price / perDollar[shop.currency];
const base = usdPrice(shops.AR);
const rows = Object.entries(shops).sort(([, a], [, b]) => usdPrice(a) - usdPrice(b));
const [, cheapest] = rows.find(([code]) => code !== 'AR');
const card = (shop, label) =>
  `<div class="base"><span class="flag">${shop.flag}</span><div>${esc(menuName(shop))} ${dollars(usdPrice(shop))}<small>${esc(label)}</small></div></div>`;
$('#franui-summary').innerHTML =
  `${card(shops.AR, shops.AR.store)}<i>vs</i>${card(cheapest, T.cheapest(rows.length - 1))}`;
$('#franui-rows').innerHTML = rows
  .map(([code, shop]) => {
    const tip = `${T.regularPrice}: ${shop.currency} ${number(shop.regular ?? 0)}`;
    const usd = usdPrice(shop);
    const local = shop.currency === 'USD' ? 'USD' : `${shop.currency} ${number(shop.price)}`;
    return `<tr data-code="${code}"${code === 'AR' ? ' class="baseline"' : ''}><th scope="row"><button aria-label="${esc(menuName(shop))}: ${es ? 'fuentes de precios' : 'price sources'}">
    <span class="flag">${shop.flag}</span><span>${esc(menuName(shop))}<small>${esc(shop.store)}</small></span></button></th>
    <td>${dollars(usd)} ${shop.regular ? offerBadge(tip, T.offer) : ''}<small>${esc(local)}</small></td>
    <td>${code === 'AR' ? `<strong>${T.baseline}</strong>` : change((usd / base - 1) * 100)}<em>›</em></td></tr>`;
  })
  .join('');
showStatus(checked);

function sources(shop) {
  const { AR } = shops;
  const block = (shop) => `<h3>${shop.flag} ${esc(menuName(shop))} <b>${esc(shop.currency)} ${number(shop.price)}</b></h3>
    <p>${esc(shop.product)}</p>
    ${shop.regular ? `<p>${T.regularPrice}: ${esc(shop.currency)} ${number(shop.regular)}</p>` : ''}
    ${noteFor(shop) ? `<p>${esc(noteFor(shop))}</p>` : ''}
    <p>${link(shop.url, shop.store)} · ${esc(dateText(shop.date))}</p>`;
  showSources(`<h2 id="heading">${esc(shop ? menuName(shop) : T.sourcesMethod)}</h2>
    ${block(AR)}
    ${shop && shop !== AR ? block(shop) : ''}
    ${shop ? '' : `<hr><p>${esc(T.method(number(perDollar.ARS)))}</p><p>${esc(T.rules)}</p>`}`);
}

$('#franui-rows').onclick = (event) => sources(shops[event.target.closest('tr').dataset.code]);
$('#about').onclick = () => sources();
