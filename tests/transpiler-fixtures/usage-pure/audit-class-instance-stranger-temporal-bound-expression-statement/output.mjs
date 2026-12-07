import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Temporal bound is the last point an instance can observe the field: writes past it are
// dead and must not widen. A same-named class calling later must not stretch the bound.
class Holder {
  items = [1, 2, 3];
  getFirst() {
    var _ref;
    return _atMaybeArray(_ref = this.items).call(_ref, 0);
  }
}
const h = new Holder();
h.getFirst();
h.items = "string";
function strangerCallsLater() {
  class Holder {
    ping() {
      return 1;
    }
  }
  new Holder().ping();
}
strangerCallsLater();