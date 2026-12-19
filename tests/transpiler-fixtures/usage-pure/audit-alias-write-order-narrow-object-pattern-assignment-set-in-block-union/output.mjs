import _globalThis from "@core-js/pure/actual/global-this";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
// A block-scoped constructor alias serves only its block (`_Object$fromEntries` inside): the same-named
// read after the block is a runtime ReferenceError and stays raw instead of folding.
{
  let {
    Object: BlockScoped
  } = _globalThis;
  export_.inBlock = _Object$fromEntries;
}
export const i = BlockScoped.fromEntries;