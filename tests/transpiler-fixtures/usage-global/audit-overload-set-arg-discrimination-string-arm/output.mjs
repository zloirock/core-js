import "core-js/modules/es.string.includes";
// Merged namespace overload set selects the `string` arm for a string argument, narrowing
// `Host.make("x").includes("x")` strictly to `es.string.includes`.
class Host {}
declare namespace Host {
  function make(a: string): string;
  function make(a: number): number[];
}
export const c = Host.make("x").includes("x");