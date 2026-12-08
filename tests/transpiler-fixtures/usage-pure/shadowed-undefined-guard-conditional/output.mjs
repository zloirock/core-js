import _Array$from from "@core-js/pure/actual/array/from";
import _Array$of from "@core-js/pure/actual/array/of";
import _globalThis from "@core-js/pure/actual/global-this";
import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
import _Object$assign from "@core-js/pure/actual/object/assign";
import _Object$hasOwn from "@core-js/pure/actual/object/has-own";
// Shadowed `undefined` inside a guard-shaped conditional (wrapped or bare) is a live runtime
// value, not a missing branch: neither alias resolution nor proxy-global type narrowing may
// collapse it to `globalThis`.
export function readAlias(flag: boolean, undefined: any) {
  var _ref, _ref2;
  const wrapped = flag ? undefined as any : _globalThis;
  const bare = flag ? undefined : _globalThis;
  return [wrapped ? (_ref = wrapped.Object, _ref === Object ? _Object$assign({}, {
    a: 1
  }) : _ref.assign({}, {
    a: 1
  })) : null, bare ? (_ref2 = bare.Object, _ref2 === Object ? _Object$hasOwn({}, 'a') : _ref2.hasOwn({}, 'a')) : null];
}
export function readDirect(flag: boolean, undefined: any) {
  var _ref3, _ref4, _ref5, _ref6;
  return [_at(_ref3 = (_ref4 = (flag ? undefined as any : _globalThis).Array, _ref4 === Array ? _Array$from([1]) : _ref4.from([1]))).call(_ref3, -1), _includes(_ref5 = (_ref6 = (flag ? undefined : _globalThis).Array, _ref6 === Array ? _Array$of(1) : _ref6.of(1))).call(_ref5, 1)];
}