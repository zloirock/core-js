import _globalThis from "@core-js/pure/actual/global-this";
import _Object$groupBy from "@core-js/pure/actual/object/group-by";
var _nativeglobalThis$Object = _globalThis.Object;
var _nativeObject$groupBy = (_globalThis.Object || {}).groupBy;
// The alias saves Object ahead of the store that replaces the global, so it still names the native
// constructor, and Object.groupBy may be missing from it. Supply the static while the alias holds that
// constructor and its original method: a store through another holder may have replaced the method.
const [{
  String: ST
}, {
  Object: OB
}] = [_globalThis, _globalThis];
Object = shim;
export const viaDeoptedAlias = (OB != null && OB === _nativeglobalThis$Object && OB.groupBy === _nativeObject$groupBy ? {
  groupBy: _Object$groupBy
} : OB).groupBy(items, tag);