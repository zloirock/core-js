// A saved Reflect.apply replaces the Array predicate. A passing value may now need String.prototype.includes.
const install = Reflect.apply.bind(null, Reflect.set, null);
install([Array, 'isArray', value => typeof value === 'string']);
function read(value) {
  return Array.isArray(value) && value.includes('ab');
}
export const result = read('cab');
