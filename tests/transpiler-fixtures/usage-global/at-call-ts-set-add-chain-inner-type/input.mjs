// `Set#add().values().toArray()` preserves `string` element type so `.at(0).includes` injects only `es.string.includes`.
const s: Set<string> = new Set();
s.add('x').values().toArray().at(0)?.includes('x');
