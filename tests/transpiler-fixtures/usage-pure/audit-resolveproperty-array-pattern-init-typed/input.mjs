// Array-destructure `const [first, mid, last] = tup` from `[string, string[], string]`:
// polymorphic `.includes` / `.at` prove `first` & `last` narrow to String while `mid` narrows to Array.
declare const tup: [string, string[], string];
const [first, mid, last] = tup;
first.includes('a');
mid.at(0);
last.at(0);
