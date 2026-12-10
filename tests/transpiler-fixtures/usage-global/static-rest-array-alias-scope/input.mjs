// The element was captured before the alias changed and outside the parameter shadow (`of` avoids ArrayPattern's `from` mask).
let A = Array;
const source = [A];
A = { of: () => 9 };
function read(A) {
  const [{ of, ...rest }] = source;
  return of(1);
}
export const result = read(A);
