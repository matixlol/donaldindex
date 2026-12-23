import { renameSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { exchangeRates } from './refresh-franui.mjs';
import * as saved from './site/appdata.js';

// Refresh at most once every 24 hours per market. A run uses two GETs per stale market.
export const CACHE_MS = 24 * 60 * 60 * 1000;
const REQUEST_GAP_MS = 3000;

export const markets = {
  AR: {
    kind: 'arcos',
    host: 'https://api-mcd-ecommerce-ar.appmcdonalds.com',
    country: 'AR',
    currency: 'ARS',
    appVersion: '3.21.1',
    area: 'MOP',
    restaurantCode: 'TRU',
    source: 'McDonald’s App',
    sourceUrl:
      'https://www.mcdonalds.com.ar/restaurantes/ciudad-autonoma-de-buenos-aires/obelisco-tru/pedidos/pedi-y-retira/',
    offerCategory: 'Ofertas',
    map: {
      mac: ['Hamburguesas', '220'],
      cheese: ['Hamburguesas', '160'],
      quarter: ['Hamburguesas', '240'],
      double: ['Hamburguesas', '7163'],
      triple: ['Hamburguesas', '1526'],
      nifica: ['Hamburguesas', '2040'],
      chicken: ['Pollo y McNuggets', '290'],
      crispy: ['Pollo y McNuggets', '48979'],
      n6: ['Pollo y McNuggets', '300'],
      n10: ['Pollo y McNuggets', '4725'],
      n20: ['Pollo y McNuggets', '320'],
      small: ['Para Acompañar', '360'],
      medium: ['Para Acompañar', '370'],
      large: ['Para Acompañar', '380'],
      coke: ['Bebidas', '500'],
      cokeL: ['Bebidas', '570'],
      zero: ['Bebidas', '893'],
      zeroL: ['Bebidas', '897'],
      sprite: ['Bebidas', '7086'],
      fanta: ['Bebidas', '530'],
      oreo: ['Postres', '2060'],
      mm: ['Postres', '1961'],
      macMeal: ['McCombos', '26000'],
      macLarge: ['McCombos', '26050'],
      quarterMeal: ['McCombos', '26003'],
      quarterLarge: ['McCombos', '26053'],
      doubleMeal: ['McCombos', '26004'],
      doubleLarge: ['McCombos', '26054'],
      tripleMeal: ['McCombos', '26200'],
      tripleLarge: ['McCombos', '26202'],
      nificaMeal: ['McCombos', '26002'],
      chickenMeal: ['McCombos', '26352'],
      crispyMeal: ['McCombos', '48980'],
      n10Meal: ['McCombos', '26005'],
      n10Large: ['McCombos', '26055'],
      n20Meal: ['McCombos', '26354'],
      happy: ['Cajita Feliz', '26014'],
      happyCheese: ['Cajita Feliz', '26015'],
      happy4: ['Cajita Feliz', '26016'],
      happy6: ['Cajita Feliz', '27011'],
    },
    offerItems: { 2760: 'chickenMeal' },
  },
  BR: {
    kind: 'arcos',
    host: 'https://api-mcd-ecommerce-br.appmcdonalds.com',
    country: 'BR',
    currency: 'BRL',
    appVersion: '3.21.1',
    area: 'MOP',
    restaurantCode: 'PLT',
    source: 'McDonald’s App',
    sourceUrl:
      'https://www.mcdonalds.com.br/restaurantes/sao-paulo/paulista-plt-plt/pedidos/peca-e-retire/',
    offerCategory: 'Promoções - Peça e Retire',
    map: {
      mac: ['Sanduíches', '55'],
      cheese: ['Sanduíches', '24'],
      quarter: ['Sanduíches', '48'],
      double: ['Sanduíches', '92371'],
      chicken: ['Sanduíches', '62'],
      crispy: ['Sanduíches', '70697'],
      n6: ['Acompanhamentos', '75569'],
      n10: ['Acompanhamentos', '602846'],
      small: ['Acompanhamentos', '40099'],
      medium: ['Acompanhamentos', '123'],
      large: ['Acompanhamentos', '130'],
      mm: ['Sobremesas', '82515'],
      macMeal: ['McOfertas', '9600071'],
      quarterMeal: ['McOfertas', '9600101'],
      doubleMeal: ['McOfertas', '9624190'],
      crispyMeal: ['McOfertas', '9601135'],
      chickenMeal: ['McOfertas', '9600149'],
      happy: ['McLanche Feliz', '9601016'],
      happyCheese: ['McLanche Feliz', '9601023'],
    },
    offerItems: {
      9623921: 'macMeal',
      9984276: 'chickenMeal',
      92161: 'small',
      9097678: 'large',
    },
  },
  MX: {
    kind: 'arcos',
    host: 'https://api-mcd-ecommerce-mx.appmcdonalds.com',
    country: 'MX',
    currency: 'MXN',
    appVersion: '3.21.1',
    area: 'MOP',
    restaurantCode: '003',
    source: 'McDonald’s App',
    sourceUrl: 'https://www.mcdonalds.com.mx/restaurantes/ciudad-de-mexico/polanco-003',
    offerCategory: 'Me encanta AhorrAPP',
    map: {
      mac: ['A la Carta Comida', '1003'],
      cheese: ['A la Carta Comida', '1001'],
      quarter: ['A la Carta Comida', '1005'],
      nifica: ['A la Carta Comida', '1009'],
      chicken: ['A la Carta Comida', '1006'],
      chickenMeal: ['McTrios Medianos', '26352'],
      n20: ['A la Carta Comida', '1033'],
      n6: ['A la Carta Comida', '1031'],
      n10: ['A la Carta Comida', '1034'],
      large: ['A la Carta Comida', '1502'],
      coke: ['Bebidas', '2040'],
      zero: ['Bebidas', '8041'],
      sprite: ['Bebidas', '12968'],
      fanta: ['Bebidas', '2041'],
      oreo: ['Postres y Malteadas', '4716'],
      macMeal: ['McTrios Medianos', '26000'],
      macLarge: ['McTrios Grandes', '26050'],
      quarterMeal: ['McTrios Medianos', '26003'],
      doubleMeal: ['McTrios Medianos', '26004'],
      nificaMeal: ['McTrios Medianos', '26002'],
      n10Meal: ['McTrios Medianos', '26005'],
      n20Meal: ['McTrios Medianos', '26354'],
      happy: ['Cajita Feliz', '26014'],
      happy4: ['Cajita Feliz', '26016'],
    },
    offerItems: {
      49561: 'macMeal',
      50317: 'macMeal',
      50138: 'macLarge',
    },
  },
  JP: {
    kind: 'japan-html',
    country: 'JP',
    currency: 'JPY',
    source: 'McDonald’s Japan official menu',
    sourceUrl: 'https://www.mcdonalds.co.jp/menu/',
    pages: {
      burger: 'https://www.mcdonalds.co.jp/menu/burger/',
      set: 'https://www.mcdonalds.co.jp/menu/set/',
      dessert: 'https://www.mcdonalds.co.jp/menu/dessert/',
      happyset: 'https://www.mcdonalds.co.jp/menu/happyset/',
    },
    products: {
      mac: { page: 'burger', id: '1210', name: 'ビッグマック®' },
      cheese: { page: 'burger', id: '1020', name: 'チーズバーガー' },
      macMeal: { page: 'set', id: '800000', name: 'ビッグマック® セット' },
      happy: { page: 'happyset', id: '800051', name: 'ハンバーガー ハッピーセット®' },
      happyCheese: { page: 'happyset', id: '800050', name: 'チーズバーガー ハッピーセット®' },
      oreo: { page: 'dessert', id: '8614', name: 'マックフルーリー® オレオ® クッキー' },
    },
    sizes: {
      '2010': { small: 'S', medium: 'M', large: 'L' },
      '3110': { coke: 'M', cokeL: 'L' },
      '3270': { zero: 'M', zeroL: 'L' },
    },
    lunchCategory: 'ひるまック',
    lunchItemIds: { 800043: 'macMeal' },
  },
  US: {
    kind: 'gma-app',
    country: 'US',
    market: 'US',
    language: 'en-US',
    currency: 'USD',
    source: 'McDonald’s App',
    sourceUrl: 'https://www.mcdonalds.com/us/en-us/full-menu.html',
    authUrl: 'https://us-prod.api.mcd.com/v1/security/auth/token',
    menuUrl: 'https://us-prod.api.mcd.com/us/gma/api/v1/restaurants/20104/menus',
    clientIdEnv: 'MCD_US_CLIENT_ID',
    clientSecretEnv: 'MCD_US_CLIENT_SECRET',
    restaurant: {
      id: '20104',
      name: 'Downtown Chicago',
      code: '20104',
      address: '111 W Jackson',
      city: 'Chicago, IL',
    },
    map: {
      mac: '5',
      cheese: '3',
      quarter: '7',
      double: '3426',
      triple: '780',
      chicken: '4314',
      crispy: '370',
      n6: '60',
      n10: '5280',
      n20: '61',
      small: '6050',
      medium: '8932',
      large: '6053',
      coke: '521',
      cokeL: '522',
      zero: '2184',
      zeroL: '2185',
      sprite: '721',
      oreo: '3832',
      mm: '3830',
      macMeal: '8936',
      macLarge: '6173',
      quarterMeal: '8941',
      quarterLarge: '6323',
      doubleMeal: '8939',
      doubleLarge: '6233',
      tripleMeal: '8954',
      tripleLarge: '8666',
      crispyMeal: '369',
      n10Meal: '8946',
      n10Large: '3065',
      happy: '6975',
      happyCheese: '7001',
      happy4: '7002',
      happy6: '7780',
    },
  },
  GB: {
    kind: 'gma-app',
    country: 'UK',
    market: 'UK',
    language: 'en-GB',
    currency: 'GBP',
    source: 'McDonald’s App',
    sourceUrl: 'https://www.mcdonalds.com/gb/en-gb/menu.html',
    authUrl: 'https://eu-prod.api.mcd.com/v1/security/auth/token',
    menuUrl: 'https://eu-prod.api.mcd.com/uk/gma/api/v1/restaurants/8261495/menus',
    clientIdEnv: 'MCD_UK_CLIENT_ID',
    clientSecretEnv: 'MCD_UK_CLIENT_SECRET',
    restaurant: {
      id: '8261495',
      name: 'Leicester Square',
      code: '8261495',
      address: '48 Leicester Square',
      city: 'City of Westminster, WC2H 7LU',
    },
    map: {
      mac: '1100',
      cheese: '1010',
      quarter: '1060',
      double: '1210',
      chicken: '1472',
      n6: '1400',
      n20: '1420',
      small: '4800',
      medium: '4810',
      large: '4820',
      coke: '3005',
      cokeL: '3010',
      zero: '3172',
      zeroL: '3173',
      sprite: '3405',
      fanta: '3238',
      oreo: '6554',
      macMeal: '6000',
      macLarge: '6100',
      quarterMeal: '6020',
      quarterLarge: '6120',
      doubleMeal: '6265',
      doubleLarge: '6270',
      chickenMeal: '6024',
      happy: '2879',
      happyCheese: '2880',
      happy4: '2881',
    },
  },
};

const GMA_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

export function priceOf(product) {
  const cents = product.price?.amount > 0 ? product.price.amount : product.unifiedPrice?.amount;
  if (!Number.isFinite(cents) || cents <= 0) throw new Error(`No price for ${product.name}`);
  return Math.round(cents) / 100;
}

export function resolvePrices(menu, map) {
  const products = menu.flatMap((category) =>
    (category.products || []).map((product) => ({ ...product, category: category.title })),
  );
  const prices = {};
  for (const [item, [category, identifier]] of Object.entries(map)) {
    const found = products.filter((p) => p.category === category && p.identifier === identifier);
    if (found.length !== 1) {
      throw new Error(`Expected one ${category}/${identifier} for ${item}, found ${found.length}`);
    }
    prices[item] = priceOf(found[0]);
  }
  return prices;
}

export function resolveGmaPrices(response, map) {
  const channelMenus = response?.channelMenus;
  const pickup = channelMenus?.channels?.GMA_PICKUP;
  if (!pickup) throw new Error('GMA_PICKUP channel not found');
  const lookup = pickup.productLookup || {};
  const menuIds = new Set();
  const visit = (group) => {
    for (const item of group.items || []) {
      if (item.ID != null) menuIds.add(String(item.ID));
      for (const option of item.options || []) {
        if (option.ID != null) menuIds.add(String(option.ID));
      }
    }
    for (const child of group.groups || []) visit(child);
  };
  for (const menu of pickup.menus || []) {
    for (const group of menu.groups || []) visit(group);
  }
  const digits = Number(channelMenus.currency?.decimalDigits ?? 2);
  const divisor = 10 ** digits;
  const prices = {};
  for (const [item, rawId] of Object.entries(map)) {
    const id = String(rawId);
    const product = lookup[id];
    if (!product) throw new Error(`Missing GMA product ${id} for ${item}`);
    if (!menuIds.has(id)) throw new Error(`GMA product ${id} not in pickup menu for ${item}`);
    const cents = product.base?.[0];
    if (!Number.isFinite(cents) || cents <= 0) throw new Error(`No GMA price for ${item}`);
    prices[item] = Math.round(cents) / divisor;
  }
  return prices;
}

const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const shorten = (value, length = 300) =>
  value.length > length ? `${value.slice(0, length - 1).trimEnd()}…` : value;

function formatDay(day) {
  return day ? day.slice(0, 10) : '';
}

function validity(promotion) {
  const bits = [];
  const from = formatDay(promotion.dateFrom);
  const to = formatDay(promotion.dateTo);
  if (from || to) bits.push(`valid ${from || '…'} to ${to || '…'}`);
  const days = promotion.timeSlotsService?.daysOfWeek || [];
  const windows = new Set();
  for (const day of days) {
    for (const slot of day.timePeriods || []) {
      windows.add(`${slot.hourOpen || slot.start || ''}–${slot.hourClose || slot.end || ''}`);
    }
  }
  if (windows.size) {
    const allDays = days.length === 7;
    const hours = [...windows].join(', ');
    bits.push(allDays ? `daily ${hours}` : `${days.map((d) => d.day).join(', ')} ${hours}`);
  }
  return bits.join(', ');
}

export function buildOffers({ menu, cfg, date, sourceUrl }) {
  const products = menu.flatMap((category) =>
    (category.products || []).map((product) => ({ ...product, category: category.title })),
  );
  const identifierItems = new Map(
    Object.entries(cfg.map).map(([item, [, identifier]]) => [identifier, item]),
  );
  const offers = [];
  const seen = new Set();
  const add = (offer) => {
    const key = [offer.item || '', offer.name, offer.price].join('|');
    if (seen.has(key)) return;
    seen.add(key);
    offers.push(offer);
  };

  const offerCategory = menu.find((category) => category.title === cfg.offerCategory);
  if (!offerCategory) throw new Error(`Offer category not found: ${cfg.offerCategory}`);
  for (const product of offerCategory.products || []) {
    let price;
    try {
      price = priceOf(product);
    } catch {
      continue;
    }
    const desc = shorten(clean(product.description));
    const terms = [desc, `Public app pickup offer · ${cfg.offerCategory}`].filter(Boolean).join(' · ');
    const item = cfg.offerItems[product.identifier];
    add({
      name: product.name,
      price,
      terms,
      url: sourceUrl,
      date,
      ...(item ? { item } : {}),
    });
  }

  for (const product of products) {
    if (product.category === cfg.offerCategory) continue;
    let regular;
    try {
      regular = priceOf(product);
    } catch {
      continue;
    }
    for (const promotion of product.promotions || []) {
      if (promotion.active === false) continue;
      const price = promotion.prices?.priceWithDiscount / 100;
      if (!Number.isFinite(price) || price <= 0 || price >= regular) continue;
      const kind =
        promotion.type === 'PRODUCT_PERCENTAGE'
          ? `${promotion.amount}% off`
          : 'Fixed app price';
      const validityText = validity(promotion);
      const terms = shorten(
        [
          `Public app offer · ${kind}`,
          validityText,
          promotion.allRestaurants === false ? 'selected restaurants' : '',
        ]
          .filter(Boolean)
          .join(' · '),
      );
      const item = identifierItems.get(product.identifier);
      add({
        name: `${product.name} · ${kind}`,
        price,
        terms,
        url: sourceUrl,
        date,
        ...(item ? { item } : {}),
      });
    }
  }
  if (!offers.length) throw new Error(`No public offers found for ${cfg.country}`);
  return offers;
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

async function fetchJson(url, cfg) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'donaldindex-refresh/1.0',
      'X-app-country': cfg.country,
      'X-app-version': cfg.appVersion,
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      Accept: 'text/html,application/xhtml+xml',
      'User-Agent': 'donaldindex-refresh/1.0',
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
}

export function parseJapanProducts(html) {
  const products = [];
  const pattern =
    /"id":"(\d+)","name":"([^"]+)","brand":"[^"]*","is_set":"[^"]*","category":"([^"]*)","variant":[^,]*,"coupon":[^,]*,"price":"?(\d+)"?/g;
  for (const match of html.matchAll(pattern)) {
    products.push({ id: match[1], name: match[2], category: match[3], price: Number(match[4]) });
  }
  return products;
}

export function parseJapanSizes(html) {
  const sizes = {};
  const pattern =
    /pdp__product-info-quantity'>([SML])サイズ<\/span>[\s\S]{0,500}?product-section-price-primary-val'>([\d,]+)~?<\/span>/g;
  for (const match of html.matchAll(pattern)) {
    sizes[match[1]] = Number(match[2].replaceAll(',', ''));
  }
  return sizes;
}

async function refreshArcos(code, cfg, pause) {
  const restaurantUrl = `${cfg.host}/restaurants/code/${encodeURIComponent(cfg.restaurantCode)}?area=${cfg.area}`;
  await pause();
  const restaurant = await fetchJson(restaurantUrl, cfg);
  if (!restaurant?.id || restaurant.active === false) {
    throw new Error(`Restaurant unavailable: ${code}/${cfg.restaurantCode}`);
  }
  if (String(restaurant.code).toUpperCase() !== String(cfg.restaurantCode).toUpperCase()) {
    throw new Error(`Restaurant code mismatch: ${code}/${cfg.restaurantCode}`);
  }
  const menuUrl = `${cfg.host}/catalog/menu/lite?restaurant=${encodeURIComponent(restaurant.id)}&area=${cfg.area}&outdaypart=true`;
  await pause();
  const menu = await fetchJson(menuUrl, cfg);
  if (!Array.isArray(menu) || menu.length < 2) throw new Error(`Unexpected menu: ${code}`);
  const checked = new Date().toISOString();
  const date = formatDate(checked);
  const prices = resolvePrices(menu, cfg.map);
  const offers = buildOffers({ menu, cfg: { ...cfg, country: code }, date, sourceUrl: cfg.sourceUrl });
  return {
    checked,
    date,
    currency: cfg.currency,
    area: cfg.area,
    appVersion: cfg.appVersion,
    source: cfg.source,
    sourceUrl: cfg.sourceUrl,
    apiUrl: menuUrl,
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      code: restaurant.code,
      address: restaurant.address,
      city: restaurant.city,
    },
    prices,
    offers,
  };
}

