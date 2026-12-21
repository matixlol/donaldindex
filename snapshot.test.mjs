import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { groups, menus, observed, offers, quote, reference, rates } from './site/data.js';

test('official offers keep purchase conditions and do not overwrite list prices', () => {
  for (const [market, deals] of Object.entries(offers)) {
    assert.ok(market === 'AR' || market in menus);
    for (const { name, url, price, terms } of deals) {
      assert.match(new URL(url).hostname, /^www\.mcdonalds\./);
      assert.ok(name && terms && Number.isFinite(price) && price >= 0);
      if (price === 0) assert.match(terms, /\$1|RM30/);
    }
  }
  for (const [code, deals] of Object.entries(offers)) {
    for (const deal of deals.filter((d) => d.item)) {
      const regular = code === 'AR'
        ? Object.values(groups).flat().find(([id]) => id === deal.item)[3]
        : menus[code].prices[deal.item];
      assert.ok(regular > 0);
      assert.equal(quote(code, deal.item, regular, true).price, Math.min(regular, deal.price));
      assert.equal(quote(code, deal.item, regular, false).price, regular);
    }
  }
});

test('offers respect purchase conditions, size and the lower regular price', () => {
  assert.equal(quote('US', 'medium', 3.99, true).price, 3.99);
  assert.equal(quote('AR', 'happy6', 15400, true).price, 15400);
  assert.equal(quote('JP', 'macMeal', 770, true).price, 690);
  assert.equal(quote('JP', 'macMeal', 650, true).price, 650);
  assert.equal(quote('JP', 'mac', 800, true).price, 800);
});

test('each matched item has a price, thumbnail and traceable menu on both sides', () => {
  assert.ok(Date.parse(observed));
  assert.equal(new URL(reference).protocol, 'https:');
  const ids = new Set();
  for (const [id, name, local, price, image] of Object.values(groups).flat()) {
    assert.ok(name && local && price > 0 && !ids.has(id), id);
    assert.ok(existsSync(`site/images/${image}.webp`), image);
    assert.ok(
      Object.values(menus).some((menu) => id in menu.prices),
      id,
    );
    ids.add(id);
  }
  for (const menu of Object.values(menus)) {
    assert.ok(menu.perDollar > 0 && menu.currency && menu.source);
    assert.ok(Object.keys(menu.prices).length);
    for (const [id, price] of Object.entries(menu.prices)) {
      assert.ok(ids.has(id) && Number.isFinite(price) && price > 0, `${menu.name}: ${id}`);
      assert.equal(new URL(menu.url + (menu.paths?.[id] || '')).protocol, 'https:');
    }
  }
  for (const key of ['Official', 'MEP', 'Blue']) {
    assert.ok(rates[key].sell > 0 && Date.parse(rates[key].date));
  }
});
