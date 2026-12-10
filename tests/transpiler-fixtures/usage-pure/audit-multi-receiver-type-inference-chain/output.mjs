import _Array$from from "@core-js/pure/actual/array/from";
import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Three Array narrowing mechanics in one function using polymorphic methods (`.at`, `.includes`)
// so dropping any one source (TS annotation, `Array.isArray` guard, `Array.from` return type)
// visibly degrades its helper from `array/instance/*` to generic `instance/*`.
function aggregate(typed: number[], maybe: unknown, raw: Iterable<number>) {
  var _ref;
  if (!Array.isArray(maybe)) return null;
  const fromTyped = _atMaybeArray(typed).call(typed, 0);
  const fromGuard = _includesMaybeArray(maybe).call(maybe, 1);
  const fromIter = _atMaybeArray(_ref = _Array$from(raw)).call(_ref, -1);
  return [fromTyped, fromGuard, fromIter];
}
export { aggregate };