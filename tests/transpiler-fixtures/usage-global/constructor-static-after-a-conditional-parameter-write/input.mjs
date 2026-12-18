// With the flag off the assignment targets a different object.
// Array.from still needs its polyfill.
export function read(flag) {
  (function (target) {
    (flag ? target : {}).from = () => 99;
  })(Array);
  return Array.from([7]);
}
