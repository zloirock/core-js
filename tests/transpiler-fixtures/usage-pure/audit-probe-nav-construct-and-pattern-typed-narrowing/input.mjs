// Probed nav inside an `.at(...)` index argument does not break literal-array narrowing:
// `['ab', 'cd'].at(...)` narrows to `_atMaybeArray` and its element narrows `?.includes('a')` to `_includesMaybeString`.
globalThis.ctorBox = {
  list: ['ab', 'cd'],
};
export const typedNarrowing = ['ab', 'cd'].at(globalThis.window?.self.ctorBox.list ? 0 : 1)?.includes('a');
