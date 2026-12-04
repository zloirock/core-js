import "core-js/modules/es.array.at";
// Reading the getter on a class with a matching setter yields an array and selects Array.at.
class Store {
  set items(v) {
    this._items = v;
  }
  get items() {
    return ['x', 'y'];
  }
}
const s = new Store();
s.items.at(0);