async function refreshJapan(code, cfg, pause) {
  const pages = {};
  for (const [name, url] of Object.entries(cfg.pages)) {
    await pause();
    pages[name] = parseJapanProducts(await fetchText(url));
  }
  const prices = {};
  for (const [item, expected] of Object.entries(cfg.products)) {
    const matches = pages[expected.page].filter(
      (product) => product.id === expected.id && product.name === expected.name,
    );
    const values = [...new Set(matches.map((product) => product.price))];
    if (!values.length || values.length > 1 || !(values[0] > 0)) {
      throw new Error(`Missing or ambiguous Japan product: ${item}/${expected.id}`);
    }
    prices[item] = values[0];
  }
  for (const [productId, sizeMap] of Object.entries(cfg.sizes)) {
    await pause();
    const sizes = parseJapanSizes(await fetchText(`https://www.mcdonalds.co.jp/products/${productId}/`));
    for (const [item, size] of Object.entries(sizeMap)) {
      if (!(sizes[size] > 0)) throw new Error(`Missing Japan size: ${productId}/${size}`);
      prices[item] = sizes[size];
    }
  }
  const offers = pages.set
    .filter((product) => product.category === cfg.lunchCategory)
    .map((product) => ({
      name: product.name,
      price: product.price,
      terms: `${cfg.lunchCategory} weekday lunch offer · Official starting price`,
      url: cfg.pages.set,
      ...(cfg.lunchItemIds[product.id] ? { item: cfg.lunchItemIds[product.id] } : {}),
    }));
  if (!offers.length) throw new Error(`No Japan lunch offers found for ${code}`);
  const checked = new Date().toISOString();
  const date = formatDate(checked);
  for (const offer of offers) offer.date = date;
  return {
    checked,
    date,
    currency: cfg.currency,
    source: cfg.source,
    sourceUrl: cfg.sourceUrl,
    prices,
    offers,
  };
}

