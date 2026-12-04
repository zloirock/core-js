import "core-js/modules/es.array.at";
// Reading the getter on an object with a matching setter yields an array and selects Array.at.
const obj = {
  get items() {
    return ['a', 'b'];
  },
  set items(v) {
    console.log(v);
  }
};
obj.items.at(0);