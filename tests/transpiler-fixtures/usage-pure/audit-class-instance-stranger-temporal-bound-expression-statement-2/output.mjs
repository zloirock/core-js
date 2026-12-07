import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
// Control for Holder: same shape with an unrelated class name calling after the dead write.
class Keeper {
  entries = ["a", "b"];
  hasFirst() {
    var _ref;
    return _includesMaybeArray(_ref = this.entries).call(_ref, "a");
  }
}
const k = new Keeper();
k.hasFirst();
k.entries = "string";
function unrelatedCallsLater() {
  class Elsewhere {
    ping() {
      return 1;
    }
  }
  new Elsewhere().ping();
}
unrelatedCallsLater();