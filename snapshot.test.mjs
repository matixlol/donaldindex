import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { appdata } from './site/appdata.js';
import { groups, menus, observed, offers, quote, reference, rates } from './site/data.js';
import { CACHE_MS, buildOffers, priceOf, resolvePrices, markets } from './refresh.mjs';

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

test('Argentina menu prices come from the Obelisco app snapshot', () => {
  assert.equal(appdata.AR.restaurant.name, 'Obelisco');
  assert.match(appdata.AR.restaurant.address, /Corrientes 992/);
  for (const [id, name, local, price, image] of Object.values(groups).flat()) {
    assert.ok(name && local && price > 0 && existsSync(`site/images/${image}.webp`), id);
    assert.equal(price, appdata.AR.prices[id], id);
    assert.ok(Object.values(menus).some((menu) => id in menu.prices), id);
  }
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

test('each matched item has a traceable menu and images', () => {
  for (const menu of Object.values(menus)) {
    assert.ok(menu.perDollar > 0 && menu.currency && menu.source);
    assert.ok(Object.keys(menu.prices).length);
    for (const [id, price] of Object.entries(menu.prices)) {
      assert.ok(Number.isFinite(price) && price > 0, `${menu.name}: ${id}`);
      assert.equal(new URL(menu.url + (menu.paths?.[id] || '')).protocol, 'https:');
    }
  }
  for (const key of ['Official', 'MEP', 'Blue']) {
    assert.ok(rates[key].sell > 0 && Date.parse(rates[key].date));
  }
});

test('refresh helpers validate prices and preserve offer conditions', () => {
  assert.equal(CACHE_MS, 48 * 60 * 60 * 1000);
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
  assert.ok(Object.keys(markets).join(',') === 'AR,BR,MX');
});
