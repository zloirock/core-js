import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// The empty key leads to Array. Preserve the nested from obligation.
const box = {
  '': Array
};
export const {
  '': {
    from
  }
} = box;