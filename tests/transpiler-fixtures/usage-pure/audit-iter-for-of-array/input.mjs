// Non-emission lock: `for (const x of arr)` on a known array literal stays raw in pure mode;
// iterator dispatch is intentionally not auto-emitted for `for-of`.
const arr = [1, 2, 3];
for (const x of arr) {}
