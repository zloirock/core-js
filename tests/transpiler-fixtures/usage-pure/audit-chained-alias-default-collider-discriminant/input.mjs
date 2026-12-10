// Discriminant-narrowed consumer of the chained-alias default collider: `Inner` is a real union
// so `if (o.kind === 'k')` selects the `Q = A` (`number[]`) branch rather than outer `Outer<A>` (`string`).
type A = number[];
type Outer<A> = Inner<A>;
type Inner<X, Q = A> =
  | { kind: 'k'; data: Q }
  | { kind: 'other'; data: string };
declare const o: Outer<string>;
if (o.kind === 'k') {
  o.data.at(0);
}
