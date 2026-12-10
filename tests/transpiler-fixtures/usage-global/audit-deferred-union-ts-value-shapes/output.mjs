import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.flat-map";
import "core-js/modules/es.array.species";
import "core-js/modules/es.array.unscopables.flat-map";
import "core-js/modules/es.string.includes";
// TS value wrappers on deferred-read writes (`as`, `satisfies`, `!`, string enum) each narrow
// their own multi-family method without overlap (`at`, `flatMap`, `find`, `includes`).
declare const source: number[];
let castWrite = null;
const readCast = () => castWrite.at(0);
castWrite = [1] as number[];
export const a = readCast();
let satisfiesWrite = null;
const readSatisfies = () => satisfiesWrite.flatMap(f);
satisfiesWrite = [1] satisfies number[];
export const b = readSatisfies();
let assertedWrite = null;
const readAsserted = () => assertedWrite.find(Boolean);
assertedWrite = source!;
export const c = readAsserted();
enum Names {
  First = "ab"
}
let enumWrite = null;
const readEnum = () => enumWrite.includes("a");
enumWrite = Names.First;
export const d = readEnum();