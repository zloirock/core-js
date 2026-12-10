// Array destructuring of an empty literal always takes the string default `'fallback'`,
// so `a.at(0)` narrows to the string-specific `at` ponyfill.
const [a = 'fallback'] = [];
a.at(0);
