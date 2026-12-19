// Both calls run before the loop initializer reads Array.from.
// Exclude Array from rest and keep from in scope after lowering.
declare const a: () => void;
declare const b: () => void;
for (const { Array: { from }, ...rest } = (a(), b(), globalThis); false; ) {
  console.log(from, rest);
}
