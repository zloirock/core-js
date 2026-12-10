import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Non-ambient class getter with an explicit `: T[]` return annotation over an opaque `#raw: any` field:
// narrowing `bag.items.at(0)` to `_atMaybeArray` relies strictly on the getter's return annotation.
class Bucket<T extends number> {
  #raw: any;
  get items(): T[] {
    return this.#raw;
  }
}
const bag = new Bucket<number>();
_atMaybeArray(_ref = bag.items).call(_ref, 0);