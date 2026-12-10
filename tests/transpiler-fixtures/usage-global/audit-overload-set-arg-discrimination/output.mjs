import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// Merged namespace overload set discriminates by argument (`Host.make(1)` -> `es.array.at`),
// while reassigning a callable slot (`Written.pick`) stands the overload set down and widens `.includes`.
class Host {}
declare namespace Host {
  function make(a: string): string;
  function make(a: number): number[];
}
export const a = Host.make(1).at(0);
class Written {
  static pick(a: string): string;
  static pick(a: number): number[];
  static pick(a: any): any {
    return a;
  }
}
// @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
Written.pick = () => "patched";
export const b = Written.pick(1).includes(1);