async function refreshGma(code, cfg, pause) {
  const clientId = process.env[cfg.clientIdEnv];
  const clientSecret = process.env[cfg.clientSecretEnv];
  if (!clientId || !clientSecret) {
    throw new Error(`${code} needs ${cfg.clientIdEnv} and ${cfg.clientSecretEnv}`);
  }
  const tokenRequest = async () => {
    await pause();
    const response = await fetch(cfg.authUrl, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        Accept: 'application/json',
        'Accept-Language': cfg.language,
        'mcd-marketid': cfg.market,
        'mcd-clientid': clientId,
        'mcd-sourceapp': 'GMA',
        'User-Agent': GMA_UA,
      },
      body: 'grantType=client_credentials',
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw new Error(`${cfg.authUrl}: HTTP ${response.status}`);
    const data = await response.json();
    const token = data?.response?.token || data?.token;
    if (typeof token !== 'string' || !token) throw new Error(`No GMA token for ${code}`);
    return token;
  };
  const token = await tokenRequest();
  await pause();
  const response = await fetch(cfg.menuUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'Accept-Language': cfg.language,
      'mcd-marketid': cfg.market,
      'mcd-clientid': clientId,
      'mcd-sourceapp': 'GMA',
      'mcd-uuid': '"',
      'User-Agent': GMA_UA,
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`${cfg.menuUrl}: HTTP ${response.status}`);
  const menu = await response.json();
  const checked = new Date().toISOString();
  const date = formatDate(checked);
  const prices = resolveGmaPrices(menu, cfg.map);
  return {
    checked,
    date,
    currency: cfg.currency,
    pricing: menu.channelMenus.pricing,
    source: cfg.source,
    sourceUrl: cfg.sourceUrl,
    apiUrl: cfg.menuUrl,
    restaurant: cfg.restaurant,
    prices,
    offers: [],
  };
}

