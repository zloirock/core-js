// A `Reflect.apply` call before the function declaration supplies `[Array]`; an empty object default
// ensures `es.array.from` comes strictly from the supplied `Reflect.apply` argument.
export const result = Reflect.apply(read, null, [Array])([7]);
function read({ from } = {}) { return from; }
