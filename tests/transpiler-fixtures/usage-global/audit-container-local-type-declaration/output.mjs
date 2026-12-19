import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat-map";
import "core-js/modules/es.string.includes";
// Namespace-local and switch-case-local type declarations resolve without leaking across scopes;
// four disjoint multi-family methods keep every narrowed row independently observable.
interface Outer {
  items: string;
}
declare const outside: Outer;
declare const k: number;
export let cased: number[] | undefined;
namespace NS {
  interface Inner {
    items: number[];
  }
  declare function make(): Inner;
  export function readParam(v: Inner) {
    return v.items.at(0);
  }
  export const fromAmbient = make().items.find(Boolean);
  export const outer = outside.items.includes('a');
}
switch (k) {
  case 1:
    interface Cased {
      items: number[];
    }
    // @ts-expect-error a declaration inside a body, which tsc refuses, gives the row a value of a local type
    declare const local: Cased;
    cased = local.items.flatMap(x => [x]);
}
export const r = [NS.readParam({
  items: [1]
}), NS.fromAmbient, NS.outer, cased];