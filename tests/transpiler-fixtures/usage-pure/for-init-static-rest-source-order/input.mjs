// A loop initializer binds its excluded constructor so lowering keeps the static in scope.
// The initializer runs before the extracted binding, including its temporal dead zone.
for (const { Array: { from }, ...rest } = (observe(() => from), globalThis); keepGoing();) {
  use(from([1]), rest);
}
