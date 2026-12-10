import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// Discriminant-narrowed consumer of the chained-alias default collider: `Inner` is a real union
// so `if (o.kind === 'k')` selects the `Q = A` (`number[]`) branch rather than outer `Outer<A>` (`string`).
type A = number[];
type Outer<A> = Inner<A>;
type Inner<X, Q = A> = {
  kind: 'k';
  data: Q;
} | {
  kind: 'other';
  data: string;
};
declare const o: Outer<string>;
if (o.kind === 'k') {
  var _ref;
  _atMaybeArray(_ref = o.data).call(_ref, 0);
}