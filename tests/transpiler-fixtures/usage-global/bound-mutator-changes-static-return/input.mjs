// A bound setter makes Object.keys return a string, so includes must cover strings.
const set = Reflect.set.bind(null, Object);
set('keys', () => 'cab');
export const result = Object.keys({}).includes('ab');
