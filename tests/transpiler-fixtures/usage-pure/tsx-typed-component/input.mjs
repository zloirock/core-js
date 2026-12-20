// Typed TSX component props narrow `items: string[]` so `items.at(0)` picks `_atMaybeArray`.
interface Props {
  items: string[];
}
function List({ items }: Props) {
  return <div>{items.at(0)}</div>;
}
