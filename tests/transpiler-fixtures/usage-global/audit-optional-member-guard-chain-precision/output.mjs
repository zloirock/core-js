import "core-js/modules/es.array.at";
// A type-predicate guard reached through an optional member (`a?: Leaf`) narrows an unknown
// value to `number[]` so only `es.array.at` is injected.
interface Leaf {
  pick(v: unknown): v is number[];
}
interface Root {
  a?: Leaf;
}
declare const i: Root;
declare const v: unknown;
if (i.a?.pick(v)) {
  v.at(0);
}