// Indirect `(0, require)('core-js/...')` still reads the lexical `require` binding (only
// dropping `this`), so entry detection peels the sequence tail when `require` is unshadowed.
(0, require)('core-js/actual/array/from');
