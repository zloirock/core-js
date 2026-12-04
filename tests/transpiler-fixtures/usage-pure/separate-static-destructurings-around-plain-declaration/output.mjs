import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Array.from and Array.of are bound by separate declarations with an ordinary declaration between them.
// Preserve their order.
const from = _Array$from;
const plain = 1;
const of = _Array$of;
plain;