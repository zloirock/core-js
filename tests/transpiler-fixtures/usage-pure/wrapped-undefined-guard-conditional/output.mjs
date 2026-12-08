import _globalThis from "@core-js/pure/actual/global-this";
import _Promise$resolve from "@core-js/pure/actual/promise/resolve";
// A conditional whose undefined arm sits inside parentheses can still yield undefined,
// so an optional chain reading a realm static through it must retain its nullish guard.
export function guarded(flag) {
  return null == (flag ? void 0 : _globalThis) ? void 0 : _Promise$resolve(1);
}