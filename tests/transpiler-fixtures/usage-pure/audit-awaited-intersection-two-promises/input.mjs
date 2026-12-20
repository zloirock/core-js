// `Awaited<Promise<number[]> & Promise<string[]>>` unwraps both Promise arms into Array types,
// so `r.at(0)` and `r.includes('1')` narrow to Array helpers rather than bailing to generic or Promise.
async function twoProm() {
  type T = Promise<number[]> & Promise<string[]>;
  // @ts-expect-error a declaration inside a body, which tsc refuses, gives the row a value of a local type
  declare const r: Awaited<T>;
  r.at(0);
  r.includes('1');
}
twoProm();
