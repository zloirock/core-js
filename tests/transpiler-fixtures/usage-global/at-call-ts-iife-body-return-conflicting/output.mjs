import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// An IIFE called with an unknown boolean returns `number[] | string`, injecting both `es.array.at` and `es.string.at`.
declare const flag: boolean;
(x => {
  if (x) return [1, 2, 3];
  return 'hello';
})(flag).at(-1);