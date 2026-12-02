import _Object$groupBy from "@core-js/pure/actual/object/group-by";
var _Object$groupByWritten;
// A constant computed key carries Object into the box. Only the taken branch installs the custom static.
export function read(flag) {
  const key = 'O';
  const box = {};
  box[key] = Object;
  if (flag) {
    var _staticReceiver = box[key];
    _staticReceiver.groupBy = () => 81, _staticReceiver === Object && (_Object$groupByWritten = true);
  }
  return (!_Object$groupByWritten ? {
    groupBy: _Object$groupBy
  } : Object).groupBy('a', String);
}