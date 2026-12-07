import "core-js/modules/es.array.at";
// Temporal bound is the last point an instance can observe the field: writes past it are
// dead and must not widen. A same-named class calling later must not stretch the bound.
class Holder {
  items = [1, 2, 3];
  getFirst() {
    return this.items.at(0);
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