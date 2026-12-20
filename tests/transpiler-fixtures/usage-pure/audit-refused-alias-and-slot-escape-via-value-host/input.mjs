// A value-consuming assignment host (`const v = ({ groupBy: vg } = (n, M))`) over a refused
// constructor alias preserves its prefix read ahead of the identity guard (`_ref === _Map ? _Map$groupBy
// : _ref.groupBy`) and returns the RHS value `_ref` as the sequence tail.
let n = 0;
let vg;
export const viaValueHost = (() => {
  let M;
  if (n === 0) ({ Map: M } = globalThis);
  const v = ({ groupBy: vg } = (n, M));
  return [typeof vg, v === M];
})();
