// A hoisted `var` constructor alias inside a block reaches a top-level static read after the block.
{
  var { Reflect: HoistedTwin } = globalThis;
}
export const j = HoistedTwin.ownKeys;
