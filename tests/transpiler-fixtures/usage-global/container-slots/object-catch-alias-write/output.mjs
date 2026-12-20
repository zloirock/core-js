import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// Reassigning a container slot via a `catch` alias (`caught.k = Map`) injects both
// `es.object.group-by` and `es.map.group-by`.
const escapedByThrow = function () {
  const thrownBox = {
    k: Object
  };
  try {
    throw thrownBox;
  } catch (caught) {
    caught.k = Map;
  }
  const {
    k: {
      groupBy: viaThrow
    }
  } = thrownBox;
  return viaThrow;
}();
export { escapedByThrow };