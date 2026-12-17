import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
// Both calls run before the loop initializer reads Array.from.
// Exclude Array from rest and keep from in scope after lowering.
declare const a: () => void;
declare const b: () => void;
for (const from = (a(), b(), _Array$from), {
    Array: _unused,
    ...rest
  } = _globalThis; false;) {
  console.log(from, rest);
}