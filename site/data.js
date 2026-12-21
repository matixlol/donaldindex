import { appdata } from './appdata.js';

// Dates of access, not claims about when a restaurant last changed its prices.
export const observed = '21 Dec 2026';
export const reference = appdata.AR.sourceUrl;
export const referenceName = `${appdata.AR.restaurant.name} · ${appdata.AR.restaurant.address}`;
const usDeals = 'https://www.mcdonalds.com/us/en-us/deals.html';
export const catalog = {
  US: [
    {
      name: 'Medium Fries',
      price: 0,
      terms:
        'App coupon · $1 minimum before tax. Rewards opt-in, once a week through 31 Mar 2027. Participating stores, no delivery.',
      url: usDeals,
    },
    {
      name: 'Large Fries',
      price: 0,
      terms:
        'App coupon · First app purchase of $1+ before tax. New Rewards users at participating stores, once through month-end. Allow 48 hours.',
      url: usDeals,
    },
    {
      name: 'Breakfast sandwich',
      price: 2,
      terms:
        'App coupon · Rewards opt-in, once a week through 31 Mar 2027. Participating stores, before tax, no delivery.',
      url: usDeals,
    },
  ],
  MY: [
    {
      name: 'Oreo McFlurry',
      price: 0,
      terms: 'Drive-through only · Spend RM30 or more with Visa, 3–31 Dec 2026.',
      url: 'https://www.mcdonalds.com.my/en/promotion/nikmati-percuma-mcflurrytm-oreor-di-pandu-lalu',
    },
  ],
  GB: [
    {
      name: 'Meal Deal Plus',
      price: 5.59,
      terms: 'Eligible main, side, drink and bonus side.',
      url: 'https://www.mcdonalds.com/gb/en-gb/deals.html',
    },
  ],
};
export const offers = {
  ...catalog,
  AR: appdata.AR.offers,
  BR: appdata.BR.offers,
  MX: appdata.MX.offers,
  JP: appdata.JP.offers,
};

export function quote(code, id, regular, includeOffers) {
  const offer = includeOffers && offers[code]
    ?.filter((deal) => deal.item === id && deal.price > 0 && deal.price < regular)
    .sort((a, b) => a.price - b.price)[0];
  return { regular, offer, price: offer ? offer.price : regular };
}

export const rates = {
  Official: { sell: 1650, date: '18 Dec 2026' },
};

