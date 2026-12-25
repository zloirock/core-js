import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.string.repeat";
import "core-js/modules/es.string.pad-start";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find-last";
import "core-js/modules/es.array.flat";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.to-sorted";
import "core-js/modules/es.array.unscopables.flat";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
import "core-js/modules/es.string.trim-end";
import "core-js/modules/es.string.trim-start";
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
  use(state.at(0), view.includes('v'), second.flat(), data.padStart(2));
  use(picked.findLast(Boolean), kept.trimEnd(), held.toSorted(), left.trimStart());
}