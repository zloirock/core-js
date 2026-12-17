import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.of";
import "core-js/modules/es.string.iterator";
// Run the key effect while keeping the opted-out read native.
// The second pass must respect the directive on the generated read.
function read({
  from: first,
  // core-js-disable-next-line
  [(log.push(2), 'from')]: second,
  of
} = Array) {
  return [first, second, of];
}
use(read);