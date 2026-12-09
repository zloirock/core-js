// In usage-global, the file-wide mutation summary sees the later `globalThis.Array` write and
// widens `.at(-1)` conservatively (`es.array.at` + `es.string.at`); the pure twin keeps array narrowing.
const from = Array.from;
export const result = from(input).at(-1);
if (flag) globalThis.Array = other;
