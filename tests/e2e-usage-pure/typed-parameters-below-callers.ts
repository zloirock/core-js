// The functions here stand below their callers, and nothing above the callers asks for a type: the
// parameters are still unvisited when the callers are read, which is the state this test needs.
interface Cells { cells: string[] }
interface Cut { slice(): string }

QUnit.test('typed parameters of functions declared below their callers keep their families', assert => {
  const key = 'get';
  type Either = { get(index: number): string } | { get(index: boolean): string };
  type Lists = { get(index: unknown): string[] };
  // a type parameter named like an outer type, an overload behind a computed key, an alias of a union in an intersection
  assert.same(read({ cells: 'ab' }).at(0), 'a');
  assert.same(keyed({ get: () => 'cd' } as any).at(-1), 'd');
  assert.same(mixed({ get: () => 'ef' } as any).includes('f'), true);
  // a method of the list redefined by the part written first, and the first member of a type made of two parts
  assert.same(cut(Object.assign(['x'], { slice: () => 'gh' })).at(-1), 'h');
  assert.same(named('ij' as any).at(0), 'i');
  // a plain annotation and a leaf of a pattern
  assert.same(tail(['a', 'b']).at(0), 'b');
  assert.same(unpack({ text: 'cd' }).at(-1), 'd');
  assert.same(unpack({ text: 'cd' }).includes('c'), true);
  function read<Cells extends { cells: string }>(source: Cells) { return source.cells; }
  function keyed(box: { [key](index: number): string; get(index: unknown): string[] }) { return box.get(1); }
  function mixed(box: Either & Lists) { return box.get(1); }
  function cut(value: Cut & string[]) { return value.slice(); }
  function named(value: ([string[]] & { 0: string })[0]) { return value; }
  function tail(values: string[]) { return values.slice(1); }
  function unpack({ text }: { text: string }) { return text; }
  // the outer type reads as written where no parameter hides it
  const table: Cells = { cells: ['a', 'b'] };
  assert.same(table.cells.at(-1), 'b');
});
