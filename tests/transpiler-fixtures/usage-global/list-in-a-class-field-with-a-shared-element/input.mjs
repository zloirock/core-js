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
const name = store.names.find(it => it);
const note = Store.notes.find(it => it);
const code = store.codes.find(it => it);
use(name.at(0), note.at(1), code.includes(7));
