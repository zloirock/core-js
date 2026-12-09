// In usage-global, the file-wide mutation summary sees the later `globalThis.atob` write and
// widens `.at(-1)` conservatively (`es.array.at` + `es.string.at`); the pure twin keeps string narrowing.
export const result = atob(input).at(-1);
if (flag) globalThis.atob = other;
