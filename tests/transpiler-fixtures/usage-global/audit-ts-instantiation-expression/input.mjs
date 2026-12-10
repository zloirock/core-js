// TS instantiation expression `Map<string, number>` keeps global `Map` detection intact
// so constructing `new M()` injects the `Map` constructor family.
const M = Map<string, number>;
const map = new M();
map.entries();
