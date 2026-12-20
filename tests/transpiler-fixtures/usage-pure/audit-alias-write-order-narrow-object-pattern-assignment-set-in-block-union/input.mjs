// A block-scoped constructor alias serves only its block (`_Object$fromEntries` inside): the same-named
// read after the block is a runtime ReferenceError and stays raw instead of folding.
{
  let { Object: BlockScoped } = globalThis;
  export_.inBlock = BlockScoped.fromEntries;
}
export const i = BlockScoped.fromEntries;
