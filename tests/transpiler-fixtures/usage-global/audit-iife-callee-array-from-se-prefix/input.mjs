// Sequence-expression callee `(side(), Array).from([1, 2])` peels the tail to inject `es.array.from`
// at the module top while keeping the sequence expression verbatim in source.
(side(), Array).from([1, 2]);
