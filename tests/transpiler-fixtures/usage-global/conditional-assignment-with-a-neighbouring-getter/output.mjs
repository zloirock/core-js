import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Evaluating the literal reads the neighbouring getter only in the taken branch.
// Extracting the instance method must keep that effect.
let at;
const box = {
  get side() {
    hits++;
    return 0;
  }
};
flag && ({
  a: {
    at
  }
} = {
  b: box.side,
  a: arr
}, 0);
use(at);