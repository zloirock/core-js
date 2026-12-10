// Generic tuple return `[T, T]` preserves `string` elements, so `.at(0).includes(...)` emits only `es.array.at` and `es.string.includes`.
function pair<T>(a: T, b: T): [T, T] { return [a, b]; }
pair('x', 'y').at(0).includes('x');
