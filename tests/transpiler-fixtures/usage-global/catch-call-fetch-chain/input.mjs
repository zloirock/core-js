// `fetch('/api').catch(fn).then(g)` returns a Promise, so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
fetch('/api').catch(fn).then(g).at(0);
