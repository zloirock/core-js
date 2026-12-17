// Run the key effect while keeping the opted-out read native.
// The second pass must respect the directive on the generated read.
function read({
  from: first,
  // core-js-disable-next-line
  [(log.push(2), 'from')]: second,
  of,
} = Array) {
  return [first, second, of];
}
use(read);
