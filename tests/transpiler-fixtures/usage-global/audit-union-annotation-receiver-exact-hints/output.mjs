import "core-js/modules/es.array.at";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.includes";
// Union receiver hints stay exact: `number[] | string` emits array+string `.includes` (excluding
// Iterator), and `number[] | null` ignores the nullish arm to emit only `es.array.at`.
declare const r: number[] | string;
// @ts-expect-error a call on a union receiver tsc cannot type is the shape under test
r.includes('x');
declare const n: number[] | null;
n.at(0);