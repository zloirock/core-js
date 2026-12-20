// Writing target.other always runs, but Object.assign only patches Array
// when the flag is true. Keep the polyfill on the untouched branch.
export function read(flag) {
  (function (target) {
    target.other = 1;
    Object.assign(flag ? target : {}, { from: () => 99 });
  })(Array);
  return Array.from([7]);
}
