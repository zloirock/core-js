import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.from-entries";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.has-own";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.math.trunc";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A selecting receiver under a wrapper injects the static the constructor arm may hand over (`of` avoids
// ArrayPattern's `from` mask). One distinct module per row, attributable to its own host shape.
const [{
  of
}] = [c ? Array : userObj];
const [{
  fromEntries
} = {}] = [c && Object];
const {
  w: {
    groupBy
  }
} = {
  w: c ? Object : userObj
};
function viaParamDefault([{
  hasOwn
}] = [c ? Object : userObj]) {
  return hasOwn;
}
const [[{
  trunc
}]] = [[c ? Math : userObj]];
export { of, fromEntries, groupBy, viaParamDefault, trunc };