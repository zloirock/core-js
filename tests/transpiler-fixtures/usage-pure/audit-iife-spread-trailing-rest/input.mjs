// IIFE call with an array literal spread containing a trailing rest (`...[Array, ...tail]`):
// positional matching still recognizes element 0 as `Array` and mirrors `{ from: _Array$from }`
// directly in the spread array literal without modifying the arrow body.
const tail = [1, 2];
(({ from }) => from([1]))(...[Array, ...tail]);
