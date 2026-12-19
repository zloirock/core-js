// A loop initializer binds its excluded constructor so lowering keeps the static in scope.
// Initializer prefixes run before destructuring reads in bodyless, sibling and for-init hosts.
// Direct claims keep their polyfills while literal-wrapper reads remain native.
function eff() {}
function pre() {}
var bm, bo;
if (globalThis) ({ Map: bm, other: bo } = (eff(), globalThis));
if (globalThis) var { Set: bs, alsoOther } = (eff(), globalThis);
var first = pre(), { WeakMap: dw, stillOther } = (eff(), globalThis);
let kk = 0;
var lead = pre(), { [(kk++, 'of')]: ko, alsoMore } = (eff(), Array);
for (var { WeakSet: fw, moreOther } = (eff(), globalThis); false;) break;
var [{ Map: aw }, alsoWrapped] = (eff(), [globalThis, 1]);
let last;
for (const { Array: { from: nf }, ...rest } = (eff(), globalThis);;) {
  last = [nf, rest];
  break;
}
export const r = [bm, bo, bs, alsoOther, first, dw, stillOther, lead, ko, alsoMore, kk, fw, moreOther, aw, alsoWrapped, last[0], last[1]];
