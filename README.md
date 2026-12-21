# Donald Index

Compare the McDonald’s at Obelisco, Av. Corrientes 992, Buenos Aires, with seven other markets. Serve `site/` with any static server, for example `python3 -m http.server 8000 --directory site`, then open `http://localhost:8000`. No build, API keys or runtime data requests are required. Run `node --test` with Node 22.12+ to check the snapshot and refresh logic.

## What the prices mean

Argentina, Brazil and Mexico use **public McDonald’s App pickup menus**, fetched without an account from the same unauthenticated endpoints used by the Android app (`com.mcdo.mcdonalds`). The reference is McDonald’s at Av. Corrientes 992, facing the Obelisco. Brazil is Av. Paulista 810, São Paulo and Mexico is Polanco, Mexico City. Each menu page shows the restaurant and exact retrieval date. No login, personalized coupons or embedded app credentials are used.

Lavalle 964’s live app menu omits several comparison items, including the Big Mac, so the reference is the nearby Obelisco restaurant, which exposes the full set.

Japan and the Philippines use official public menus. The country picker separates third-party price guides for the US, UK and Malaysia. Click a row for both sources and the access date. Prices in each mode are retrieved snapshots, not a same-day survey. Taxes, portion sizes and recipe differences limit comparisons. US fountain prices stand in for Coke. Regular combos match medium Argentine combos; Happy Meals match by main item. Large Argentine meals and drinks include the respective ARS 3,000 and 300 size upgrades shown on the product pages.

**Include offers** is on by default. Each side uses the lower public pickup price for the same item and size. Only exact single-item offers and same-size combos affect comparison prices. Bundles, multi-item offers and offers requiring another purchase remain in **Coupons & deals** with their conditions. Public pickup offers are not personalized in-app coupons; those require signing in and are not included. Switch offers off to compare regular app prices. Offers may end or change during the cache window.

The default is [DolarAPI](https://dolarapi.com/v1/dolares) `oficial` venta. MEP uses `bolsa` and blue uses `blue`. For other currencies the source is [ExchangeRate-API](https://open.er-api.com/v6/latest/USD). All prices use snapshot FX, even for older menus. The difference is the foreign USD price divided by the Argentine USD price, minus one, expressed as a percentage before rounding.

## Refreshing the app menus

Run `node refresh.mjs` from the repository root. It needs Node 22.12+ and network access; it does not need a browser, app installation or account. Each market uses two GET requests: resolve the restaurant code, then read its pickup menu and public offers. Requests run sequentially with a three-second gap. A market is refreshed only when its snapshot is older than **48 hours**; visitors never trigger upstream requests.

Each market mapping in `refresh.mjs` pins product categories and identifiers. A missing or ambiguous product aborts that market so the previous `site/appdata.js` entry is preserved unchanged. Review changes and offer terms before committing a new snapshot. `node refresh.mjs --force` bypasses the 48-hour interval for a deliberate manual check. New app markets can be added by extending the market table.

Japan, the Philippines and the third-party guide markets still use manually reviewed figures in `site/data.js`; refresh their sources before changing the shared observation date. Update FX units per USD and each ARS selling quote’s timestamp separately.

Product thumbnails are illustrative crops from [McDonald’s Menu UK](https://mcdonalds-menu.co.uk/), shared across sizes and similar items. Product images and trademarks belong to their respective owners. DM Sans is bundled under the [OFL](site/OFL.txt). This project is independent of McDonald’s.
