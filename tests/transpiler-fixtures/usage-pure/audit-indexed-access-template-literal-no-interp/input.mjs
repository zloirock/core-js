// Indexed-access type with an interpolation-free template-literal key: `Shape[`items`]`
// resolves to `number[]` (`_atMaybeArray`) and `Shape[`name`]` resolves to `string`
// (`_includesMaybeString`) solely from the type annotation.
interface Shape {
  items: number[];
  name: string;
}
declare const items: Shape[`items`];
declare const name: Shape[`name`];
const first = items.at(0);
const has = name.includes('a');
export { first, has };
