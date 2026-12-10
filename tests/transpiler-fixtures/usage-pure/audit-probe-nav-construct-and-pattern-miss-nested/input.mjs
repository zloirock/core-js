// Nested object destructuring default over a probed nav places the guard inside the inner default.
globalThis.ctorBox = {
  n: 4,
};
const { deep: { missNested = globalThis.window?.self.ctorBox.n } = {} } = {};
export { missNested };
