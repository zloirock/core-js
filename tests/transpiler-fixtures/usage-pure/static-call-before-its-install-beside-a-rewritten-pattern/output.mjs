import _Array$from from "@core-js/pure/actual/array/from";
import _JSON$parse from "@core-js/pure/actual/json/parse";
var _Array$fromWritten;
// A static is called and then installed in the same function, and the call sits in a
// declaration it shares with a rewritten static pattern, so the declaration is split around the
// call. The build does not fail: the call takes the `Array.from` helper while no install has
// run, and the install itself stays a write to the native constructor.
export function install(shim, list) {
  const parse = _JSON$parse;
  const made = (!_Array$fromWritten ? {
    from: _Array$from.bind(Array)
  } : Array).from(list);
  Array.from = shim, _Array$fromWritten = true;
  return [parse, made];
}