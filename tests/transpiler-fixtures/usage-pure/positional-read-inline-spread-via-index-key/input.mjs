// Positional destructuring off inline `[...[[1]]]` narrows slot `0` to `Array` so `{ at }` rewrites to `array/instance/at`.
const { 0: { at: viaIndexKey } } = [...[[1]]];
export { viaIndexKey };
