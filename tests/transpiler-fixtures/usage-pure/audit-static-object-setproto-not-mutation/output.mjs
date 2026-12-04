import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
// Changing Array's prototype leaves its own from and of statics intact. Both calls still select their pure
// entries.
Object.setPrototypeOf(Array, Object);
_Array$from([1, 2, 3]);
_Array$of(4, 5);