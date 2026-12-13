// A parameter named `globalThis` shadows the proxy global: `globalThis.Array` stays native.
function f(globalThis) {
  const {
    slice,
    ...rest
  } = globalThis.Array || other;
  return [slice, rest];
}