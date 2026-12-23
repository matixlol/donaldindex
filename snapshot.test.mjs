import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { appdata, fx } from './site/appdata.js';
import { groups, menus, observed, offers, quote, reference, rates } from './site/data.js';
import { checked, perDollar, shops } from './site/franui.js';
import { cheapest, parseProducts, refresh, toModule } from './refresh-franui.mjs';
import worker from './worker.mjs';
import {
  CACHE_MS,
  buildOffers,
  latest,
  markets,
  parseJapanProducts,
  parseJapanSizes,
  priceOf,
  resolveGmaPrices,
  resolvePrices,
  refresh as refreshMenus,
  toModule as menusModule,
} from './refresh.mjs';

test('official offers keep purchase conditions and do not overwrite list prices', () => {
  for (const [market, deals] of Object.entries(offers)) {
    assert.ok(market === 'AR' || market in menus);
    for (const { name, url, price, terms } of deals) {
      assert.match(new URL(url).hostname, /^www\.mcdonalds\./);
      assert.ok(name && terms && Number.isFinite(price) && price >= 0);
      if (price === 0) assert.match(terms, /\$1|RM30/);
    }
  }
});

test('native app snapshots cover Argentina, Brazil and Mexico with sources and dates', () => {
  assert.ok(Date.parse(observed));
  assert.equal(new URL(reference).protocol, 'https:');
  for (const code of ['AR', 'BR', 'MX']) {
    const app = appdata[code];
    assert.ok(Date.parse(app.checked), code);
    assert.ok(app.date && app.currency && app.source && app.restaurant?.name && app.restaurant?.address);
    assert.match(new URL(app.sourceUrl).hostname, /^www\.mcdonalds\./);
    assert.match(app.apiUrl, /\/catalog\/menu\/lite\?restaurant=/);
    assert.ok(Object.keys(app.prices).length);
    for (const [id, price] of Object.entries(app.prices)) {
      assert.ok(Number.isFinite(price) && price > 0, `${code}: ${id}`);
    }
    for (const offer of app.offers) {
      assert.ok(offer.name && offer.terms && offer.price > 0);
      assert.equal(offer.url, app.sourceUrl);
      assert.equal(offer.date, app.date);
      if (offer.item) assert.ok(offer.item in app.prices, `${code}: ${offer.item}`);
    }
    if (code === 'AR') {
      assert.equal(reference, app.sourceUrl);
      assert.equal('AR' in menus, false);
    } else {
      assert.equal(menus[code].url, app.sourceUrl);
      assert.equal(menus[code].date, app.date);
      assert.equal(menus[code].source, app.source);
      assert.deepEqual(menus[code].prices, app.prices);
    }
  }
  assert.ok(appdata.AR.offers.some((offer) => offer.item === 'chickenMeal'));
  assert.ok(appdata.BR.offers.some((offer) => offer.item === 'cheese'));
  assert.ok(appdata.MX.offers.some((offer) => offer.item === 'macMeal'));
});

test('GMA app snapshots cover the United States and United Kingdom', () => {
  for (const [code, host, currency, pricing, restaurant, address] of [
    ['US', 'us-prod.api.mcd.com', 'USD', 'NET', 'Downtown Chicago', /111 W Jackson/],
    ['GB', 'eu-prod.api.mcd.com', 'GBP', 'GROSS', 'Leicester Square', /48 Leicester Square/],
  ]) {
    const app = appdata[code];
    assert.ok(Date.parse(app.checked), code);
    assert.equal(app.currency, currency);
    assert.equal(app.pricing, pricing);
    assert.match(app.source, /^McDonald’s App/);
    assert.equal(app.restaurant.name, restaurant);
    assert.match(app.restaurant.address, address);
    assert.match(new URL(app.sourceUrl).hostname, /^(www\.mcdonalds\.|drivethruindex\.com$)/);
    // The US snapshot has no API URL while it comes from Drive Thru Index.
    if (app.apiUrl) {
      assert.equal(new URL(app.apiUrl).hostname, host);
      assert.match(app.apiUrl, /\/restaurants\/\d+\/menus$/);
    }
    assert.ok(Object.keys(app.prices).length >= 20, code);
    for (const [id, price] of Object.entries(app.prices)) {
      assert.ok(Number.isFinite(price) && price > 0, `${code}: ${id}`);
    }
    assert.equal(menus[code].url, app.sourceUrl);
    assert.equal(menus[code].apiUrl, app.apiUrl);
    assert.equal(menus[code].date, app.date);
    assert.equal(menus[code].source, app.source);
    assert.equal(menus[code].official, true);
    assert.deepEqual(menus[code].prices, app.prices);
  }
  assert.ok('mac' in appdata.US.prices && 'macMeal' in appdata.US.prices);
  assert.ok('mac' in appdata.GB.prices && 'quarterMeal' in appdata.GB.prices);
});

