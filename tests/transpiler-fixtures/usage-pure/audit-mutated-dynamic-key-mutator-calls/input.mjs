// A known mutator with an unreadable key can leave a required static absent. Array.from
// uses its ponyfill in that case and observes an installed value. The captured namespaces
// carry their own statics, while a call through an unknown mutator keeps Number.isFinite live.
import { key, descriptors, source, mutator } from './keys.mjs';
Object.defineProperty(Array, key, { value: 1 });
export const defined = Array.from('ab');
Object.defineProperties(Map, descriptors);
export const multiDefined = Map.groupBy([1], x => x);
Object.assign(Iterator, source, { [key]: 1 });
export const assigned = Iterator.range(0, 3);
Reflect.set(Promise, key, 1);
export const reflected = Promise.try(() => 1);
Object[mutator](Number, 'isFinite', { value: null });
export const computedCallee = Number.isFinite(1);
// the optional-call mutator spelling classifies like its plain twin
Object?.defineProperty(URL, key, { value: 1 });
export const optionalDefined = URL.parse('https://a.io');
// the mutator namespace itself is only READ - its own statics keep substituting
export const control = Object.groupBy([1], x => x);
