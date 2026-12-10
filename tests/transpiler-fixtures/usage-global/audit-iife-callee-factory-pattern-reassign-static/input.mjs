// Factory `f` reassigned through a pattern LHS (`[f] = [() => Array]`) surfaces `Array.of`,
// observable independently of the array-pattern syntax's `es.array.from`.
let f = () => Object;
[f] = [() => Array];
f().of(1);
