// Chained optional instance calls capture `fn()` once in `_ref2` and the intermediate
// `at(0)` result once in `_ref`, so neither receiver is evaluated twice.
fn()?.at(0)?.flat();
