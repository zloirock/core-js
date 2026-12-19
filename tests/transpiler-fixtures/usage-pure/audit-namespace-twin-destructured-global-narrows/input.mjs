// The outer A is destructured from globalThis. Its Array.from call is independent of the namespace's local A.
const { Array: A } = globalThis;
namespace N {
  const A = 1;
}
export const r = A.from([1]).at(0);
