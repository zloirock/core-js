// Object destructuring default over a probed nav places the guard inside the default value.
globalThis.ctorBox = {
  n: 4,
};
const { missObject = globalThis.window?.self.ctorBox.n } = {};
export { missObject };
