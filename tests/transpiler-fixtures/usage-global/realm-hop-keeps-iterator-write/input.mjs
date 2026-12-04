// The nested pattern assigns the iterator member to box.iterator and retains its default. Usage-global loads
// Symbol.iterator and its dependencies.
export const box = {};
({ globalThis: { Array: { prototype: { [Symbol.iterator]: box.iterator = null } } } } = globalThis);
