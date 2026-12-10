import "core-js/modules/es.array.at";
import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat-map";
import "core-js/modules/es.string.includes";
// Tagged templates pass the strings array and interpolations as call arguments: overload arity
// selects `number[]` (`es.array.at`), generic binds `"y"` (`es.string.includes`), and generic
// `readStrings` receives `TemplateStringsArray` (`es.array.flat-map` without iterator).
declare function tag(s: TemplateStringsArray): string;
declare function tag(s: TemplateStringsArray, a: number, b: number): number[];
export const a = tag`x${1}${2}`.at(0);
declare function generic<T = number[]>(s: TemplateStringsArray, a: T): T;
export const b = generic`x${"y"}`.includes("y");
declare function readStrings<T>(s: T): T;
export const c = readStrings`x`.flatMap(f);