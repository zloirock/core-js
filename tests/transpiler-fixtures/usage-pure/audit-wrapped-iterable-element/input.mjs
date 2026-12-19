// The iterable an element-reading static is handed stays the iterable behind a transparent wrapper,
// and both parsers have to see it that way. Every method here exists on more than one built-in, so
// the choice of helper is what the narrow buys. The last case declines: nothing names what the
// argument holds, so the element stays unknown and `opaque.at(0)` dispatches generically (`_at`).
async function wrappedIterable() {
  const paren = (await Promise.all((['ab', 'cd'])))[0];
  paren.at(0);
  const cast = (await Promise.all(['ab', 'cd'] as any))[0];
  cast.includes('a');
  // @ts-expect-error a declaration inside a body, which tsc refuses, gives the row a value of a local type
  declare const dynamic: any;
  const opaque = (await Promise.all((dynamic)))[0];
  opaque.at(0);
}
wrappedIterable();
