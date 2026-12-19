// Lagged alias redeclaration recovery across a plain block host (class static block is covered
// in the sibling `-class-assignment-object-pattern-map-r9-find-last-index` fixture).
{
  let K;
  ({ Map: K } = globalThis);
  K = [5];
  K.at(0);
  globalThis.r8 = K.findLast(Boolean);
}
