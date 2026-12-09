import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// In usage-global, a write through a reassigned outer wrapper is treated conservatively as non-definite,
// so the initial `Array.from` module stays imported while runtime dispatch remains native; the pure twin omits it.
const original = {
  x: Array
};
let alias = {
  x: Object
};
{
  const local = original;
  alias = {
    box: local
  };
  alias.box.x = {
    from: () => 'custom'
  };
}
original.x.from([1]);