// Usage-global parity for caller-census boundary shapes (`arguments`, export, escape, reassignment,
// rest, spread): one distinct constructor per boundary form keeps every shape independently observable.
function observed([{ of } = Array]) { return [arguments[0], of]; }
function referenced({ assign } = Object) { const original = arguments; return [original, assign]; }
export function exported([{ trunc } = Math]) { return trunc; }
function escaped([{ raw } = String]) { return raw; }
const held = { escaped };
let reassigned = ([{ isInteger } = Number]) => isInteger;
function rest(...[{ ownKeys } = Reflect]) { return ownKeys; }
function spread([{ groupBy } = Map]) { return groupBy; }
function invoke(args) { return spread(...args); }
observed([Array]);
referenced(Object);
exported([Math]);
held.escaped([String]);
reassigned = value => value;
reassigned([Number]);
rest(Reflect);
invoke([[Map]]);
