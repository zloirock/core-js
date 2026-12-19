import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.iterator.constructor";
import "core-js/modules/es.iterator.includes";
import "core-js/modules/es.string.includes";
// An overloaded member widens to generic dispatch both on direct and destructured calls;
// distinct `.at` and `.includes` keep both widening paths independently observable.
interface Api {
  pick(x: number): number[];
  pick(x: string): string;
}
declare const api: Api;
export const e = api.pick(1).at(0);
const {
  pick
} = api;
export const f = pick(1).includes(1);