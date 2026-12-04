import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// The arrow captures the guarded, unchanged string binding. Its at call uses the string helper.
declare const x: string | number[];
let fn;
if (typeof x === "string") {
  fn = () => _atMaybeString(x).call(x, -1);
}