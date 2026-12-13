// A static claim inside a realm key or sequence remains live when a for initializer keeps its source receiver.
let a;
let out3;
for (const { iterator } = globalThis[(a = Array.of(2), 'self')].Symbol; !out3;) {
  out3 = typeof iterator;
}
export const r3 = [out3, a.length];
let q;
let out4;
for (const { from } = (q = Object.entries({ k: 1 }), Array); !out4;) {
  out4 = typeof from;
}
export const r4 = [out4, q.length];
