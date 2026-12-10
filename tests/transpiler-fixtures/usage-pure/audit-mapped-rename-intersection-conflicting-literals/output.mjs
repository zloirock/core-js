import _at from "@core-js/pure/actual/instance/at";
import _includes from "@core-js/pure/actual/instance/includes";
var _ref, _ref2, _ref3;
// `evalRenameTemplate` intersection branch: conflicting concrete literals `'a' & 'b'` bail to
// empty/unresolved rather than keeping original keys or collapsing onto either `'a'` or `'b'`.
type Conflict<T> = { [K in keyof T as 'a' & 'b']: T[K] };
declare const r: Conflict<{
  items: number[];
  nums: number[];
}>;
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref = r.items).call(_ref, 0);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_includes(_ref2 = r.a).call(_ref2, 1);
// @ts-expect-error the member read is the probe, and the right answer is a type without it
_at(_ref3 = r.b).call(_ref3, 1);