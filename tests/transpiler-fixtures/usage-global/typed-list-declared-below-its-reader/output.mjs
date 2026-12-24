import "core-js/modules/es.array.concat";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.species";
import "core-js/modules/es.string.at";
// A function can read typed lists declared below it. The written types describe them all the same:
// `at` gets the string version, `concat` and `includes` the array ones.
function read(text: string) {
  const name = data.names.find(it => it !== text)!;
  return [name.at(0), titles.concat(text).includes('a')];
}
const data: {
  names: string[];
} = JSON.parse('{ "names": ["ab", "cd"] }');
const {
  titles
}: {
  titles: string[];
} = JSON.parse('{ "titles": ["ef"] }');
use(read('ab'));