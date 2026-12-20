// Use the replacement only when the selected target was Array.
// The other branch still needs the Array.from polyfill.
export function read(flag) {
  (function (target) {
    (flag ? target : {}).from = () => 99;
  })(Array);
  return Array.from([7]);
}
