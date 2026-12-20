// Declared `Map<string, number>` return type suppresses array/DOM `forEach` polyfills.
declare function getMap(): Map<string, number>;
getMap().forEach(fn);
