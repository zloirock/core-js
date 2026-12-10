import "core-js/modules/es.array.push";
import "core-js/modules/es.global-this";
import "core-js/modules/web.self";
// Enum hop `[RealmHop.SELF]` on a stored `globalThis` binding is the sole source of `web.self`.
enum RealmHop {
  SELF = 'self'
}
const effects: string[] = [];
let held;
// @ts-expect-error the realm field stands for an arbitrary user property
export const removed = delete (effects.push('before'), held = (effects.push('inside'), globalThis))[RealmHop.SELF].marker;
export { held, effects };