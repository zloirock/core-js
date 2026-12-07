// A block-scoped constructor alias serves only its block: the same-named read after the block
// is a runtime ReferenceError and must not be narrowed by the block binding.
{
  let { Set: BlockScoped } = globalThis;
  export_.inBlock = BlockScoped.union;
}
export const i = BlockScoped.union;
