import "core-js/modules/es.array.at";
import "core-js/modules/es.json.parse";
// A `const` starts with a static pattern and goes on to declare functions. `read` has a single caller,
// which passes `false`: only the array branch of the conditional counts, and the array `at` loads alone.
const {
    parse
  } = JSON,
  keep = (key, value) => value,
  read = (text, reviver) => {
    (reviver || keep).call({}, '', parse(text));
    return (reviver ? 'ab' : [1]).at(0);
  };
read('[]', false);