import "core-js/modules/es.array.at";
// Alias chain from a typed call result (`result -> a -> b -> c`) narrows `c.at(-1)` to `es.array.at`.
function getArr(): number[] {
  return [];
}
const result = getArr();
const a = result;
const b = a;
const c = b;
c.at(-1);