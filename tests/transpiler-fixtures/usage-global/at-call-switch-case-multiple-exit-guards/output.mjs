import "core-js/modules/es.object.to-string";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
// Two complementary exit guards in a switch case exclude both Array and String,
// leaving only `es.iterator.includes` for `x.includes(1)`.
function foo(x, mode) {
  switch (mode) {
    case 'a':
      if (Array.isArray(x)) return;
      if (typeof x === 'string') throw new Error();
      x.includes(1);
      break;
  }
}