function fresh(entry, now = Date.now()) {
  const checked = Date.parse(entry?.checked);
  return Number.isFinite(checked) && now - checked < CACHE_MS && now >= checked;
}

// Combines a stored refresh with the bundled snapshot, so a newer commit wins over older stored data.
export function latest(stored) {
  const newest = (a, b) => (Date.parse(a?.checked) > Date.parse(b.checked) ? a : b);
  return {
    fx: newest(stored?.fx, saved.fx),
    appdata: Object.fromEntries(
      Object.entries(saved.appdata).map(([code, entry]) => [
        code,
        newest(stored?.appdata?.[code], entry),
      ]),
    ),
  };
}

// Whatever cannot be read keeps its `previous` value. `complete` is false when anything failed.
export async function refresh({ appdata, fx }, force = false) {
  const next = { ...appdata };
  let complete = true;
  let previousRequest = 0;
  const pause = async () => {
    if (!previousRequest) return;
    const wait = REQUEST_GAP_MS - (Date.now() - previousRequest);
    if (wait > 0) await delay(wait);
  };
  for (const [code, cfg] of Object.entries(markets)) {
    const previous = appdata[code];
    if (!force && fresh(previous)) {
      console.log(`${code}: cached (${previous.date})`);
      continue;
    }
    try {
      const refreshMarket =
        cfg.kind === 'japan-html'
          ? refreshJapan
          : cfg.kind === 'gma-app'
            ? refreshGma
            : refreshArcos;
      const entry = await refreshMarket(code, cfg, async () => {
        await pause();
        previousRequest = Date.now();
      });
      next[code] = entry;
      console.log(`${code}: ${Object.keys(entry.prices).length} prices, ${entry.offers.length} offers`);
    } catch (error) {
      complete = false;
      console.error(`${code}: ${error.message}; keeping previous snapshot`);
    }
  }
  let rates = fx;
  try {
    const checked = new Date().toISOString();
    const perDollar = await exchangeRates(Object.keys(fx.perDollar));
    rates = { checked, date: formatDate(checked), perDollar };
  } catch (error) {
    complete = false;
    console.error(`Exchange rates: ${error.message}; keeping previous ones`);
  }
  return { complete, prices: { fx: rates, appdata: next } };
}

export const toModule = ({ fx, appdata }) =>
  `// Generated by refresh.mjs from public McDonald’s App pickup menus. Do not edit by hand.
// Units per US dollar. ARS is the official selling rate.
export const fx = ${JSON.stringify(fx, null, 2)};

export const appdata = ${JSON.stringify(appdata, null, 2)};\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { complete, prices } = await refresh(saved, process.argv.includes('--force'));
  const tmp = 'site/appdata.js.new';
  writeFileSync(tmp, toModule(prices));
  renameSync(tmp, 'site/appdata.js');
  if (!complete) process.exitCode = 1;
}
