import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _globalThis from "@core-js/pure/actual/global-this";
import _Map from "@core-js/pure/actual/map/constructor";
// Lagged alias redeclaration recovery across a plain block host (class static block is covered
// in the sibling `-class-assignment-object-pattern-map-r9-find-last-index` fixture).
{
  let K;
  K = _Map;
  K = [5];
  _atMaybeArray(K).call(K, 0);
  _globalThis.r8 = (_findLastMaybeArray(K) || 0).call(K, Boolean);
}