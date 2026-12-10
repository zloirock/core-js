import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat-map";
import "core-js/modules/es.string.includes";
// Discriminant guards whose RHS is folded from a literal-typed binding, const alias, enum member,
// or single-quasi template literal each narrow their own multi-family method without overlap.
type Tagged = {
  kind: 1;
  a: number[];
} | {
  kind: 2;
  a: string;
};
type Named = {
  tag: "x";
  items: string;
} | {
  tag: "y";
  items: number[];
};
declare const tagged: Tagged;
declare const named: Named;
declare const typedOnly: 1;
const aliased = 2;
enum Kind {
  First = 1,
  Second = 2
}
if (tagged.kind === typedOnly) {
  tagged.a.at(0);
}
if (tagged.kind === aliased) {
  tagged.a.includes("x");
}
if (tagged.kind === Kind.First) {
  tagged.a.find(x => x);
}
if (named.tag === `y`) {
  named.items.flatMap(x => [x]);
}