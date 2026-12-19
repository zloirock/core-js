import "core-js/modules/es.string.at";
// Literal `Uncapitalize<"Hello">` evaluates to `"hello"` and selects the string branch.
type PickString<T> = T extends 'hello' ? string : number[];
function foo(x: PickString<Uncapitalize<'Hello'>>) {
  x.at(-1);
}