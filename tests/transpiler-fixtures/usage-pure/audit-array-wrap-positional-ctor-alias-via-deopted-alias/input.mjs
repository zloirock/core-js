// The alias saves Object ahead of the store that replaces the global, so it still names the native
// constructor, and Object.groupBy may be missing from it. Supply the static while the alias holds that
// constructor and its original method: a store through another holder may have replaced the method.
const [{ String: ST }, { Object: OB }] = [globalThis, globalThis];
Object = shim;
export const viaDeoptedAlias = OB.groupBy(items, tag);
