import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Object$create from "@core-js/pure/actual/object/create";
import _Reflect$apply from "@core-js/pure/actual/reflect/apply";
import _Reflect$construct from "@core-js/pure/actual/reflect/construct";
// The four static imports are callable even though their results have no fixed type.
export const create = _Object$create;
export function operations(loadFallbacks) {
  return {
    parse: _JSON$parse,
    apply: _Reflect$apply,
    construct: _Reflect$construct
  };
}