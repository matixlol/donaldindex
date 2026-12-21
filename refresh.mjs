import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { catalog } from './site/data.js';
import { pickup } from './site/pickup.js';

const day = 86_400_000;
const attempt = '.pickup-attempt';
const last = statSync(attempt, { throwIfNoEntry: false })?.mtimeMs ?? 0;
if (Date.now() - Math.max(last, Date.parse(pickup.checked) || 0) < day) {
  console.log(`Using cached pickup prices from ${pickup.date}`);
  process.exit(0);
}
// Reserve the interval before navigation, even if the browser fails.
if (last) renameSync(attempt, `${attempt}.old`);
mkdirSync(attempt);

const browser = (...args) => execFileSync('agent-browser', [
  '--namespace', 'pickup', '--session', 'site', '--cdp', '9222', '--pin-tab', ...args,
], { encoding: 'utf8', input: readFileSync('collect.js'), timeout: 45000 });
const deals = [...catalog.AR, ...catalog.BR];
const pages = [...new Set(deals.map(({ url }) => new URL('.', url).href))];
const prices = {};
let cheese;
try {
  for (const page of pages) {
    if (page !== pages[0]) await delay(5000);
    browser('open', page.slice(0, -1));
    browser('wait', `a[href^="${new URL(page).pathname}"]`);
    const { products } = JSON.parse(browser('eval', '--stdin'));
    if (products.length < 5 || products.some((p) => !p.url.startsWith(page))) {
      throw new Error(`Unexpected category: ${page}`);
    }
    for (const deal of deals.filter((d) => d.url.startsWith(page))) {
      const matches = products.filter((p) => p.url === deal.url);
      if (!matches.length && deal.item !== 'cheese') continue;
      const values = matches[0]?.prices;
      if (matches.length !== 1 || !values.length || values.length > 2 ||
          !values.every((n) => Number.isFinite(n) && n > 0) ||
          (values.length === 2 && values[1] >= values[0])) {
        throw new Error(`Review ${deal.url}`);
      }
      if (deal.item === 'cheese') {
        cheese = values[0];
        if (values.length === 1) continue;
      }
      prices[deal.url] = values.at(-1);
    }
    console.log(page, products.length, 'cards');
  }
} finally {
  browser('close');
}
const checked = new Date().toISOString();
const date = new Date(checked).toLocaleDateString('en-GB', { timeZone: 'UTC', dateStyle: 'medium' });
const data = JSON.stringify({ checked, date, cheese, prices }, null, 2);
writeFileSync('site/pickup.js.new', `export const pickup = ${data};\n`);
renameSync('site/pickup.js.new', 'site/pickup.js');
console.log(Object.keys(prices).length, 'tracked offers');
