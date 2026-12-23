import { renameSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { shops as previous } from './site/franui.js';

// Each store reader returns every Franuí product it finds as
// { product, price, regular, inStock, url }. The cheapest one in stock wins.

const decode = (text) =>
  text
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&');

async function get(url) {
  const response = await fetch(url, {
    headers: { Accept: 'text/html,application/json', 'User-Agent': 'donaldindex-refresh/1.0' },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
const getJson = async (url) => JSON.parse(await get(url));

const vtex = (host) => async () => {
  const products = await getJson(
    `https://${host}/api/catalog_system/pub/products/search?ft=franui`,
  );
  return products.flatMap(({ productName, linkText, items }) =>
    items.map(({ sellers }) => {
      const offer = sellers[0].commertialOffer;
      return {
        product: productName,
        price: offer.Price,
        regular: offer.ListPrice,
        inStock: offer.AvailableQuantity > 0,
        url: `https://${host}/${encodeURI(linkText)}/p`,
      };
    }),
  );
};

// Rohlik, Knuspr, Kifli and Sezamo are one group and share an API.
const rohlik = (host) => async () => {
  const { data } = await getJson(
    `https://${host}/services/frontend-service/search-metadata?search=franui&offset=0&limit=20&companyId=1`,
  );
  return data.productList.map((item) => ({
    product: `${item.productName} ${item.textualAmount}`,
    price: item.price.full,
    regular: item.originalPrice.full,
    inStock: item.inStock,
    url: `https://${host}/${item.baseLink}`,
  }));
};

export function parseProducts(html, pageUrl) {
  const products = [];
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (node['@type'] === 'Product' && node.offers) {
      const offer = [node.offers].flat()[0];
      products.push({
        product: decode(node.name),
        price: Number(offer.price ?? offer.lowPrice),
        inStock: !/OutOfStock|SoldOut|Discontinued/.test(offer.availability),
        url: typeof offer.url === 'string' ? offer.url : pageUrl,
      });
      return;
    }
    Object.values(node).forEach(visit);
  };
  for (const [, json] of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      visit(JSON.parse(json));
    } catch {
      // Other blocks on the page can be malformed; a missing product fails later.
    }
  }
  return products;
}
// `size` completes a product name that leaves the tub size out.
const structured = (url, size = '') => async () =>
  parseProducts(await get(url), url).map((item) => ({ ...item, product: item.product + size }));

function parseBennet(html) {
  return [...html.matchAll(/data-name="([^"]*)"[^>]*?data-gtm-url="([^"]*)"[^>]*?data-price="([\d.]+)"[^>]*?data-pricePerUnit="([\d.]+)"[^>]*?data-stock="(\w+)"/g)].map(
    ([, name, path, price, perKilo, stock]) => ({
      product: `${decode(name)} ${Math.round((price / perKilo) * 1000)} g`,
      price: Number(price),
      inStock: stock !== 'outOfStock',
      url: `https://www.bennet.com${path}`,
    }),
  );
}

function parseMyMarket(html) {
  return [...html.matchAll(/<article[^>]*data-google-analytics-item-value="([^"]*)"[\s\S]*?<\/article>/g)].map(
    ([article, json]) => {
      const item = JSON.parse(decode(json));
      return {
        product: item.name,
        price: Number(item.price),
        inStock: article.includes('data-add-to-cart-variant-value'),
        url: article.match(/href="(https:\/\/www\.mymarket\.gr\/[^"]+)"/)[1],
      };
    },
  );
}

