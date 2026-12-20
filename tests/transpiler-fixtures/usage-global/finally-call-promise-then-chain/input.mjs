// `Promise.resolve().then(f).finally(g)` returns a Promise, so `.at(0)` injects no `es.array.at` or `es.string.at`.
Promise.resolve().then(f).finally(g).at(0);
