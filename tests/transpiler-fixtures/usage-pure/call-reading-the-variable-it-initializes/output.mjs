import _findLastMaybeArray from "@core-js/pure/actual/array/instance/find-last";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
import _toSortedMaybeArray from "@core-js/pure/actual/array/instance/to-sorted";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
import _padStartMaybeString from "@core-js/pure/actual/string/instance/pad-start";
import _trimEndMaybeString from "@core-js/pure/actual/string/instance/trim-end";
import _trimStartMaybeString from "@core-js/pure/actual/string/instance/trim-start";
// The argument of a call can be the variable the call itself initializes: directly, through another
// one, behind `await` or in both arms of a condition. The variable holds `undefined` there, so nothing
// is known about the result, and the reads off it get the versions for any receiver.
function read({
  value
}) {
  return value;
}
function wrap(value) {
  return {
    value
  };
}
async function load({
  value
}) {
  return value;
}
export async function init(ready) {
  if (ready) return 'ok';
  var state = read(state);
  var {
    view
  } = {
    view: read(view)
  };
  var first = read(second);
  var second = read(first);
  var data = await load(data);
  var {
    value: picked
  } = ready ? read(picked) : read(picked);
  var {
    value: kept
  } = ready ? wrap(kept) : wrap(kept);
  var {
    value: held
  } = ready ? new wrap(held) : new wrap(held);
  var {
    value: {
      next: left
    }
  } = right;
  var {
    value: right
  } = ready ? wrap(left) : {
    value: left
  };
  use(_at(state).call(state, 0), _includes(view).call(view, 'v'), _flatMaybeArray(second).call(second), _padStartMaybeString(data).call(data, 2));
  use((_findLastMaybeArray(picked) || 0).call(picked, Boolean), _trimEndMaybeString(kept).call(kept), _toSortedMaybeArray(held).call(held), _trimStartMaybeString(left).call(left));
}