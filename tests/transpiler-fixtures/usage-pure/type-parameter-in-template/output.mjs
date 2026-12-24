import _includes from "@core-js/pure/actual/instance/includes";
var _ref;
// The template argument binds T, so the array default cannot rule out
// string includes. Both receiver families must remain available.
declare function pick<T extends string = 'a'>(s: `pre-${T}`): T extends 'a' ? number[] : string;
export const result = _includes(_ref = pick('pre-b')).call(_ref, 'x');