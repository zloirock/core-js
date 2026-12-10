import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
var _ref;
// Mapped type with `-readonly` and `+?` modifiers preserves the member set; substitution must
// descend into `T[K]` so the concrete `data: number[]` survives both modifiers.
type MutableOptional<T> = { -readonly [K in keyof T]+?: T[K] };
declare function probe<T>(arg: T): MutableOptional<T>;
const r = probe<{
  readonly data: number[];
}>(null!);
null == (_ref = r.data) ? void 0 : _atMaybeArray(_ref).call(_ref, 0);