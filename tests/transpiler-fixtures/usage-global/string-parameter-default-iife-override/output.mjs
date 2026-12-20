import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// An overriding IIFE argument narrows to its own family while a closed no-arg call keeps the string default.
export const overridden = (({
  at
} = 'abc') => at)([1, 2]);
export const closed = (({
  includes
} = 'abc') => includes)();