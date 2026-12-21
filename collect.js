// Run on a rendered McDonald's Argentina or Brazil pickup category, not a product page.
(() => {
  const category = location.href.split(/[?#]/)[0].replace(/\/$/, '') + '/';
  if (
    !/^https:\/\/www\.mcdonalds\.com\.(ar|br)\/restaurantes\/[^/]+\/[^/]+\/pedidos\/(pedi-y-retira|peca-e-retire)\/[^/]+\/$/.test(
      category,
    )
  ) {
    throw new Error('Open a pickup category first.');
  }
  const products = [];
  for (const link of document.links) {
    if (!link.href.startsWith(category) || link.href === category) continue;
    const lines = link.innerText.split('\n').map((line) => line.trim());
    const prices = lines.filter((line) => /^(A partir )?R?\$\s*[\d.]+,\d{2}$/.test(line));
    if (!prices.length) throw new Error(`Check price format at ${link.href}`);
    products.push({
      name: link.querySelector('img')?.alt || lines[0],
      prices: prices.map((line) => Number(line.split('$')[1].replaceAll('.', '').replace(',', '.'))),
      url: link.href,
    });
  }
  if (!products.length)
    throw new Error('No products visible. Check the location and wait for the menu.');
  return {
    checked: new Date().toISOString(),
    currency: location.hostname.endsWith('.ar') ? 'ARS' : 'BRL',
    products,
  };
})();
