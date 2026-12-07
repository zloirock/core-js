import _Set from "@core-js/pure/actual/set/constructor";
// A block-scoped constructor alias serves only its block: the same-named read after the block
// is a runtime ReferenceError and must not be narrowed by the block binding.
{
  let BlockScoped = _Set;
  export_.inBlock = BlockScoped.union;
}
export const i = BlockScoped.union;