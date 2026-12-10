// A rest parameter default over a constructor whose constructor entry the build excludes loads that
// constructor's static family (keeping excluded constructor entries out) across plain, realm, alias,
// and short-circuiting selection forms, while dead right fallbacks (`Set`, `WeakMap`, `WeakSet`) stay out.
const N = Number;
function plain({ groupBy, ...rest } = Map) { return [groupBy, rest]; }
function realm({ allSettled, ...rest } = globalThis.Promise) { return [allSettled, rest]; }
function alias({ isInteger, ...rest } = N) { return [isInteger, rest]; }
function either({ from, ...rest } = globalThis.Iterator || Set) { return [from, rest]; }
function nullish({ escape, ...rest } = globalThis.RegExp ?? WeakMap) { return [escape, rest]; }
function escaping({ canParse, ...rest } = globalThis.URL || WeakSet) { return [canParse, rest]; }
use(plain(), realm(), alias(), either(), nullish(), escaping);
