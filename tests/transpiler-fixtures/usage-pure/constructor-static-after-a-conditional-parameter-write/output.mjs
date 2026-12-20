import _Array$from from "@core-js/pure/actual/array/from";
var _Array$fromWritten;
// Use the replacement only when the selected target was Array.
// The other branch still needs the Array.from polyfill.
export function read(flag) {
  (function (target) {
    {
      var _staticReceiver = flag ? target : {};
      _staticReceiver.from = () => 99, _staticReceiver === Array && (_Array$fromWritten = true);
    }
  })(Array);
  return (!_Array$fromWritten ? {
    from: _Array$from.bind(Array)
  } : Array).from([7]);
}