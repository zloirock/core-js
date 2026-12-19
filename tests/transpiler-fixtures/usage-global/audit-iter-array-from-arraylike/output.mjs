import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.string.iterator";
// Array.from reads the length and indexed elements of this array-like object. Load the static method and its
// dependencies.
Array.from({
  length: 3,
  0: 'a',
  1: 'b',
  2: 'c'
});