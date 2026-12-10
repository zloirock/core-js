// Array destructuring default over a probed nav places the guard and generic `_at` inside the default.
globalThis.ctorBox = {
  list: ['ab', 'cd'],
};
const [missArray = globalThis.window?.self.ctorBox.list.at(0)] = [];
export { missArray };
