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

async function coto() {
  const search = 'https://www.coto.com.ar/sitios/cdigi/categoria?Ntt=franui';
  const products = [];
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    const item = node.attributes;
    if (!item?.['sku.activePrice']) return Object.values(node).forEach(visit);
    const regular = Number(item['sku.activePrice'][0]);
    // Offers tied to a card or payment method are in a separate field.
    const [offer] = JSON.parse(item['product.dtoDescuentos'][0]);
    // "35%Dto" applies to one tub; "2x1" or "70% 2da" needs more.
    const single = /^\d+% ?Dto$/i.test(offer?.textoDescuento);
    products.push({
      product: item['product.displayName'][0],
      price: single ? Number(offer.precioDesc.replaceAll('.', '').replace(',', '.')) : regular,
      regular,
      // 1001 is out of stock at branch 200, the site's default.
      inStock: item['product.sDisp_200']?.[0] === '1004',
      url: search,
    });
  };
  visit(await getJson(`${search}&format=json`));
  return products;
}

async function lider() {
  const url = 'https://super.lider.cl/search?q=franui';
  const html = await get(url);
  const { props } = JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]);
  return props.pageProps.initialData.searchResult.itemStacks
    .flatMap(({ items }) => items)
    .filter(({ name, priceInfo }) => name && priceInfo?.linePrice)
    .map((item) => ({
      product: /^franui free$/i.test(item.name) ? `${item.name} 150 g` : item.name,
      price: Number(item.priceInfo.linePrice.replace(/\D/g, '')),
      inStock: item.availabilityStatusV2?.value === 'IN_STOCK',
      url,
    }));
}

// Areté and Casa Rica run the same shop software.
const paraguay = (url) => async () => {
  const html = await get(url);
  const amount = (id) =>
    Number(html.match(new RegExp(`id="${id}"[^>]*>\\s*₲\\.\\s*([\\d.]+)`))?.[1].replaceAll('.', ''));
  return [
    {
      product: 'Helado Franui Frambuesas Chocolate Pink 150 g',
      price: amount('producto-precio'),
      regular: amount('producto-precio-anterior'),
      inStock: true,
      url,
    },
  ];
};

// Tesco's structured data holds the Clubcard price, so read the regular one.
async function tesco() {
  const url = 'https://nakup.itesco.cz/shop/cs-CZ/products/111272861';
  const html = await get(url);
  const regular = Number(html.match(/Běžná cena ([\d.]+) Kč/)?.[1]);
  return parseProducts(html, url).map((item) => ({ ...item, price: regular || NaN }));
}

