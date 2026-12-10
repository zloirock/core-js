// The runtime-object peel before a global lookup snips optional chains and assignment wrappers
// alike, so multi-family instance methods on the results narrow to `_atMaybeArray` / `_includesMaybeArray`.
new (globalThis?.Array)().at(0);
let a;
(a = Array).from([1]).includes(1);
