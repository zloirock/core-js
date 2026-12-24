import _at from "@core-js/pure/actual/instance/at";
// Evaluating the literal reads the neighbouring getter only in the taken branch.
// Extracting the instance method must keep that read and the comment on its field.
let at;
const box = {
  get side() {
    hits++;
    return 0;
  }
};
flag && (/* getter */box.side, at = _at(arr), 0);
use(at);