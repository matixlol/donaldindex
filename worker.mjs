import { refresh, toModule } from './refresh-franui.mjs';
import { shops as saved } from './site/franui.js';

const KEY = 'franui';

export default {
  // Requests for /franui.js and for paths that match no asset arrive here.
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/franui.js') return env.ASSETS.fetch(request);
    const prices = await env.PRICES.get(KEY, 'json').catch((error) => console.error(error));
    if (!prices) return env.ASSETS.fetch(request);
    return new Response(toModule(prices), {
      headers: { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' },
    });
  },

  async scheduled(event, env) {
    const previous = await env.PRICES.get(KEY, 'json');
    const { prices } = await refresh(previous?.shops ?? saved);
    await env.PRICES.put(KEY, JSON.stringify(prices));
  },
};
