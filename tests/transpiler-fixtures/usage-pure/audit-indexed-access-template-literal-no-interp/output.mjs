import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// Indexed-access type with an interpolation-free template-literal key: `Shape[`items`]`
// resolves to `number[]` (`_atMaybeArray`) and `Shape[`name`]` resolves to `string`
// (`_includesMaybeString`) solely from the type annotation.
interface Shape {
  items: number[];
  name: string;
}
declare const items: Shape[`items`];
declare const name: Shape[`name`];
const first = _atMaybeArray(items).call(items, 0);
const has = _includesMaybeString(name).call(name, 'a');
export { first, has };