test('Argentina menu prices come from the Obelisco app snapshot', () => {
  assert.equal(appdata.AR.restaurant.name, 'Obelisco');
  assert.match(appdata.AR.restaurant.address, /Corrientes 992/);
  for (const [id, name, local, price, image] of Object.values(groups).flat()) {
    assert.ok(name && local && price > 0 && existsSync(`site/images/${image}.webp`), id);
    assert.equal(price, appdata.AR.prices[id], id);
    assert.ok(Object.values(menus).some((menu) => id in menu.prices), id);
  }
});

test('Japan uses the live official menu and keeps lunch offers separate', () => {
  const jp = appdata.JP;
  assert.ok(Date.parse(jp.checked));
  assert.equal(jp.date, '21 Dec 2026');
  assert.equal(jp.currency, 'JPY');
  assert.equal(jp.sourceUrl, 'https://www.mcdonalds.co.jp/menu/');
  assert.equal(Object.keys(jp.prices).length, 13);
  assert.deepEqual(jp.prices, menus.JP.prices);
  assert.equal(menus.JP.date, jp.date);
  assert.equal(menus.JP.source, jp.source);
  assert.equal(quote('JP', 'macMeal', 770, true).price, 690);
  assert.equal(quote('JP', 'macMeal', 770, false).price, 770);
  assert.equal(quote('JP', 'macMeal', 650, true).price, 650);
  assert.ok(jp.offers.every((offer) => offer.price > 0 && offer.date === jp.date));
  assert.ok(jp.offers.some((offer) => offer.item === 'macMeal' && offer.price === 690));
  assert.ok(jp.offers.every((offer) => offer.url === 'https://www.mcdonalds.co.jp/menu/set/'));
});

test('offers respect purchase conditions, size, time restrictions and the lower regular price', () => {
  assert.equal(quote('BR', 'cheese', 16.9, true).price, 11.83);
  assert.equal(quote('BR', 'cheese', 16.9, true).offer.item, 'cheese');
  assert.match(quote('BR', 'cheese', 16.9, true).offer.terms, /15:00–17:00/);
  assert.equal(quote('BR', 'cheese', 16.9, false).price, 16.9);
  assert.equal(quote('BR', 'macMeal', 35.9, true).price, 29.9);
  assert.equal(quote('AR', 'chickenMeal', 10400, true).price, 9400);
  assert.equal(quote('AR', 'chickenMeal', 10400, false).price, 10400);
  assert.equal(quote('MX', 'macMeal', 143, true).price, 88);
  assert.equal(quote('MX', 'macMeal', 143, false).price, 143);
  assert.equal(quote('MX', 'macLarge', 173, true).price, 113);
  // Bundle and conditional offers must not become single-item prices.
  assert.equal(quote('BR', 'mm', 16.9, true).price, 16.9);
  assert.equal(quote('US', 'medium', 3.99, true).price, 3.99);
  assert.equal(quote('AR', 'happy6', appdata.AR.prices.happy6, true).price, appdata.AR.prices.happy6);
});

test('Japan HTML parsers read prices and S/M/L sizes', () => {
  const products = parseJapanProducts(
    '{"id":"1210","name":"ビッグマック®","brand":"MCD","is_set":"no","category":"バーガー","variant":undefined,"coupon":undefined,"price":500,"quantity":undefined}',
  );
  assert.deepEqual(products, [
    { id: '1210', name: 'ビッグマック®', category: 'バーガー', price: 500 },
  ]);
  const sizes = parseJapanSizes(
    "<span class='font-semibold x pdp__product-info-quantity'>Sサイズ</span><span class='x product-section-price-primary-val'>220~</span><span class='x pdp__product-info-quantity'>Mサイズ</span><span class='x product-section-price-primary-val'>350~</span>",
  );
  assert.deepEqual(sizes, { S: 220, M: 350 });
});

test('each matched item has a traceable menu and images', () => {
  for (const menu of Object.values(menus)) {
    assert.ok(menu.perDollar > 0 && menu.currency && menu.source);
    assert.ok(Object.keys(menu.prices).length);
    for (const [id, price] of Object.entries(menu.prices)) {
      assert.ok(Number.isFinite(price) && price > 0, `${menu.name}: ${id}`);
      assert.equal(new URL(menu.url + (menu.paths?.[id] || '')).protocol, 'https:');
    }
  }
  assert.deepEqual(Object.keys(rates), ['Official']);
  assert.ok(rates.Official.sell > 0 && Date.parse(rates.Official.date));
});

