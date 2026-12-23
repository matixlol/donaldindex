import * as franui from './refresh-franui.mjs';
import * as mcdonalds from './refresh.mjs';
import { shops } from './site/franui.js';

// KV holds the refreshed prices. The files in site/ are the fallback.
const read = (env, key) => env.PRICES.get(key, 'json');

const modules = {
  '/franui.js': async (env) => {
    const prices = await read(env, 'franui');
    return prices && franui.toModule(prices);
  },
  '/appdata.js': async (env) => {
    const prices = await read(env, 'mcdonalds');
    return prices && mcdonalds.toModule(mcdonalds.latest(prices));
  },
};

async function refreshFranui(env) {
  const previous = await read(env, 'franui');
  const { prices } = await franui.refresh(previous?.shops ?? shops);
  await env.PRICES.put('franui', JSON.stringify(prices));
}

async function refreshMcDonalds(env) {
  const previous = mcdonalds.latest(await read(env, 'mcdonalds'));
  const { prices } = await mcdonalds.refresh(previous);
  await env.PRICES.put('mcdonalds', JSON.stringify(prices));
}

export default {
  // Requests for the files above and for paths that match no asset arrive here.
  async fetch(request, env) {
    const module = modules[new URL(request.url).pathname];
    const body = await module?.(env).catch((error) => console.error(error));
    if (!body) return env.ASSETS.fetch(request);
    return new Response(body, {
      headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  },

  async scheduled(event, env) {
    const results = await Promise.allSettled([refreshFranui(env), refreshMcDonalds(env)]);
    const failed = results.find(({ status }) => status === 'rejected');
    if (failed) throw failed.reason;
  },
};
