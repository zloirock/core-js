// Apply reads indexed elements even when a spread of the same list would be empty.
const args = [Object, 'groupBy', () => 17];
args[Symbol.iterator] = function * () {};
Reflect.apply(Reflect.set, null, args);
export const result = Object.groupBy('a', String);
