import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
// An unannotated class getter does not block a merged sibling interface (`es.array.at` only),
// and a typed interface getter narrows `typed.names.includes(1)` strictly to `es.array.includes`.
class Holder {
  get items() {
    return [];
  }
}
// @ts-expect-error a property merged with another type is the shape under test
interface Holder {
  items: number[];
}
declare const holder: Holder;
export const first = holder.items.at(0);
interface Typed {
  get names(): number[];
}
declare const typed: Typed;
export const last = typed.names.includes(1);