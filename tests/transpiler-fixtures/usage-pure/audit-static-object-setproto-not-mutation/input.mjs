// Changing Array's prototype leaves its own from and of statics intact. Both calls still select their pure
// entries.
Object.setPrototypeOf(Array, Object);
Array.from([1, 2, 3]);
Array.of(4, 5);
