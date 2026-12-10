// A proxy navigation whose value is stored keeps the guard required by that value. Its constructor, static or instance
// continuation belongs inside the guarded branch.
let outer, inner;
// kept TWICE: the inner write holds the bare root, so the outer one carries the navigation
export const doublyKept = (outer = (inner = globalThis).window?.self)?.Array.of(3);
export { outer };
export { inner };
