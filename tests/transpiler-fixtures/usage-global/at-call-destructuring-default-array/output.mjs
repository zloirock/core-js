import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Object destructuring defaults (`= []`) narrow multi-family `.at` and `.includes` to Array only.
const {
  items = []
} = config;
items.at(0);
const {
  foo: bar = []
} = obj;
bar.includes(1);