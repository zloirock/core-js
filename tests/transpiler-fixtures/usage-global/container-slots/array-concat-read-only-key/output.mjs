import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A folded read-only `slice` key does not reposition `[Object, Map]`: slot 0 stays `Object`
// (`es.object.group-by` only, without `es.map.group-by`).
const foldedReadOnlyKeyStillResolves = function () {
  const foldedBox = [Object, Map];
  // eslint-disable-next-line no-useless-concat -- the folded spelling is the shape under test
  foldedBox['sli' + 'ce'](0);
  const {
    0: {
      groupBy
    }
  } = foldedBox;
  return groupBy;
}();
export { foldedReadOnlyKeyStillResolves };