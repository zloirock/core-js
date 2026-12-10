// Rest stops pairing with the outer source while retaining the inner `= Array` default (`es.array.of`,
// unmasked by array-pattern syntax's `es.array.from`).
const read = (...[{ inner: { of } = Array } = {}]) => of;
