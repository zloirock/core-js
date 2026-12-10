import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.entries";
import "core-js/modules/web.dom-collections.entries";
// An out-of-bounds numeric key (`5`) on `[[12]]` resolves no array element, so `{ entries }`
// degrades to generic `entries` (`es.array.entries` + `web.dom-collections.entries`) instead of array-only.
const outOfBounds = function () {
  const {
    5: {
      entries
    }
  } = [[12]];
  return entries;
}();
export { outOfBounds };