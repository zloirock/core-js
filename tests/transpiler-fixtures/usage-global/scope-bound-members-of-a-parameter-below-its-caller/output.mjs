import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Functions declared below their callers take a parameter whose members need the scope around to be
// read: an overload behind a computed key, an intersection with an alias of a union. `at` gets the
// string version, and `includes` stays general over a string or an array.
const key = 'get';
type Either = {
  get(index: number): string;
} | {
  get(index: boolean): string;
};
type Lists = {
  get(index: unknown): string[];
};
use(keyed(holder).at(0));
use(mixed(source).includes('a'));
function keyed(box: {
  [key](index: number): string;
  get(index: unknown): string[];
}) {
  return box.get(1);
}
function mixed(box: Either & Lists) {
  return box.get(1);
}