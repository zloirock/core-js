// Outer nested-proxy destructure rewrites to a mirrored literal while its sibling initializer
// contains an ArrayPattern-wrapped `[{ Array: { of } }] = [globalThis]`, which stays native
// under the literal-wrapper policy (only substituting `_globalThis`).
const { Array: { from } } = globalThis,
      val = (function () {
        const [{ Array: { of } }] = [globalThis];
        return of;
      })();
export { from, val };
