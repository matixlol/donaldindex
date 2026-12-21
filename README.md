# Donald Index

Compare the McDonald’s at Lavalle 964, Buenos Aires, with seven other markets. Serve `site/` with any static server, for example `python3 -m http.server 8000 --directory site`, then open `http://localhost:8000`. No build, API keys or runtime data requests are required. Run `node --test` with Node 22.12+ to check the snapshot.

## What the prices mean

I transcribed regular listed prices from [Rappi Turbo](https://www.rappi.com.ar/restaurantes/220733-mcdonalds-turbo) near the Obelisco. The comparison menus come from McDonald’s Japan, HackTheMenu, PriceListo (Brazil and Mexico) and independent UK, Malaysian and Philippine guides. Click any row for both sources and the access date. Source URLs can change their content after capture.

This is a **21 December 2026 retrieval snapshot**, not a same-day survey. PriceListo dates its menus to April 2025 and McDo Menu to May 2025. Each menu has a different scope. Delivery markups, taxes, portion sizes and recipe differences limit comparisons. The US fountain price is a proxy for Coke. Regular combos match medium Argentine combos; Happy Meals match by main item, not by every side. Unmatched items stay out of the table.

The default is [DolarAPI](https://dolarapi.com/v1/dolares) `oficial` venta. MEP uses `bolsa` and blue uses `blue`. For other currencies the source is [ExchangeRate-API](https://open.er-api.com/v6/latest/USD). All prices use snapshot FX, even for older menus. The difference is the foreign USD price divided by the Argentine USD price, minus one, expressed as a percentage before rounding.

## Updating the snapshot

In `site/data.js`, each group entry defines a distinct Argentine item and ARS quote. Foreign prices use the same item ID, in local currency, and inherit the menu URL unless an item path overrides it. Refresh the whole set before changing the shared observation date. Keep publication dates in the notes when available. Update FX units per USD and each ARS selling quote’s timestamp separately.

Product thumbnails are illustrative crops from [McDonald’s Menu UK](https://mcdonalds-menu.co.uk/), shared across sizes and similar items. Product images and trademarks belong to their respective owners. DM Sans is bundled under the [OFL](site/OFL.txt). This project is independent of McDonald’s.
