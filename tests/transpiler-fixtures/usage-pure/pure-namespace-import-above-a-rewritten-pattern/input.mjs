// The build must complete: a default import of a pure namespace, already in the source, stands above a
// hoisted function, then a `const` whose static pattern is rewritten while a call shares its
// declaration. The call keeps the array `from`; the earlier import stays as written.
import './side';
import P from '@core-js/pure/actual/promise';
export function g() { return P.resolve(1); }
const { parse } = JSON, f = c => Array.from([c]);
f(parse('1'));
