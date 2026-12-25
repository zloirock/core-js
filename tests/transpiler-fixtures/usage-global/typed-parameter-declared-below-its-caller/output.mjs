import "core-js/modules/es.array.at";
import "core-js/modules/es.array.concat";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.slice";
import "core-js/modules/es.array.species";
import "core-js/modules/es.string.includes";
// Functions declared below their callers keep the types written on their parameters: a plain
// one, a leaf of a pattern and one behind an alias with a default. `at` gets the array version,
// `includes` the string version, and the build finishes in every parser.
type Lines = string[];
use(tail(['a', 'b']).at(0));
use(unpack({
  text: 'cd'
}).includes('c'));
use(rest(['e', 'f']).findLast(it => it !== 'f'));
function tail(values: string[]) {
  return values.slice(1);
}
function unpack({
  text
}: {
  text: string;
}) {
  return text;
}
function rest(lines: Lines = []) {
  return lines.concat('g');
}