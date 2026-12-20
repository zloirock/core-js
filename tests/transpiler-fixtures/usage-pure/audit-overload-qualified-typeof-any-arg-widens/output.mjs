import _at from "@core-js/pure/actual/instance/at";
var _ref;
// Qualified `typeof NS3.w`: an `any` argument matches both `object -> number[]` and
// `string -> string` overloads, so the return widens and `.at(0)` takes generic `instance/at`.
declare namespace NS3 {
  function w(x: object): number[];
  function w(x: string): string;
}
declare const call: typeof NS3.w;
declare const choice: any;
_at(_ref = call(choice)).call(_ref, 0);