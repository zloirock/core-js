// The Array declared in the namespace leaves the outer destructuring assignment bound to the global
// Array.from.
namespace N {
  export const Array: any = null;
}
let from;
({ from } = Array);
export const r = from([1]).at(0);
