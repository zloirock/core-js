import "core-js/modules/es.array.at";
// An unrelated getter does not supply the array. Extract the literal
// without retaining the unused accessor.
const {
  data: {
    at
  }
} = {
  get other() {
    return expensive();
  },
  data: [1, 2]
};
use(at);