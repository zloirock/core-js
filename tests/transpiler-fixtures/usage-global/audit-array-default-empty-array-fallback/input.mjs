// Array destructuring of an empty literal always takes the string default `'fallback'`,
// so `a.at(0)` narrows to `es.string.at` without loading `es.array.at`.
const [a = 'fallback'] = [];
a.at(0);
