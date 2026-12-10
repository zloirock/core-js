// Tuple destructuring reassignment narrows per slot (0 -> string, 1 -> number[]).
// Distinct multi-family `.at` and `.includes` keep both slots observable without union fallback.
declare const data: [string, number[]];
let head, tail;
[head, tail] = data;
head.at(0);
tail.includes(1);
