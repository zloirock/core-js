// `Promise.try(() => 1).then(f)` returns a Promise, so `.at(0)` does not emit `es.array.at` or `es.string.at`.
Promise.try(() => 1).then(f).at(0);
