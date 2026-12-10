// `.call`, `.apply` with an inline array, immediately-invoked `.bind`, and `Reflect.apply`
// all account for parameter defaults; an overriding argument or an opaque `apply` spread keeps
// generic dispatch (`_includes` / `_at`).
function viaCall(a = [1, 2]) { return a.at(0); }
function viaApply(b = [1, 2]) { return b.keys(); }
function viaBind(c = [1, 2]) { return c.values(); }
function viaReflect(d = [1, 2]) { return d.entries(); }
function overridden(e = [1, 2]) { return e.includes('a'); }
function opaqueApply(f = [1, 2]) { return f.at(0); }
const spread = ['ab'];
export default [
  viaCall.call(null),
  viaApply.apply(null, []),
  viaBind.bind(null)(),
  Reflect.apply(viaReflect, null, []),
  overridden.call(null, 'ab'),
  opaqueApply.apply(null, spread),
];
