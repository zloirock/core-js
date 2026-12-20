// Inline spread `[2]` overrides the string default `'ab'`, narrowing to Array (`es.array.at`, no `es.string.at`).
function dfl(a = 'ab') { return a; }
const viaDefaultOverridden = dfl(...[[2]]);
viaDefaultOverridden.findLast(Boolean);
viaDefaultOverridden.at(0);
export { viaDefaultOverridden };
