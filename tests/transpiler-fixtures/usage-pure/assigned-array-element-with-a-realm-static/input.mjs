// The nested default and the static share a realm receiver.
// Reading the static must work when Promise is absent.
let at, all;
([{ data: { at } = [], Promise: { all } }] = [globalThis]);
use(at, all);
