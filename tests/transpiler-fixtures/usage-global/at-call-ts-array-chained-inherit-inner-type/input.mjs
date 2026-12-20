// `toSorted()` preserves element type `string` so `.at(0).includes` injects only `es.string.includes`.
const arr: string[] = ['a', 'b', 'c'];
arr.toSorted().at(0)?.includes('a');
