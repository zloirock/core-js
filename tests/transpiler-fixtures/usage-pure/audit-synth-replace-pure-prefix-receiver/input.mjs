// An observable member read in a sequence prefix is preserved when its receiver is replaced with
// a synthesized destructuring object. The local truthy selector still decides the Array arm and
// drops the untaken branch. `pure-read-prefix-stays-branch-local` keeps the prefix branch-local.
function withParamDefault({ of } = (globalThis.marker, globalThis.self).Array) {
  return of;
}
let cond = 1;
const { from } = cond ? Array : ((globalThis.marker, globalThis.self).Array);
export { withParamDefault, from };
