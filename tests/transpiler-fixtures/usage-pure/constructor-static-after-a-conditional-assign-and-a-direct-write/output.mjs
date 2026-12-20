import _Array$from from "@core-js/pure/actual/array/from";
import _Object$assign from "@core-js/pure/actual/object/assign";
var _Array$fromWritten;
// Writing target.other always runs, but Object.assign only patches Array
// when the flag is true. Keep the polyfill on the untouched branch.
export function read(flag) {
  (function (target) {
    target.other = 1;
    {
      var _staticReceiver;
      _Object$assign(_staticReceiver = flag ? target : {}, {
        from: () => 99
      }), _staticReceiver === Array && (_Array$fromWritten = true);
    }
  })(Array);
  return (!_Array$fromWritten ? {
    from: _Array$from.bind(Array)
  } : Array).from([7]);
}