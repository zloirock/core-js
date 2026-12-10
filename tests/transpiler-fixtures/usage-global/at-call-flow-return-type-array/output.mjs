import "core-js/modules/es.array.at";
// Flow function return-type annotation narrows `getArr().at(-1)` when the body returns an opaque value.
declare var raw: any;
function getArr(): Array<number> {
  return raw;
}
getArr().at(-1);