// Each quote inherits its menu's URL (unless overridden), access date and currency.
export const menus = {
  US: {
    name: 'United States',
    nameEs: 'Estados Unidos',
    flag: '🇺🇸',
    currency: 'USD',
    perDollar: 1,
    source: appdata.US.source,
    url: appdata.US.sourceUrl,
    apiUrl: appdata.US.apiUrl,
    official: true,
    checked: appdata.US.checked,
    date: appdata.US.date,
    restaurant: appdata.US.restaurant,
    note: 'Times Square, 1528 Broadway, New York. Public app pickup prices, listed before tax (the app quotes net prices).',
    noteEs: 'Times Square, 1528 Broadway, Nueva York. Precios públicos de la app para retirar, antes de impuestos (la app cotiza en neto).',
    prices: appdata.US.prices,
  },
  BR: {
    name: 'Brazil',
    nameEs: 'Brasil',
    flag: '🇧🇷',
    currency: 'BRL',
    perDollar: 5.676671,
    source: appdata.BR.source,
    url: appdata.BR.sourceUrl,
    apiUrl: appdata.BR.apiUrl,
    official: true,
    checked: appdata.BR.checked,
    date: appdata.BR.date,
    restaurant: appdata.BR.restaurant,
    note: 'Av. Paulista 810, São Paulo. Public app pickup prices. McOfertas are meals; extras cost more.',
    noteEs: 'Av. Paulista 810, San Pablo. Precios públicos de la app para retirar. McOfertas son combos; los extras cuestan más.',
    prices: appdata.BR.prices,
  },
  JP: {
    name: 'Japan',
    nameEs: 'Japón',
    flag: '🇯🇵',
    currency: 'JPY',
    perDollar: 161.649079,
    source: appdata.JP.source,
    url: appdata.JP.sourceUrl,
    official: true,
    checked: appdata.JP.checked,
    date: appdata.JP.date,
    note: 'Official menu starting prices. Sizes show S/M/L starting prices. Weekday lunch sets are listed as offers.',
    noteEs: 'Precios iniciales del menú oficial. Los tamaños muestran precios iniciales S/M/L. Los combos de almuerzo de días hábiles se listan como ofertas.',
    prices: appdata.JP.prices,
    paths: {
      mac: 'burger/',
      cheese: 'burger/',
      small: '../products/2010/',
      medium: '../products/2010/',
      large: '../products/2010/',
      coke: '../products/3110/',
      cokeL: '../products/3110/',
      zero: '../products/3270/',
      zeroL: '../products/3270/',
      oreo: 'dessert/',
      macMeal: 'set/',
      happy: 'happyset/',
      happyCheese: 'happyset/',
    },
  },
  MY: {
    name: 'Malaysia',
    nameEs: 'Malasia',
    flag: '🇲🇾',
    currency: 'MYR',
    perDollar: 4.185931,
    source: 'MCD Menu Malaysia',
    url: 'https://mcdonaldsmenu.my/',
    note: 'Independent Malaysian price guide. Fries and drinks without a named size are excluded.',
    noteEs: 'Guía independiente de precios de Malasia. No se incluyen papas ni bebidas sin tamaño especificado.',
    prices: {
      mac: 15.85,
      cheese: 11.85,
      chicken: 9.86,
      n6: 10.94,
      oreo: 7.97,
      happyCheese: 13.5,
      happy4: 12.95,
    },
  },
  MX: {
    name: 'Mexico',
    nameEs: 'México',
    flag: '🇲🇽',
    currency: 'MXN',
    perDollar: 20.096388,
    source: appdata.MX.source,
    url: appdata.MX.sourceUrl,
    apiUrl: appdata.MX.apiUrl,
    official: true,
    checked: appdata.MX.checked,
    date: appdata.MX.date,
    restaurant: appdata.MX.restaurant,
    note: 'Polanco, Mexico City. Public app pickup prices. McTríos are combos.',
    noteEs: 'Polanco, Ciudad de México. Precios públicos de la app para retirar. McTríos son combos.',
    prices: appdata.MX.prices,
  },
  PH: {
    name: 'Philippines',
    nameEs: 'Filipinas',
    flag: '🇵🇭',
    currency: 'PHP',
    perDollar: 64.153012,
    source: 'McDonald’s Philippines',
    official: true,
    url: 'https://www.mcdelivery.com.ph/menu/',
    note: 'Pickup at Blue Bay Walk, Pasay. Select this store, then Solo, Medium or Large on the product page.',
    noteEs: 'Retiro en Blue Bay Walk, Pasay. Elegí esta tienda y luego Solo, Mediano o Grande en la página del producto.',
    prices: {
      mac: 204,
      cheese: 103,
      quarter: 204,
      double: 267,
      triple: 203,
      chicken: 118,
      oreo: 78,
      macMeal: 360,
      macLarge: 407,
      quarterMeal: 360,
      quarterLarge: 407,
      doubleMeal: 418,
      doubleLarge: 465,
      tripleMeal: 362,
      tripleLarge: 409,
      chickenMeal: 288,
      happy4: 198,
      happy6: 236,
    },
    paths: {
      mac: 'product-details/831/',
      macMeal: 'product-details/831/',
      macLarge: 'product-details/831/',
      quarter: 'product-details/838/',
      quarterMeal: 'product-details/838/',
      quarterLarge: 'product-details/838/',
      double: 'product-details/840/',
      doubleMeal: 'product-details/840/',
      doubleLarge: 'product-details/840/',
      triple: 'product-details/841/',
      tripleMeal: 'product-details/841/',
      tripleLarge: 'product-details/841/',
      cheese: 'product-details/834/',
      chicken: 'product-details/837/',
      chickenMeal: 'product-details/837/',
    },
  },
  GB: {
    name: 'United Kingdom',
    nameEs: 'Reino Unido',
    flag: '🇬🇧',
    currency: 'GBP',
    perDollar: 0.782327,
    source: appdata.GB.source,
    url: appdata.GB.sourceUrl,
    apiUrl: appdata.GB.apiUrl,
    official: true,
    checked: appdata.GB.checked,
    date: appdata.GB.date,
    restaurant: appdata.GB.restaurant,
    note: 'Leicester Square, 48 Leicester Square, London. Public app pickup prices, VAT included.',
    noteEs: 'Leicester Square, 48 Leicester Square, Londres. Precios públicos de la app para retirar, con IVA incluido.',
    prices: appdata.GB.prices,
  },
};