test('refresh helpers validate prices and preserve offer conditions', () => {
  assert.equal(CACHE_MS, 24 * 60 * 60 * 1000);
  assert.equal(priceOf({ name: 'Promo', price: { amount: 0 }, unifiedPrice: { amount: 2990 } }), 29.9);
  assert.equal(priceOf({ name: 'Regular', price: { amount: 14300 }, unifiedPrice: { amount: 15900 } }), 143);
  const menu = [{ title: 'Test', products: [{ name: 'Thing', identifier: '1', price: { amount: 1000 } }] }];
  assert.deepEqual(resolvePrices(menu, { thing: ['Test', '1'] }), { thing: 10 });
  assert.throws(() => resolvePrices(menu, { missing: ['Test', '2'] }), /Expected one/);
  const offers = buildOffers({
    menu: [
      { title: 'Offers', products: [{ name: 'Thing', identifier: '1', price: { amount: 800 } }] },
      {
        title: 'Regular',
        products: [{
          name: 'Thing',
          identifier: '1',
          price: { amount: 1000 },
          promotions: [{
            type: 'PRODUCT_PERCENTAGE',
            amount: 25,
            active: true,
            dateFrom: '2026-12-04T00:00:00.000Z',
            dateTo: '2026-12-31T23:59:00.000Z',
            prices: { priceWithDiscount: 750 },
            timeSlotsService: { daysOfWeek: Array(7).fill({ timePeriods: [{ hourOpen: '15:00', hourClose: '17:00' }] }) },
          }],
        }],
      },
    ],
    cfg: { country: 'XX', offerCategory: 'Offers', map: { thing: ['Regular', '1'] }, offerItems: { 1: 'thing' } },
    date: '21 Dec 2026',
    sourceUrl: 'https://www.mcdonalds.com/',
  });
  assert.equal(offers.length, 2);
  assert.ok(offers.every((offer) => offer.item === 'thing'));
  assert.ok(offers.some((offer) => offer.price === 7.5 && /daily 15:00–17:00/.test(offer.terms)));
  const gma = {
    channelMenus: {
      pricing: 'GROSS',
      currency: { decimalDigits: 2 },
      channels: {
        GMA_PICKUP: {
          productLookup: {
            5: { base: [729, 0, 0] },
            8936: { base: [1179, 0, 0] },
          },
          menus: [{
            groups: [{
              items: [{
                ID: 5,
                options: [
                  { ID: 5, price: 729, sizeCodeId: 0 },
                  { ID: 8936, price: 1179, sizeCodeId: 2 },
                ],
              }],
            }],
          }],
        },
      },
    },
  };
  assert.deepEqual(resolveGmaPrices(gma, { mac: '5', macMeal: '8936' }), {
    mac: 7.29,
    macMeal: 11.79,
  });
  assert.throws(() => resolveGmaPrices(gma, { missing: '999' }), /Missing GMA product/);
  assert.throws(() => resolveGmaPrices({}, { thing: '1' }), /GMA_PICKUP channel not found/);
  assert.equal(Object.keys(markets).join(','), 'AR,BR,MX,JP,US,GB');
});

test('each Franuí price has a store, a product, a source and an exchange rate', () => {
  assert.ok(shops.AR);
  for (const [code, shop] of Object.entries(shops)) {
    assert.ok(shop.name && shop.flag && shop.store && shop.product && shop.price > 0, code);
    assert.ok(perDollar[shop.currency] > 0, `${code}: ${shop.currency}`);
    assert.equal(new URL(shop.url).protocol, 'https:', code);
    assert.equal(Boolean(shop.note), Boolean(shop.noteEs), code);
    if (shop.regular) assert.ok(shop.regular > shop.price, code);
    assert.ok(Date.parse(shop.date) <= Date.parse(checked), code);
  }
});

test('the Franuí scraper takes the cheapest single tub in stock', () => {
  const tub = { product: 'Franuí Pink 150 g', price: 5, inStock: true, url: 'https://a.test/' };
  const best = (...others) => cheapest([tub, ...others], 1);
  assert.equal(best({ ...tub, price: 4 }).price, 4);
  assert.equal(best({ ...tub, price: 4, inStock: false }).price, 5);
  assert.equal(best({ ...tub, price: 4, product: 'Conejo Franui 40 g' }).price, 5);
  assert.equal(best({ ...tub, price: 4, product: 'Frambuesas 150 g' }).price, 5);
  assert.equal(best({ ...tub, price: 4, product: 'Franuí Caramel eper csokoládéban 150 g' }).price, 5);
  assert.equal(best({ ...tub, price: 0 }).price, 5);
  assert.equal(cheapest([{ ...tub, price: 44.99 }], 1), undefined);
  assert.equal(cheapest([{ ...tub, regular: 6 }], 1).regular, 6);
  assert.equal(cheapest([{ ...tub, regular: 5 }], 1).regular, undefined);
  assert.equal(cheapest([{ ...tub, regular: 400 }], 1).regular, undefined);
});

