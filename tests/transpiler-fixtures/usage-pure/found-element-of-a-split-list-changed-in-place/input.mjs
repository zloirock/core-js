// Sorting the list, adding a string and trimming an element leave only strings in it. A returned
// element is still a string, and `at` gets the string version.
const names = 'cd,ab'.split(',');
names.sort();
names.push('ef');
names[0] = names[0].trim();
function name(skip) {
  const found = names.find(it => it !== skip);
  return found.at(0);
}
use(name('x'));
