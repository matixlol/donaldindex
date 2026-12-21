import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { groups, menus, observed, reference, rates } from './site/data.js';

test('each matched item has a price, thumbnail and traceable menu on both sides', () => {
  assert.ok(Date.parse(observed));
  assert.equal(new URL(reference).protocol, 'https:');
  const ids = new Set();
  for (const [id, name, local, price, image] of Object.values(groups).flat()) {
    assert.ok(name && local && price > 0 && !ids.has(id), id);
    assert.ok(existsSync(`site/images/${image}.webp`), image);
    assert.ok(Object.values(menus).some(menu => id in menu.prices), id);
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
