import _Array$from from "@core-js/pure/actual/array/from";
import _flatMaybeArray from "@core-js/pure/actual/array/instance/flat";
setup(() => {
  try {
    run();
  } catch (_ref) {
    let flat = _flatMaybeArray(_ref);
    flat([1]);
  }
});
// The setup callback destructures flat in a catch clause. Preserve that nested lookup when extracting
// Array.from after the sequence prefix.
const from = _Array$from;
from([1, 2, 3]);