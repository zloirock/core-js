import _globalThis from "@core-js/pure/actual/global-this";
import _Object$entries from "@core-js/pure/actual/object/entries";
import _self from "@core-js/pure/actual/self";
// A parenthesized realm root `(globalThis).window?.self.Object` retains its short-circuit guard
// and mirrors `entries` while keeping `other` lazy on the captured receiver.
export function read() {
  return (({
    entries,
    other
  }) => [typeof entries, typeof other])(function (_ref) {
    return null == _ref ? void 0 : {
      entries: _Object$entries,
      get other() {
        return _ref.other;
      }
    };
  }(null == _globalThis.window ? void 0 : _self.Object));
}