// Type-aware JSX: TSX file with TS annotations and a JSX component `<Foo>`. Polyfill detection
// leaves the JSX tag `<Foo>` untouched while rewriting runtime instance methods (`items.map`, `flat`).
type Item = { id: number };
function Foo({ items }: { items: Item[] }) {
  const flat = items.map(i => i.id).flat();
  return <ul>{flat.map(id => <li key={id}>{id}</li>)}</ul>;
}
export const view = <Foo items={[{ id: 1 }]} />;
