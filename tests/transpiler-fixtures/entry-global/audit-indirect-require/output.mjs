// Indirect `(0, require)('core-js/...')` still reads the lexical `require` binding (only
// dropping `this`), so entry detection peels the sequence tail when `require` is unshadowed.
require("core-js/modules/es.object.to-string");
require("core-js/modules/es.array.from");
require("core-js/modules/es.string.iterator");