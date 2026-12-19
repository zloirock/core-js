import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reassigning a container slot through a wrapper object (`wrapAround.ref.k = Map`) replaces
// the initial `Object` entry so `groupBy` injects `es.map.group-by`.
const escapedByWrapperLiteral = function () {
  const wrappedBox = {
    k: Object
  };
  const wrapAround = {
    ref: wrappedBox
  };
  wrapAround.ref.k = Map;
  const {
    k: {
      groupBy
    }
  } = wrappedBox;
  return groupBy;
}();
export { escapedByWrapperLiteral };