# Donald Index

Compare the McDonald’s at Lavalle 964, Buenos Aires, with seven other markets. Serve `site/` with any static server, for example `python3 -m http.server 8000 --directory site`, then open `http://localhost:8000`. No build, API keys or runtime data requests are required. Run `node --test` with Node 22.12+ to check the snapshot.

## What the prices mean

The reference is [McDonald’s Pedí y Retirá](https://www.mcdonalds.com.ar/restaurantes/ciudad-autonoma-de-buenos-aires/lavalle-lav/pedidos/pedi-y-retira/hamburguesas) near the Obelisco. Brazil and the Philippines use official pickup menus for Av. Paulista 810 and Blue Bay Walk respectively. Japan publishes starting prices. These are public web listings, not verified native-app prices. The country picker separates third-party price guides for the US, UK, Mexico and Malaysia. Click a row for both sources and the access date.

This is a **21 December 2026 retrieval snapshot**, not a same-day survey. PriceListo dates the Mexican menu to April 2025. Taxes, portion sizes and recipe differences limit comparisons. US fountain prices stand in for Coke. Regular combos match medium Argentine combos; Happy Meals match by main item. Large Argentine meals and drinks include the respective ARS 3,000 and 300 size upgrades shown on the product pages.

Coupons & deals shows selected public McDonald’s promotions and their conditions alongside the two menus. Bundle totals and conditional freebies never replace regular prices. Personalized offers require separate verification in the app. The snapshot does not check availability today.

The default is [DolarAPI](https://dolarapi.com/v1/dolares) `oficial` venta. MEP uses `bolsa` and blue uses `blue`. For other currencies the source is [ExchangeRate-API](https://open.er-api.com/v6/latest/USD). All prices use snapshot FX, even for older menus. The difference is the foreign USD price divided by the Argentine USD price, minus one, expressed as a percentage before rounding.

## Updating the snapshot

For Argentina and Brazil, choose pickup and a restaurant on the official website. Open one category (including Ofertas or Promoções), confirm the branch and wait for the cards. Evaluate `collect.js` in that browser tab, e.g. `agent-browser eval --stdin < collect.js` in the same browser session. It reads visible product cards without ordering or collecting account data. Review the product links for sizes, crossed-out prices and eligibility before importing; a single price in an offers category may already be discounted. In the Philippines select pickup, then a store, then the size on each product page. Check offer dates separately on the linked terms pages.

In `site/data.js`, each group entry defines a distinct Argentine item and ARS quote. Foreign prices use the same item ID, in local currency, and inherit the menu URL unless an item path overrides it. Refresh the whole set before changing the shared observation date. Keep publication dates in the notes when available. Update FX units per USD and each ARS selling quote’s timestamp separately.

Product thumbnails are illustrative crops from [McDonald’s Menu UK](https://mcdonalds-menu.co.uk/), shared across sizes and similar items. Product images and trademarks belong to their respective owners. DM Sans is bundled under the [OFL](site/OFL.txt). This project is independent of McDonald’s.
