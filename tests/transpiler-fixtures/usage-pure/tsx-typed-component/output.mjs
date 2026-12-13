import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Typed TSX component props narrow `items: string[]` so `items.at(0)` picks `_atMaybeArray`.
interface Props {
  items: string[];
}
function List({
  items
}: Props) {
  return <div>{_atMaybeArray(items).call(items, 0)}</div>;
}