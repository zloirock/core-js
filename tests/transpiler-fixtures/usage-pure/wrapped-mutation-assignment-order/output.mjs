import _Array$from from "@core-js/pure/actual/array/from";
var _Array$fromWritten;
// The first call and the right-hand side read the original method.
// Only the call after the assignment sees the replacement.
export const before = (!_Array$fromWritten ? {
  from: _Array$from.bind(Array)
} : Array).from([1]);
(Array.from as any) = decorate((!_Array$fromWritten ? {
  from: _Array$from
} : Array).from), _Array$fromWritten = true;
export const after = Array.from([2]);