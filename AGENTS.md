# Donald Index

## Deploys

The live site is https://donald.mati.lol, an assets-only Cloudflare Worker named `donald-index` that serves `site/`. `wrangler.jsonc` configures it. Keep its `name` unchanged: Cloudflare builds fail when it differs from the Worker's name.

Cloudflare Workers Builds deploys every push to `main`: it runs `node --test`, then `npx wrangler deploy`. A push to `main` is therefore a release. The build settings live in the Cloudflare dashboard, under the Worker's Settings > Builds, not in this repository. After a push, compare the live `app.js`, `style.css` and `franui.js` with `site/` to confirm the deploy.
