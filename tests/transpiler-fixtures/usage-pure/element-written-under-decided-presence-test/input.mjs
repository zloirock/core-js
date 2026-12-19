// An element written under a presence test this build always answers takes the type the test
// settles: a write in the arm the build always takes is unconditional, one in the arm it never
// takes leaves the literal element. An undecided test keeps both values (`Array | String` -> generic
// `_at` / `_includes`), and so does a `||` over an alias of a global the build does not know.
export function live() {
  const list = [[1]];
  if (typeof Promise != 'undefined') list[0] = 'abc';
  return list[0].at(0);
}

export function dead() {
  const list = ['abc'];
  if (typeof Promise == 'undefined') list[0] = [1];
  return list[0].includes('b');
}

export function undecided() {
  const list = [[1]];
  if (globalThis.flag) list[0] = 'abc';
  return list[0].at(1);
}

const config = APP_CONFIG;

export function aliasLeft() {
  const list = ['abc'];
  config || (list[0] = [1]);
  return list[0].includes('d');
}