// Pages that state one price for one tub without structured data.
const single = (url, product, price, inStock, regular) => async () => {
  const html = await get(url);
  return [
    {
      product,
      price: Number(html.match(price)?.[1]),
      regular: Number(regular && html.match(regular)?.[1]),
      inStock: !inStock || inStock.test(html),
      url,
    },
  ];
};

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
      Coto: coto,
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
  BE: {
    name: 'Belgium',
    nameEs: 'Bélgica',
    flag: '🇧🇪',
    currency: 'EUR',
    manual: {
      store: 'Delhaize',
      product: 'Franui Framboise Chocolat au Lait 150 g',
      price: 5.79,
      url: 'https://www.delhaize.be/fr/shop/Surgeles/p/S2024120500809460000',
      date: '23 Dec 2026',
      ...byHand,
    },
  },
  BG: {
    name: 'Bulgaria',
    flag: '🇧🇬',
    currency: 'EUR',
    stores: {
      eBag: structured(
        'https://ebag.bg/en/frozen-raspberries-franui-in-white-and-raspberry-chocolate/644781',
        ' 150 g',
      ),
    },
  },
  BH: {
    name: 'Bahrain',
    nameEs: 'Baréin',
    flag: '🇧🇭',
    currency: 'BHD',
    stores: {
      Alosra: structured(
        'https://www.alosraonline.com/franui-dark-raspberries-ice-cream-150g.html',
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
    stores: { Jumbo: structured('https://www.jumbo.cl/franui'), Lider: lider },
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
  CR: {
    name: 'Costa Rica',
    flag: '🇨🇷',
    currency: 'CRC',
    stores: { Walmart: vtex('www.walmart.co.cr'), Masxmenos: vtex('www.masxmenos.cr') },
  },
  CZ: {
    name: 'Czechia',
    nameEs: 'Chequia',
    flag: '🇨🇿',
    currency: 'CZK',
    stores: { Rohlik: rohlik('www.rohlik.cz'), Tesco: tesco },
  },
  DE: {
    name: 'Germany',
    nameEs: 'Alemania',
    flag: '🇩🇪',
    currency: 'EUR',
    stores: {
      Globus: structured(
        'https://produkte.globus.de/tiefkuehlprodukte/eis/eis-grosspackungen/8437020396028/gefrorene-himbeeren-in-dunkler-schokolade',
        ' Franuí 150 g',
      ),
      Knuspr: rohlik('www.knuspr.de'),
    },
  },
  DK: {
    name: 'Denmark',
    nameEs: 'Dinamarca',
    flag: '🇩🇰',
    currency: 'DKK',
    stores: { Nemlig: async () => parseNemlig(await get('https://www.nemlig.com/?search=franui')) },
  },
  EC: {
    name: 'Ecuador',
    flag: '🇪🇨',
    currency: 'USD',
    stores: {
      Supermaxi: single(
        'https://www.supermaxi.com/producto/frambuesas-congeladas-chocolate-amargo-franui-150-g-1803698',
        'Frambuesas Congeladas Chocolate Amargo Franui 150 g',
        /\$(?:<!-- -->)?([\d.]+)<\/span><span[^>]*>Incluye IVA/,
        /Disponible en</,
      ),
    },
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
  FI: {
    name: 'Finland',
    nameEs: 'Finlandia',
    flag: '🇫🇮',
    currency: 'EUR',
    stores: {
      'S-kaupat': single(
        'https://www.s-kaupat.fi/tuote/franui-maito-ja-valkosuklaalla-paallystetyt-vadelmat-150-g/8437020396011',
        'Franui maito- ja valkosuklaalla päällystetyt vadelmat 150 g',
        /"currentPrice":([\d.]+)/,
      ),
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
      Sklavenitis: structured(
        'https://www.sklavenitis.gr/katepsygmena/pagota-pagakia/pagota-atomika-mini/franui-smeoura-me-epikalupsi-leukis-sokolatas-kai-sokolatas-galaktos-horis-glouteni-150g-1660747/',
      ),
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
      'Coop Firenze': structured(
        'https://prenotalaspesa.coopfirenze.it/surgelati-e-gelati/gelati/snack/0100798455500.html',
        ' Franuí',
      ),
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
      Vomar: structured(
        'https://www.vomar.nl/producten/diepvries/diepvries-fruit/franui-milk-raspberries/306136',
        ' 150 g',
      ),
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
    stores: {
      Areté: paraguay('https://arete.com.py/helado-franui-frambuesas-chocolate-pink-150gr-p197177'),
      'Casa Rica': paraguay(
        'https://casarica.com.py/helado-franui-frambuesas-chocolate-pink-150gr-p39667',
      ),
      Biggie: biggie,
    },
  },
  RO: {
    name: 'Romania',
    nameEs: 'Rumania',
    flag: '🇷🇴',
    currency: 'RON',
    stores: { Auchan: vtex('www.auchan.ro'), Sezamo: rohlik('www.sezamo.ro') },
  },
  SA: {
    name: 'Saudi Arabia',
    nameEs: 'Arabia Saudita',
    flag: '🇸🇦',
    currency: 'SAR',
    stores: {
      Tamimi: single(
        'https://www.tamimimarkets.com/products/raspberries-dipped-in-dark-chocolate-150g-397832',
        'Franui Raspberries Dipped in Dark Chocolate 150 g',
        /\\"pricing\\":\{\\"price\\":([\d.]+)/,
        /\\"variantId\\":\\"397832EA\\"[^{}]*\\"inStock\\":true/,
        /\\"pricing\\":\{[^{}]*\\"old_price\\":([\d.]+)/,
      ),
      Panda: structured(
        'https://panda.sa/en/p/franui-ice-cream-raspberry-milk-chocolate-150g-142380',
      ),
    },
  },
  SG: {
    name: 'Singapore',
    nameEs: 'Singapur',
    flag: '🇸🇬',
    currency: 'SGD',
    stores: { FairPrice: fairPrice },
  },
  US: {
    name: 'United States',
    nameEs: 'Estados Unidos',
    flag: '🇺🇸',
    currency: 'USD',
    manual: {
      store: 'Central Market (H-E-B)',
      product: 'Franui White & Milk Chocolate Frozen Raspberries, 5 oz',
      price: 7.99,
      url: 'https://www.centralmarket.com/product/franui-white-and-milk-chocolate-frozen-raspberries-5-oz/15973520',
      date: '23 Dec 2026',
      note: `${byHand.note} The price is before sales tax.`,
      noteEs: `${byHand.noteEs} El precio no incluye el impuesto a las ventas.`,
    },
  },
  UY: {
    name: 'Uruguay',
    flag: '🇺🇾',
    currency: 'UYU',
    stores: {
      'El Dorado': vtex('www.eldorado.com.uy'),
      Tata: structured(
        'https://www.tata.com.uy/frambuesas-franui-pink-banadas-en-chocolate-blanco-150-g-1000524663/p',
      ),
    },
  },
};

export function cheapest(products, rate) {
  const tubs = products.filter(
    ({ product, price, inStock }) =>
      /fra-?nu/i.test(product) &&
      // The Gold tub holds strawberries; compare raspberries only.
      !/eper|strawberr|fresa|frutilla|morango|fragol|fraise|jahod|erdbeer|c[aă]p[sș]un|truskawk|aardbei/i.test(product) &&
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
