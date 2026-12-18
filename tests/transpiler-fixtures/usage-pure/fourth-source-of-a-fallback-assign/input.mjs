// Object.assign reads its fourth argument as a source. The original
// Array still needs the from polyfill after destructuring.
function copy(target, ...sources) {
  for (let i = 0; i < sources.length; i++) {
    const source = sources[i];
    for (const key in source) target[key] = source[key];
  }
  return target;
}
const assign = Object.assign || copy;
function install(root) {
  assign({}, {}, {}, root);
}
install(globalThis);
let A;
try {
  ({ Array: A } = globalThis);
} finally { /* empty */ }
export const r = A.from([7]);
