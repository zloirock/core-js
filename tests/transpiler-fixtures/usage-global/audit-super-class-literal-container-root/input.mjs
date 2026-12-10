// Superclasses reached through array, object, and nested literal containers each resolve their
// distinct built-in base (`Promise`, `Map`, `Set`) so losing any one container form drops its family.
const [arrayWrap] = [globalThis];
const { slot: objectWrap } = { slot: globalThis };
const [[nestedWrap]] = [[globalThis]];
export class ViaArray extends arrayWrap.Promise { static m() { return super.any([]); } }
export class ViaObject extends objectWrap.Map { static m() { return super.groupBy([], x => x); } }
export class ViaNested extends nestedWrap.Set {}
