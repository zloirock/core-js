import "core-js/modules/es.object.keys";
import "core-js/modules/es.json.parse";
// A static whose polyfill depends on the type of its argument is called in a declaration it
// shares with a static pattern. An argument of unknown type adds the `Object.keys` module, and
// an argument a guard above proves to be an array adds nothing for `Object.freeze`.
export function plain(value) {
  const {
      parse
    } = JSON,
    keys = Object.keys(value);
  return [parse, keys];
}
export function guarded(list) {
  if (!Array.isArray(list)) return [];
  const {
      parse
    } = JSON,
    frozen = Object.freeze(list);
  return [parse, frozen];
}