// Item ID, name, local menu label, app price and thumbnail. Prices come from the Obelisco app menu.
const groupRows = {
  Burgers: [
    ['mac', 'Big Mac', 'Big Mac', 'big-mac2'],
    ['cheese', 'Cheeseburger', 'Hamburguesa con queso', 'cheeseburger2'],
    ['quarter', 'Quarter Pounder with Cheese', 'Cuarto de Libra con queso', 'quarter-pounder2'],
    ['double', 'Double Quarter Pounder with Cheese', 'Doble Cuarto de Libra con queso', 'double-quarter-pounder2'],
    ['triple', 'Triple Cheeseburger', 'Triple hamburguesa con queso', 'triple-cheeseburger2'],
    ['nifica', 'McNífica', 'McNífica', 'quarter-pounder2'],
  ],
  Chicken: [
    ['chicken', 'McChicken', 'McPollo', 'crispy'],
    ['crispy', 'Deluxe McCrispy', 'McCrispy Chicken Deluxe', 'crispy'],
    ['n6', 'McNuggets · 6 pc', 'McNuggets x6', 'chicken-mcnuggets2'],
    ['n10', 'McNuggets · 10 pc', 'McNuggets x10', 'chicken-mcnuggets2'],
    ['n20', 'McNuggets · 20 pc', 'McNuggets x20', 'chicken-mcnuggets2'],
  ],
  Sides: [
    ['small', 'Small Fries', 'Papas fritas pequeñas', 'fries2'],
    ['medium', 'Medium Fries', 'Papas fritas medianas', 'fries2'],
    ['large', 'Large Fries', 'Papas fritas grandes', 'fries2'],
  ],
  Drinks: [
    ['coke', 'Medium Coke', 'Coca-Cola mediana', 'coca-cola'],
    ['cokeL', 'Large Coke', 'Coca-Cola grande', 'coca-cola'],
    ['zero', 'Medium Coke Zero', 'Coca-Cola Zero mediana', 'coca-cola-zero'],
    ['zeroL', 'Large Coke Zero', 'Coca-Cola Zero grande', 'coca-cola-zero'],
    ['sprite', 'Medium Sprite Zero', 'Sprite Zero mediana', 'sprite-zero'],
    ['fanta', 'Medium Fanta Zero', 'Fanta Zero mediana', 'fanta'],
  ],
  Desserts: [
    ['oreo', 'Oreo McFlurry', 'McFlurry Oreo', 'oreo-mcflurry'],
    ['mm', 'M&M’s McFlurry', 'McFlurry M&M’s', 'oreo-mcflurry'],
  ],
  Combos: [
    ['macMeal', 'Big Mac Meal', 'Big Mac mediano', 'big-mac2'],
    ['macLarge', 'Large Big Mac Meal', 'Big Mac grande', 'big-mac2'],
    ['quarterMeal', 'Quarter Pounder Meal', 'Cuarto de Libra mediano', 'quarter-pounder2'],
    ['quarterLarge', 'Large Quarter Pounder Meal', 'Cuarto de Libra grande', 'quarter-pounder2'],
    ['doubleMeal', 'Double Quarter Pounder Meal', 'Doble Cuarto de Libra mediano', 'double-quarter-pounder2'],
    ['doubleLarge', 'Large Double Quarter Pounder Meal', 'Doble Cuarto de Libra grande', 'double-quarter-pounder2'],
    ['tripleMeal', 'Triple Cheeseburger Meal', 'Triple con queso mediano', 'triple-cheeseburger2'],
    ['tripleLarge', 'Large Triple Cheeseburger Meal', 'Triple con queso grande', 'triple-cheeseburger2'],
    ['nificaMeal', 'McNífica Meal', 'McNífica mediano', 'quarter-pounder2'],
    ['chickenMeal', 'McChicken Meal', 'McPollo mediano', 'crispy'],
    ['crispyMeal', 'Deluxe McCrispy Meal', 'McCrispy Chicken Deluxe mediano', 'crispy'],
    ['n10Meal', 'McNuggets Meal · 10 pc', 'McNuggets x10 mediano', 'chicken-mcnuggets2'],
    ['n10Large', 'Large McNuggets Meal · 10 pc', 'McNuggets x10 grande', 'chicken-mcnuggets2'],
    ['n20Meal', 'McNuggets Meal · 20 pc', 'McNuggets x20 mediano', 'chicken-mcnuggets2'],
    ['happy', 'Hamburger Happy Meal', 'Cajita Feliz hamburguesa', 'hamburger-happy-meal'],
    ['happyCheese', 'Cheeseburger Happy Meal', 'Cajita Feliz hamburguesa con queso', 'cheeseburger-happy-meal'],
    ['happy4', 'Happy Meal · 4 McNuggets', 'Cajita Feliz McNuggets x4', 'chicken-mcnuggets-happy-meal'],
    ['happy6', 'Happy Meal · 6 McNuggets', 'Cajita Feliz McNuggets x6', 'chicken-mcnuggets-happy-meal'],
  ],
};
export const groups = Object.fromEntries(
  Object.entries(groupRows).map(([category, rows]) => [
    category,
    rows.map(([id, name, local, image]) => {
      const price = appdata.AR.prices[id];
      if (!(price > 0)) throw new Error(`Missing Argentina app price: ${id}`);
      return [id, name, local, price, image];
    }),
  ]),
);
