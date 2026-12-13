import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.get-own-property-symbols";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Later spread `...other` shadows `count: 42` and widens `obj.count`, so `obj.count.at(0)` injects both `es.array.at` and `es.string.at`.
const other = {
  count: 'hello'
};
const obj = {
  count: 42,
  ...other
};
obj.count.at(0);