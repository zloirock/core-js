// Nested instance claims in assignment patterns drop the host when fully consumed.
// A sibling keeps the host, a rest stays native, an array wrapper keeps an elided
// literal residual and reads the realm prototype directly, and a computed key stays live.
declare const userNs: {
  Array: {
    prototype: number[];
  };
};
let dropped, kept, sibling, wrapped, computed, other, z;
({ Array: { prototype: { copyWithin: dropped } } } = globalThis);
({ Array: { prototype: { flat: kept } } } = userNs);
// @ts-expect-error a realm member the lib does not declare stands for any global the user adds
({ Array: { prototype: { at: sibling } }, z } = globalThis);
let rest;
({ Array: { prototype: { fill: other } }, ...rest } = globalThis);
[{ Array: { prototype: { flatMap: wrapped } } }] = [globalThis];
({ Array: { prototype: { [(effect(), 'includes')]: computed } } } = globalThis);
export { dropped, kept, sibling, other, rest, wrapped, computed, z };
