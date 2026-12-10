// `Promise.all([]).then(f)` returns a Promise, so `.at(0)` does not emit `es.array.at` or `es.string.at`.
Promise.all([]).then(f).at(0);