test('store pages with structured data give a price, availability and link', () => {
  const page = (offers) =>
    `<script type="application/ld+json">{broken</script><script type="application/ld+json">${JSON.stringify(
      { '@graph': [{ '@type': 'Product', name: 'Franui Witte &amp; Melk 150 g', offers }] },
    )}</script>`;
  const read = (offers) => parseProducts(page(offers), 'https://store.test/franui')[0];
  assert.deepEqual(read({ '@type': 'AggregateOffer', lowPrice: 4.99, highPrice: 5.99 }), {
    product: 'Franui Witte & Melk 150 g',
    price: 4.99,
    inStock: true,
    url: 'https://store.test/franui',
  });
  const soldOut = read({ price: '5.25', availability: 'http://schema.org/OutOfStock', url: {} });
  assert.equal(soldOut.price, 5.25);
  assert.equal(soldOut.inStock, false);
});

test('a store outage keeps the previous Franuí price for a week, then moves on', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async (url) => {
    const { hostname } = new URL(url);
    if (hostname === 'open.er-api.com') return Response.json({ rates: perDollar });
    if (hostname === 'dolarapi.com') return Response.json({ venta: 1700 });
    if (hostname !== 'www.jumbo.com.ar') return new Response('', { status: 503 });
    const commertialOffer = { Price: 9000, ListPrice: 9000, AvailableQuantity: 1 };
    return Response.json([
      { productName: 'Franui 150 g', linkText: 'franui', items: [{ sellers: [{ commertialOffer }] }] },
    ]);
  });
  const daysAgo = (days) => new Date(Date.now() - days * 86400000).toUTCString();
  const last = (days) => ({ ...shops.AR, store: 'Disco', price: 8000, date: daysAgo(days) });

  const recent = await refresh({ ...shops, AR: last(2) });
  assert.equal(recent.complete, false);
  assert.deepEqual(recent.prices.shops.AR, last(2));
  assert.deepEqual(recent.prices.shops.CL, shops.CL);
  assert.equal(recent.prices.perDollar.ARS, 1700);

  const old = await refresh({ ...shops, AR: last(8) });
  assert.equal(old.prices.shops.AR.store, 'Jumbo');
  assert.equal(old.prices.shops.AR.price, 9000);
});

test('the Worker serves refreshed prices and falls back to the bundled ones', async (t) => {
  t.mock.method(console, 'error', () => {});
  const ASSETS = { fetch: async () => new Response('bundled') };
  const serve = async (get, path = '/franui.js') =>
    (await worker.fetch(new Request(`https://site.test${path}`), { ASSETS, PRICES: { get } })).text();
  const prices = { checked: '1 Jan 2027', perDollar, shops };
  assert.equal(await serve(async () => prices), toModule(prices));
  assert.equal(await serve(async () => prices, '/missing'), 'bundled');
  assert.equal(await serve(async () => null), 'bundled');
  assert.equal(await serve(async () => { throw new Error('KV is down'); }), 'bundled');
  const menus = { appdata, fx };
  assert.equal(await serve(async () => menus, '/appdata.js'), menusModule(menus));
  assert.equal(await serve(async () => null, '/appdata.js'), 'bundled');
});

test('each McDonald’s market uses its newest snapshot, stored or committed', () => {
  const stored = {
    fx: { ...fx, checked: '2099-01-01T00:00:00.000Z' },
    appdata: {
      AR: { ...appdata.AR, checked: '2099-01-01T00:00:00.000Z' },
      US: { ...appdata.US, checked: '2020-01-01T00:00:00.000Z' },
      XX: appdata.AR,
    },
  };
  const now = latest(stored);
  assert.equal(now.fx, stored.fx);
  assert.equal(now.appdata.AR, stored.appdata.AR);
  assert.equal(now.appdata.US, appdata.US);
  assert.deepEqual(Object.keys(now.appdata), Object.keys(appdata));
  assert.deepEqual(latest(null), { fx, appdata });
});

test('McDonald’s markets that are fresh or cannot be read keep their snapshot', async (t) => {
  t.mock.method(console, 'log', () => {});
  t.mock.method(console, 'error', () => {});
  const hosts = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    hosts.push(new URL(url).hostname);
    return new Response('', { status: 503 });
  });
  const aged = (hours) => new Date(Date.now() - hours * 3600000).toISOString();
  const markets = Object.fromEntries(
    Object.entries(appdata).map(([code, entry]) => [code, { ...entry, checked: aged(23) }]),
  );
  markets.BR.checked = aged(25);
  const { complete, prices } = await refreshMenus({ appdata: markets, fx });
  assert.equal(complete, false);
  assert.deepEqual(prices, { appdata: markets, fx });
  assert.deepEqual(hosts.filter((host) => /mcd/.test(host)), ['api-mcd-ecommerce-br.appmcdonalds.com']);
});
