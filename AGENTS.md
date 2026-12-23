# Donald Index

## Deploys

The live site is https://donald.mati.lol, a Cloudflare Worker named `donald-index` that serves `site/`. `worker.mjs` refreshes the Franuí and McDonald’s prices every six hours into the `PRICES` KV namespace and serves `/franui.js` and `/appdata.js` from it. `wrangler.jsonc` configures it. Keep its `name` unchanged: Cloudflare builds fail when it differs from the Worker's name.

Cloudflare Workers Builds deploys every push to `main`: it runs `node --test`, then `npx wrangler deploy`. A push to `main` is therefore a release. The build settings live in the Cloudflare dashboard, under the Worker's Settings > Builds, not in this repository. After a push, compare the live `app.js`, `style.css` and `franui-page.js` with `site/` to confirm the deploy. The live `franui.js` and `appdata.js` differ from the files in `site/` because they come from KV. To refresh without waiting for the cron, test locally with `npx wrangler dev --test-scheduled` and `curl localhost:8787/__scheduled`; that writes to local KV only.
