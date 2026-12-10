import _globalThis from "@core-js/pure/actual/global-this";
// A guard over a call moves the invocation into every branch (`h === Array ? _Array$of(1) : h.of(1)`),
// so a source already carrying that render stands the alternate claim down. A test against another
// global (`foreignGuardName`) or a presence-guarded consequent calling a non-pure helper (`notARender`,
// paired against `ownRenderPresence`) keeps its claim.
import _Array$of from '@core-js/pure/actual/array/of';
import _Array$from from '@core-js/pure/actual/array/from';
let h;
if (flag) ({
  Array: h
} = _globalThis);
export const ownRender = h === Array ? _Array$of(1, 2) : h.of(1, 2);
export function capturedReceiver() {
  var _ref;
  return _ref = h, _ref === Array ? _Array$of(1, 2) : _ref.of(1, 2);
}
export function chainTail() {
  return (h === Array ? _Array$from([1]) : h.from([1])).length;
}
export const calleeCast = h === Array ? (_Array$of as any)(1, 2) : h.of(1, 2);
export const callCast = h === Array ? _Array$of(1, 2) as any : h.of(1, 2);
export const foreignMember = h === Array ? _Array$of(1, 2) : h.from([1]);
export const foreignGuardName = h === Object ? _Array$of(1, 2) : (h === Array ? _Array$of : h.of.bind(h))(1, 2);
export const ownRenderPresence = h === Array && !('of' in h) ? _Array$of(1, 2) : h.of(1, 2);
export const notARender = h === Array && !('of' in h) ? make(1, 2) : (h === Array ? _Array$of : h.of.bind(h))(1, 2);