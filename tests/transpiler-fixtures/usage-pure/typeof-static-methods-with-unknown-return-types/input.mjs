// The four static imports are callable even though their results have no fixed type.
export const create = typeof Object.create === 'function' ? Object.create : createFallback;

export function operations(loadFallbacks) {
  return typeof JSON.parse === 'function'
    && typeof Reflect.apply === 'function'
    && typeof Reflect.construct === 'function'
    ? { parse: JSON.parse, apply: Reflect.apply, construct: Reflect.construct }
    : Object.fromEntries(loadFallbacks());
}
