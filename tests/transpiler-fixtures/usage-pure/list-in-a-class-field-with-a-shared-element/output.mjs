import _findMaybeArray from "@core-js/pure/actual/array/instance/find";
import _includes from "@core-js/pure/actual/instance/includes";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
var _ref, _ref2, _ref3;
// A call that gets an element of a list cannot put another value in its place. The lists in the class
// field and in the static field keep their strings, so both `at` get the string version only.
// The last list gets a number array, so `includes` keeps the versions for both types.
class Store {
  names = ['ab', 'cd'];
  codes = ['ef', 'gh'];
  static notes = ['ij', 'kl'];
}
const store = new Store();
use(store.names[0], Store.notes[0], store.codes[0]);
store.codes[0] = [7];
const name = _findMaybeArray(_ref = store.names).call(_ref, it => it);
const note = _findMaybeArray(_ref2 = Store.notes).call(_ref2, it => it);
const code = _findMaybeArray(_ref3 = store.codes).call(_ref3, it => it);
use(_atMaybeString(name).call(name, 0), _atMaybeString(note).call(note, 1), _includes(code).call(code, 7));