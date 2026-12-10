// Chained `Promise.reject(err).catch(cb)` preserves the Promise type so `.at(0)` stays raw.
Promise.reject(err).catch(cb).at(0);
