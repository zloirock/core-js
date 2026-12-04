// The TypeScript interface retains its rest parameter. An independent array-typed includes call uses the array
// helper.
interface I {
  m(...args: number[]): void;
}
declare const arr: number[];
arr.includes(1);
