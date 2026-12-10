import "core-js/modules/es.string.at";
// Flow function return-type annotation narrows `getStr().at(-1)` when the body returns an opaque value.
declare var raw: any;
function getStr(): string {
  return raw;
}
getStr().at(-1);