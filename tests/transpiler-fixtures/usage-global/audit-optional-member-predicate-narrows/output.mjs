import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Optional-call type predicates narrow `input` inside each branch: `.includes('a')` emits only
// `es.string.includes` and `.at(-1)` emits only `es.array.at`.
interface Predicates {
  isStr(x: unknown): x is string;
  isArr(x: unknown): x is number[];
}
function caller(obj: Predicates, input: string | number[]) {
  if (obj?.isStr(input)) {
    input.includes('a');
  }
  if (obj?.isArr(input)) {
    input.at(-1);
  }
}
caller(undefined as any, undefined as any);