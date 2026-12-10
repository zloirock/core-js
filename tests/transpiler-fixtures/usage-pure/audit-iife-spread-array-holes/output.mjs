// IIFE call with an array spread containing a leading hole (`...[, Array]`): parameter 0
// receives `undefined` (not `Array`), so static-method extraction bails and no polyfills emit.
(({
  from
}) => from([1, 2, 3]))(...[, Array]);