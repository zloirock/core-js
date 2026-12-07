import "core-js/modules/es.array.includes";
// Control for Holder: same shape with an unrelated class name calling after the dead write.
class Keeper {
  entries = ["a", "b"];
  hasFirst() {
    return this.entries.includes("a");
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