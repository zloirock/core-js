// Two optional proxy-global static calls in one array literal each inject their own polyfill (`Array.of`, `Object.fromEntries`).
export const twoClaimsOneStatement = [globalThis.window?.self.Array.of(1), globalThis.window?.self.Object.fromEntries([])];
