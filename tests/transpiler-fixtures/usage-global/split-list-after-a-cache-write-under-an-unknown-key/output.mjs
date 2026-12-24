import "core-js/modules/es.array.find";
import "core-js/modules/es.string.at";
// The unknown key belongs to a local cache and cannot replace a built-in method, so the list
// holds strings and `at` gets the string version.
const cache = {};
cache[key] = () => [[7]];
const names = 'ab,cd'.split(',');
function name(skip) {
  const found = names.find(it => it !== skip);
  return found.at(0);
}
use(name('x'));