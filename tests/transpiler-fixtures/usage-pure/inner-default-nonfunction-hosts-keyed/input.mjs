// Inner `= globalThis` default with a call-folded computed key (`[getKey()]`), `Set`, and nested
// `Array.of` replaces its receiver whole with a mirrored object literal.
const getKey = () => 'Map';
export const keyed = (() => {
  const { k: { Set: KS, [getKey()]: y, Array: { of: kof } } = globalThis } = {};
  const { k: { Array: { of: only } } = globalThis } = {};
  return [KS, y, kof, only];
})();
