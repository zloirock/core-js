import "core-js/modules/es.array.at";
// Keep the getter on the default object and evaluate the key once.
function read({
  [key()]: {
    at
  }
} = {
  value: 7,
  get row() {
    return [this.value];
  }
}) {
  return at.call([7], 0);
}
function key() {
  observe();
  return 'row';
}
use(read());