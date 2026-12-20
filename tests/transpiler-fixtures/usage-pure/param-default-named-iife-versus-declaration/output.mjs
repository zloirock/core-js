import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _at from "@core-js/pure/actual/instance/at";
// A function declaration or non-recursive IIFE with omitted args proves the default is the value
// (`_atMaybeArray`); a self-calling named IIFE passing a string argument keeps generic `_at(w)`.
function declared(x = [1, 2]) {
  return _atMaybeArray(x).call(x, 0);
}
const fromDeclaration = declared();
const fromNamedIife = function named(y = [1, 2]) {
  return _atMaybeArray(y).call(y, 0);
}();
const fromAnonymousIife = function (z = [1, 2]) {
  return _atMaybeArray(z).call(z, 0);
}();
const fromSelfCallingIife = function recurses(w = [1, 2]) {
  return _at(w).call(w, 0), typeof w === 'string' ? 0 : recurses('ab');
}();
export default [fromDeclaration, fromNamedIife, fromAnonymousIife, fromSelfCallingIife];