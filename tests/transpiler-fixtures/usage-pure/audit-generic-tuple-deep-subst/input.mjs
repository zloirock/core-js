// Generator yielding a tuple `[T, T[]]` instantiated with `G<string>`: deep type-param
// substitution resolves both `first` (`string` -> `_atMaybeString`) and `list` (`string[]` ->
// `_includesMaybeArray`, with element `list[0]` -> `_atMaybeString`).
type G<T> = Generator<[T, T[]]>;
function* gen(): G<string> { yield ['a', ['b', 'c']]; }
for (const [first, list] of gen()) {
  globalThis.__first = first.at(0);
  globalThis.__has = list.includes('b');
  globalThis.__elem = list[0].at(0);
  break;
}
