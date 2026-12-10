// `import('module').catch(fn).then(g)` returns a Promise, so chaining `.at(0)` injects no `es.array.at` or `es.string.at`.
import('module').catch(fn).then(g).at(0);
