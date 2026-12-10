import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
var _ref, _ref2, _ref3;
// Abstract property, accessor and method (`TSAbstractPropertyDefinition`, `TSAbstractAccessorProperty`,
// `TSAbstractMethodDefinition` in oxc) must map to their class-member counterparts so member-type
// resolution narrows `c.items.at(0)`, `c.tags.includes(1)`, and `c.make().at(0)` to Array helpers.
abstract class Container {
  abstract items: string[];
  abstract accessor tags: number[];
  abstract make(): string[];
}
declare const c: Container;
export const r1 = _atMaybeArray(_ref = c.items).call(_ref, 0);
export const r2 = _includesMaybeArray(_ref2 = c.tags).call(_ref2, 1);
export const r3 = _atMaybeArray(_ref3 = c.make()).call(_ref3, 0);