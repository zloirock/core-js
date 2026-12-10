import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import _includesMaybeArray from "@core-js/pure/actual/array/instance/includes";
import _at from "@core-js/pure/actual/instance/at";
var _ref, _ref2, _ref3;
// A generic indexed return reads the argument: `T[keyof T]` over `{ hosts: string[]; ports: string }`
// yields `string[] | string` (generic `_at`), while `get(config, 'hosts')` reads that single member
// (`_includesMaybeArray`) and a uniform fresh literal narrows `valueOf` to `_atMaybeArray`.
interface Config {
  hosts: string[];
  ports: string;
}
declare function valueOf<T>(source: T): T[keyof T];
declare function get<T, K extends keyof T>(source: T, key: K): T[K];
declare const config: Config;
_at(_ref = valueOf(config)).call(_ref, 0);
_includesMaybeArray(_ref2 = get(config, 'hosts')).call(_ref2, 'a');
_atMaybeArray(_ref3 = valueOf({
  hosts: ['a'],
  ports: ['b']
})).call(_ref3, 0);