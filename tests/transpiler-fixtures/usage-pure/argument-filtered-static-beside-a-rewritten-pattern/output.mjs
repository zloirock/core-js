import _JSON$parse from "@core-js/pure/actual/json/parse";
import _Object$keys from "@core-js/pure/actual/object/keys";
// A static whose polyfill depends on the type of its argument is called in a declaration it
// shares with a rewritten static pattern, so the declaration is split around the call. The
// build does not fail; an argument of unknown type takes the `Object.keys` helper, and an
// argument a guard above proves to be an array leaves `Object.freeze` native.
export function plain(value) {
  const parse = _JSON$parse;
  const keys = _Object$keys(value);
  return [parse, keys];
}
export function guarded(list) {
  if (!Array.isArray(list)) return [];
  const parse = _JSON$parse;
  const frozen = Object.freeze(list);
  return [parse, frozen];
}