// Inline `Promise.all(p).then(cb)` preserves the Promise type so trailing `.at(0)` stays raw.
Promise.all(p).then(cb).at(0);
