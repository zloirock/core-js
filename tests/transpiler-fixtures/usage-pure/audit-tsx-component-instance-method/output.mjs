import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _mapMaybeArray from "@core-js/pure/actual/array/instance/map";
// Type-aware JSX: TSX file with TS annotations and a JSX component `<Foo>`. Polyfill detection
// leaves the JSX tag `<Foo>` untouched while rewriting runtime instance methods (`items.map`, `flat`).
type Item = {
  id: number;
};
function Foo({
  items
}: {
  items: Item[];
}) {
  var _ref;
  const flat = _flatMaybeArray(_ref = _mapMaybeArray(items).call(items, i => i.id)).call(_ref);
  return <ul>{_mapMaybeArray(flat).call(flat, id => <li key={id}>{id}</li>)}</ul>;
}
export const view = <Foo items={[{
  id: 1
}]} />;