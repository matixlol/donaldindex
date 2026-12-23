# Donald Index

Compare the McDonald’s at Obelisco, Av. Corrientes 992, Buenos Aires, with seven other markets. Run `npx wrangler dev` to serve `site/` as Cloudflare does, including the `/franui` path. No build step or runtime data requests are required. Run `node --test` with Node 22.12+ to check the snapshot and refresh logic.

The interface is in Argentine Spanish by default, whatever the browser’s language. The footer link switches to English, which is `?lang=en`.

## What the prices mean

Argentina, Brazil and Mexico use **public McDonald’s App pickup menus**, fetched without an account from the same unauthenticated endpoints used by the Android app (`com.mcdo.mcdonalds`). The reference is McDonald’s at Av. Corrientes 992, facing the Obelisco. Brazil is Av. Paulista 810, São Paulo and Mexico is Polanco, Mexico City. Lavalle 964’s live app menu omits several comparison items, including the Big Mac, so the reference is the nearby Obelisco restaurant.

The United States and United Kingdom use **McDonald’s App pickup menus** (`us-prod.api.mcd.com` and `eu-prod.api.mcd.com`). The US reference is 111 W Jackson, downtown Chicago (prices listed before tax; the app quotes net prices). It is a city-centre restaurant whose six-item order costs what the typical US McDonald’s charges, according to [Drive Thru Index](https://drivethruindex.com/prices/illinois/chicago); Times Square charges well above that. The current US snapshot is the app menu [as published by Drive Thru Index](https://drivethruindex.com/restaurants/us/il/chicago/mcdonalds-20104) on 24 November 2026. It leaves out the medium Quarter Pounder Meal, which that page lists at what looks like a promotional price. The next `refresh.mjs` run with US credentials replaces it with a direct app snapshot. The UK reference is Leicester Square, 48 Leicester Square, London (VAT included). Prices are read from the `GMA_PICKUP` channel and restaurant/product IDs pinned in `refresh.mjs`; no login or personalized coupons are used. The app client credentials are needed only by `refresh.mjs` at refresh time and are supplied through environment variables, never stored in this repository.

Japan uses **official menu pages** from [mcdonalds.co.jp](https://www.mcdonalds.co.jp/menu/), refreshed separately from the app endpoints. Japanese figures are tax-included starting prices (`〜`), and weekday lunch sets are kept as separate offers. The Philippines remains an official published menu snapshot. Malaysia remains an independent price guide because its Global app menu requires a signed-in app session and Firebase App Check.

These are retrieved snapshots, not a same-day survey. Taxes, portion sizes and recipe differences limit comparisons. Regular combos match medium Argentine combos; Happy Meals match by main item. Large Argentine meals and drinks include the respective ARS 3,000 and 300 size upgrades shown on the product pages.

**Include offers** is on by default and switches off from the toolbar. Each side uses the lower public price for the same item and size. Only exact single-item offers and same-size combos affect comparison prices; bundles, multi-item offers and offers requiring another purchase are not applied. Hover or focus an **Offer** badge (Japan: **Lunch**) to see the offer’s name, price, regular price, conditions and date. Public offers are not personalized in-app coupons; those require signing in and are not included. Offers may end or change during the cache window.

The Argentine exchange rate is the [DolarAPI](https://dolarapi.com/v1/dolares) `oficial` venta rate. Only the official rate is used. For other currencies the source is [ExchangeRate-API](https://open.er-api.com/v6/latest/USD). All prices use snapshot FX, even for older menus. The difference is the foreign USD price divided by the Argentine USD price, minus one, expressed as a percentage before rounding.

## Franuí Index

The page at `/franui` (`site/franui.html`) compares the cheapest 150 g tub of Franuí at big supermarket chains in Argentina with 30 other countries. `worker.mjs` refreshes it every six hours on Cloudflare: it reads each chain’s own website or store API, takes the cheapest tub in stock, fetches exchange rates and stores the result in the `PRICES` KV namespace. The live `/franui.js` comes from there. `site/franui.js` is the fallback when KV is empty, and what `wrangler dev` shows until you trigger a refresh. `node refresh-franui.mjs` runs the same code by hand and rewrites that file. Neither needs credentials or a browser.

Only big chains and national online supermarkets count. Small grocers, wholesalers, multi-buy deals, and card or membership prices do not. Any raspberry flavor counts, and so do single-tub offers; the strawberry Gold tub does not. Tubs that a store lists as sold out are skipped. Vomar and Jumbo in the Netherlands, S-kaupat, Areté and Casa Rica do not state stock on the page. Some chains, such as Globus, Vomar and Coop Firenze, cover only part of their country. Prices outside US$2–20 are treated as listing errors.

Carrefour in France and Spain, Delhaize in Belgium, Central Market in the United States and Lulu in the United Arab Emirates block scripts. Their prices are the `manual` entries in `refresh-franui.mjs`: check them in a browser, then update `price` and `date`. A change to a price or store here reaches the live site at the first refresh after the deploy. If a country’s cheapest store cannot be read, that country keeps its previous price and date for up to seven days before the next store takes over. A country where no store has a price keeps its previous one. Failures appear in the Worker’s logs; the script also exits non-zero after saving the rest. Sklavenitis and Bennet are left out because they refuse requests from Cloudflare. Add a chain by extending the `countries` table.

Dollar figures use DolarAPI’s official selling rate for the Argentine peso and ExchangeRate-API for the rest.

## Refreshing the menus

`worker.mjs` runs the same code every six hours on Cloudflare, stores the result in the `PRICES` KV namespace and serves the live `/appdata.js` from it. Argentina, Brazil, Mexico, Japan and the exchange rates refresh this way. The Worker has no US or UK app credentials, so those two change only when a new `site/appdata.js` is committed. For each market the site uses whichever is newer, the stored refresh or the committed snapshot.

To refresh by hand, run `node refresh.mjs` from the repository root. It needs Node 22.12+ and network access; it does not need a browser or app installation. Argentina, Brazil and Mexico each use two GET requests: resolve the restaurant code, then read its pickup menu and public offers. Japan reads four official category pages and three product-size pages. The US and UK each request a GMA bearer token with the app client credentials and then one pickup-menu GET. Requests run sequentially with a three-second gap. A market is refreshed only when its snapshot is older than **24 hours**; visitors never trigger upstream requests.

For US and UK refreshes, provide the app client credentials from each market’s `gma_markets_config.json` in the environment:

```sh copy Copy environment variables
export MCD_US_CLIENT_ID=...
export MCD_US_CLIENT_SECRET=...
export MCD_UK_CLIENT_ID=...
export MCD_UK_CLIENT_SECRET=...
node refresh.mjs
```

If those variables are missing, `refresh.mjs` keeps the previous US/UK snapshot unchanged and exits non-zero. Each market mapping in `refresh.mjs` pins product identifiers; a missing or ambiguous product aborts that market so the previous `site/appdata.js` entry is preserved. Review changes and offer terms before committing a new snapshot. `node refresh.mjs --force` bypasses the 24-hour interval for a deliberate manual check. New markets can be added by extending the market table.

The Philippines and Malaysia still use manually reviewed figures in `site/data.js`; refresh their sources before changing the shared observation date. Exchange rates live in `site/appdata.js` and refresh with the menus.

## Link previews

`site/og.jpg` is a 1200×630 screenshot of `og.html`, which reads the Argentine and UK cheeseburger prices from the snapshot. It does not update itself: after refreshing the menus or exchange rates, serve the repository root, open `/og.html` at 1200×630 and replace `site/og.jpg`.

`site/og-franui.jpg` is the same kind of screenshot of `og-franui.html`, for `/franui`. It shows no prices, so a scraper run does not make it out of date.

Product thumbnails are illustrative crops from [McDonald’s Menu UK](https://mcdonalds-menu.co.uk/), shared across sizes and similar items. The header and link preview photos are McDonald’s own Big Mac and cheeseburger product images and [Franuí](https://www.franui.store/en/flavors)’s own tub image. Product images and trademarks belong to their respective owners. DM Sans is bundled under the [OFL](site/OFL.txt). This project is independent of McDonald’s.