function parseNemlig(html) {
  return [...html.matchAll(/"product":(\{"id":"\d+".*?"availability":\{[^{}]*\})/g)].map(([, json]) => {
    const item = JSON.parse(`${json}}`);
    return {
      product: `${item.title}, ${item.description}`,
      price: item.price / 100,
      regular: item.priceOriginal / 100,
      inStock: item.availability.type === 'Available',
      url: `https://www.nemlig.com/${item.url}`,
    };
  });
}

async function fairPrice() {
  const url =
    'https://www.fairprice.com.sg/product/franui-frozen-raspberries-pink-white-raspberry-chocolate-150g-13299450';
  const html = await get(url);
  return [
    {
      product: 'Franui Frozen Raspberries - Pink White & Raspberry Chocolate 150 g',
      price: Number(html.match(/"priceCurrency": "SGD",\s*"price": "([\d.]+)"/)?.[1]),
      regular: Number(html.match(/"mrp":"([\d.]+)"/)?.[1]),
      inStock: /"availability": "https:\/\/schema\.org\/InStock"/.test(html),
      url,
    },
  ];
}

async function frisco() {
  const { products } = await getJson(
    'https://www.frisco.pl/app/commerce/api/v1/offer/products/query?search=franui&purpose=Listing&pageIndex=1&pageSize=20&includeFacets=false&deliveryMethod=Van',
  );
  return products.map(({ productId, product }) => ({
    product: `${product.brand} ${product.name.pl} ${product.grammage * 1000} g`,
    price: product.price.price,
    inStock: product.isAvailable && product.isStocked,
    url: `https://www.frisco.pl/pid,${productId}/stn,product`,
  }));
}

async function biggie() {
  const { items } = await getJson(
    'https://api.app.biggie.com.py/api/articles?take=20&skip=0&query=franui',
  );
  return items.map((item) => ({
    product: item.name,
    price: item.isOnOffer ? item.priceSaleOffer : item.price,
    regular: item.price,
    inStock: item.enabled === 1 && !item.isDeletedWeb,
    url: `https://biggie.com.py/products/${item.code}`,
  }));
}

const byHand = {
  note: 'This store blocks automated requests, so we checked the price by hand.',
  noteEs: 'Esta tienda bloquea las consultas automáticas; revisamos el precio a mano.',
};

// Only big supermarket chains and national online supermarkets belong here.
const countries = {
  AR: {
    name: 'Argentina',
    flag: '🇦🇷',
    currency: 'ARS',
    stores: {
      Jumbo: vtex('www.jumbo.com.ar'),
      Disco: vtex('www.disco.com.ar'),
      Vea: vtex('www.vea.com.ar'),
      Carrefour: vtex('www.carrefour.com.ar'),
      MásOnline: vtex('www.masonline.com.ar'),
    },
  },
  AE: {
    name: 'United Arab Emirates',
    nameEs: 'Emiratos Árabes Unidos',
    flag: '🇦🇪',
    currency: 'AED',
    manual: {
      store: 'Lulu',
      product: 'Franui Fresh Frozen Raspberries in White And Milk Chocolate 150 g',
      price: 34.9,
      url: 'https://gcc.luluhypermarket.com/en-ae/franui-fresh-frozen-raspberries-in-white-and-milk-chocolate-150-g/p/2139484',
      date: '23 Dec 2026',
      ...byHand,
    },
  },
  AT: {
    name: 'Austria',
    flag: '🇦🇹',
    currency: 'EUR',
    stores: {
      Billa: structured(
        'https://shop.billa.at/produkte/franui-raspberry-white-und-milk-choco-00880841',
        ' 150 g',
      ),
    },
  },
  BR: {
    name: 'Brazil',
    nameEs: 'Brasil',
    flag: '🇧🇷',
    currency: 'BRL',
    stores: {
      Zaffari: vtex('www.zaffari.com.br'),
      'Super Muffato': vtex('www.supermuffato.com.br'),
    },
  },
  CL: {
    name: 'Chile',
    flag: '🇨🇱',
    currency: 'CLP',
    stores: { Jumbo: structured('https://www.jumbo.cl/franui') },
  },
  CO: {
    name: 'Colombia',
    flag: '🇨🇴',
    currency: 'COP',
    stores: {
      Jumbo: vtex('www.jumbocolombia.com'),
      Carulla: vtex('www.carulla.com'),
      Olímpica: vtex('www.olimpica.com'),
    },
  },
  CZ: {
    name: 'Czechia',
    nameEs: 'Chequia',
    flag: '🇨🇿',
    currency: 'CZK',
    stores: { Rohlik: rohlik('www.rohlik.cz') },
  },
  DE: {
    name: 'Germany',
    nameEs: 'Alemania',
    flag: '🇩🇪',
    currency: 'EUR',
    stores: { Knuspr: rohlik('www.knuspr.de') },
  },
  DK: {
    name: 'Denmark',
    nameEs: 'Dinamarca',
    flag: '🇩🇰',
    currency: 'DKK',
    stores: { Nemlig: async () => parseNemlig(await get('https://www.nemlig.com/?search=franui')) },
  },
  ES: {
    name: 'Spain',
    nameEs: 'España',
    flag: '🇪🇸',
    currency: 'EUR',
    manual: {
      store: 'Carrefour',
      product: 'Frambuesas cubiertas de chocolate blanco y chocolate de frambuesa Pink Franuí 150 g',
      price: 4.95,
      url: 'https://www.carrefour.es/supermercado/frambuesas-glaseadas-cubiertas-de-chocolate-blanco-y-chocolate-de-frambuesa-pink-franui-150-g/R-VC4AECOMM-700835/p',
      date: '23 Dec 2026',
      ...byHand,
    },
  },
  FR: {
    name: 'France',
    nameEs: 'Francia',
    flag: '🇫🇷',
    currency: 'EUR',
    manual: {
      store: 'Carrefour',
      product: 'Framboises Enrobées Chocolat Blanc et Noir FRANUI 150 g',
      price: 4.12,
      regular: 5.49,
      url: 'https://www.carrefour.fr/p/framboises-enrobees-chocolat-blanc-et-noir-franui-8437020396028',
      date: '23 Dec 2026',
      note: `${byHand.note} It varies by branch.`,
      noteEs: `${byHand.noteEs} Varía según la sucursal.`,
    },
  },
  GR: {
    name: 'Greece',
    nameEs: 'Grecia',
    flag: '🇬🇷',
    currency: 'EUR',
    stores: {
      'My Market': async () => parseMyMarket(await get('https://www.mymarket.gr/franui')),
    },
  },
  HU: {
    name: 'Hungary',
    nameEs: 'Hungría',
    flag: '🇭🇺',
    currency: 'HUF',
    stores: {
      Auchan: structured(
        'https://auchan.hu/shop/franui-feher-csokoladeval-es-tejcsokoladeval-bevont-fagyasztott-malna-150-g.p-965123',
      ),
      Kifli: rohlik('www.kifli.hu'),
    },
  },
  IT: {
    name: 'Italy',
    nameEs: 'Italia',
    flag: '🇮🇹',
    currency: 'EUR',
    stores: {
      Bennet: async () => parseBennet(await get('https://www.bennet.com/search?q=franui')),
    },
  },
  MX: {
    name: 'Mexico',
    nameEs: 'México',
    flag: '🇲🇽',
    currency: 'MXN',
    stores: { Chedraui: vtex('www.chedraui.com.mx') },
  },
  NL: {
    name: 'Netherlands',
    nameEs: 'Países Bajos',
    flag: '🇳🇱',
    currency: 'EUR',
    stores: {
      Jumbo: structured(
        'https://www.jumbo.com/producten/franui-frambozen-in-witte-melkchocolade-vriesvers-150-g-708243CUP',
      ),
    },
  },
  PE: {
    name: 'Peru',
    nameEs: 'Perú',
    flag: '🇵🇪',
    currency: 'PEN',
    stores: { 'Plaza Vea': vtex('www.plazavea.com.pe'), Wong: vtex('www.wong.pe') },
  },
  PL: {
    name: 'Poland',
    nameEs: 'Polonia',
    flag: '🇵🇱',
    currency: 'PLN',
    stores: { Frisco: frisco },
  },
  PT: {
    name: 'Portugal',
    flag: '🇵🇹',
    currency: 'EUR',
    stores: {
      Auchan: structured(
        'https://www.auchan.pt/pt/congelados/gelados/gelados-individuais/framboesas-franui-cobertas-com-chocolate-branco-e-chocolate-de-leite-150g/4029417.html',
      ),
    },
  },
  PY: {
    name: 'Paraguay',
    flag: '🇵🇾',
    currency: 'PYG',
    stores: { Biggie: biggie },
  },
  RO: {
    name: 'Romania',
    nameEs: 'Rumania',
    flag: '🇷🇴',
    currency: 'RON',
    stores: { Auchan: vtex('www.auchan.ro'), Sezamo: rohlik('www.sezamo.ro') },
  },
  SG: {
    name: 'Singapore',
    nameEs: 'Singapur',
    flag: '🇸🇬',
    currency: 'SGD',
    stores: { FairPrice: fairPrice },
  },
  UY: {
    name: 'Uruguay',
    flag: '🇺🇾',
    currency: 'UYU',
    stores: { 'El Dorado': vtex('www.eldorado.com.uy') },
  },
};

export function cheapest(products, rate) {
  const tubs = products.filter(
    ({ product, price, inStock }) =>
      /franu/i.test(product) &&
      /150/.test(product) &&
      inStock &&
      // A 150 g tub outside this range is a listing error or a multipack.
      price / rate > 2 &&
      price / rate < 20,
  );
  if (!tubs.length) return undefined;
  const { inStock, regular, ...best } = tubs.reduce((a, b) => (b.price < a.price ? b : a));
  // Some chains publish a placeholder list price, such as ARS 702,479.
  return regular > best.price && regular < best.price * 3 ? { ...best, regular } : best;
}

async function exchangeRates() {
  const [world, official] = await Promise.all([
    getJson('https://open.er-api.com/v6/latest/USD'),
    getJson('https://dolarapi.com/v1/dolares/oficial'),
  ]);
  const rates = { ...world.rates, ARS: official.venta };
  const currencies = [...new Set(Object.values(countries).map(({ currency }) => currency))].sort();
  return Object.fromEntries(
    currencies.map((currency) => {
      if (!(rates[currency] > 0)) throw new Error(`No exchange rate for ${currency}`);
      return [currency, rates[currency]];
    }),
  );
}

async function main() {
  const perDollar = await exchangeRates();
  const checked = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const entries = await Promise.all(
    Object.entries(countries).map(async ([code, { stores = {}, manual, ...country }]) => {
      if (manual) return [code, { ...country, ...manual }];
      const found = await Promise.all(
        Object.entries(stores).map(async ([store, read]) => {
          try {
            const best = cheapest(await read(), perDollar[country.currency]);
            console.log(`${code} ${store}: ${best ? best.price : 'none in stock'}`);
            return best && { store, ...best };
          } catch (error) {
            process.exitCode = 1;
            console.error(`${code} ${store}: ${error.message}`);
          }
        }),
      );
      const best = found.filter(Boolean).sort((a, b) => a.price - b.price)[0];
      if (best) return [code, { ...country, ...best, date: checked }];
      process.exitCode = 1;
      console.error(`${code}: no price; ${previous[code] ? 'keeping the previous one' : 'left out'}`);
      return [code, previous[code]];
    }),
  );
  const shops = Object.fromEntries(entries.filter(([, shop]) => shop));
  const tmp = 'site/franui.js.new';
  writeFileSync(
    tmp,
    `// Generated by refresh-franui.mjs from supermarket websites. Do not edit by hand.
export const checked = ${JSON.stringify(checked)};

// Units per US dollar. ARS is the official selling rate.
export const perDollar = ${JSON.stringify(perDollar, null, 2)};

export const shops = ${JSON.stringify(shops, null, 2)};\n`,
  );
  renameSync(tmp, 'site/franui.js');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
