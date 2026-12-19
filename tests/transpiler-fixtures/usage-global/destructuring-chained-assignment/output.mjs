import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Both destructuring patterns in a chained assignment inject their distinct statics.
let a, b;
({
  from: a
} = {
  of: b
} = Array);