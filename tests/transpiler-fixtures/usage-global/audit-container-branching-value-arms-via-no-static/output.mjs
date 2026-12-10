import "core-js/modules/es.number.constructor";
// Neither arm (`Number` or `Boolean`) defines `fromAsync`, so reading `noStatic.Base.fromAsync`
// adds no static module (only `es.number.constructor`).
const c = Math.random() > 0.5;
const noStatic = {
  Base: c ? Number : Boolean
};
export const viaNoStatic = noStatic.Base.fromAsync;