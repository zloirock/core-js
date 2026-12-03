import _Array$from from "@core-js/pure/actual/array/from";
import _Iterator from "@core-js/pure/actual/iterator";
var _Array$fromWritten;
// A write through a selected container slot may reach Array or Iterator.
// The untouched Array still needs from when the other branch receives the write.
const box: {
  ctor: any;
} = {
  ctor: Array
};
if (flag) box.ctor = _Iterator;
{
  var _staticReceiver = box.ctor as any;
  _staticReceiver.from = replacement, _staticReceiver === Array && (_Array$fromWritten = true);
}
export const result = (!_Array$fromWritten ? {
  from: _Array$from.bind(Array)
} : Array).from([1]);