// In usage-global every selection stays as written and each live operand injects its own family: the
// right of a deciding left never runs and injects nothing (`makeObject()`'s `Object.groupBy` stays out).
function make() { log(); return URL; }
function makeObject() { log(); return Object; }
const realm = () => Promise;
let n = 0;
let stored;
let unrun;
const maybe = pick();
export const viaOr = (Iterator || Set).concat;
export const viaNullishCall = (Symbol ?? WeakSet).for('key');
export const viaSequence = ((n++, Reflect) || WeakMap).ownKeys;
export const viaCall = (make() || DOMException).canParse;
export const viaQuietCall = (realm() || queueMicrotask).withResolvers;
export const dropsRightWrite = (Math || (unrun = DisposableStack)).trunc;
export const dropsRightCall = (Map ?? makeObject()).groupBy;
export const keepsUnknownLeft = (maybe || Iterator).from;
export const keepsStoredLeft = ((stored = URL) || AsyncDisposableStack).parse;
export const andYieldsRight = (Symbol && Promise).allSettled;
export { n, unrun };
