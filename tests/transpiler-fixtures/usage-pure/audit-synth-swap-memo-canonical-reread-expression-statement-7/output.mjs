import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map/constructor";
import _Map$groupBy from "@core-js/pure/actual/map/group-by";
// An effectful inline chain-root call survives ahead of the synth literal (`seCallRoot`), while
// a provably-pure inline root call (`pureCallRoot`) drops cleanly.
let n = 0;
function seCallRoot({
  groupBy: g3,
  gone
} = ((() => (n++, _globalThis))(), {
  groupBy: _Map$groupBy,
  get gone() {
    return _Map.gone;
  }
})) {
  return [g3, gone];
}
function pureCallRoot({
  groupBy: g4,
  gone
} = {
  groupBy: _Map$groupBy,
  get gone() {
    return _Map.gone;
  }
}) {
  return [g4, gone];
}
seCallRoot();
pureCallRoot();