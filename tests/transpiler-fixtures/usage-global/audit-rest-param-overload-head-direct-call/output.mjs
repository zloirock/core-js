import "core-js/modules/es.string.at";
// A direct call resolves against the overload heads (both returning `string`), ignoring the `any`
// implementation signature, so `f().at(0)` emits only `es.string.at`.
function f(...a: number[]): string;
function f(...a: string[]): string;
function f(...a: any[]): any {
  return "ab";
}
f().at(0);