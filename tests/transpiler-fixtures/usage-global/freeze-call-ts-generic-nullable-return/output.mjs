import "core-js/modules/es.object.freeze";
// Generic return annotation `: T | null` may be nullish so `Object.freeze` injects its ES5 guard.
declare function identity<T>(x: T): T | null;
Object.freeze(identity(new Date()));