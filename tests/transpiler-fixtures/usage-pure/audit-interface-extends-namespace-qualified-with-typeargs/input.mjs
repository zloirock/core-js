// Interface extends namespaced base with type args: substitution `T = string` must reach both
// `s.items` (`_includesMaybeArray`) and its element `s.items[0]` (`_atMaybeString`).
namespace NS {
  export interface Base<T> {
    items: T[];
  }
}
interface Sub<T> extends NS.Base<T> {}
declare const s: Sub<string>;
s.items.includes('a');
s.items[0].at(0);
