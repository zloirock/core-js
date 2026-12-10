import "core-js/modules/es.array.find";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Nested `convert` shadows the outer ambient head (`es.string.at` only), `widen` keeps its outer
// head (`es.array.includes` only), and exported overload heads resolve `exported` (`es.array.find` only).
declare function convert(input: number): number[];
declare function widen(input: number): number[];
// @ts-expect-error overload signatures tsc refuses are the shape under test
export declare function exported(input: number): string;
// @ts-expect-error overload signatures tsc refuses are the shape under test
export declare function exported(input: string): number[];
export function exported(input: any) {
  return input;
}
function shadowed(result: ReturnType<typeof convert>) {
  function convert(input: string) {
    return input;
  }
  return result.at(0);
}
function retargeted(result: ReturnType<typeof widen>) {
  return result.includes(1);
}
function throughExportWrapper(result: ReturnType<typeof exported>) {
  return result.find(x => x);
}