// Effectful computed key beside `of` and `fromAsync` keeps both statics observable independently
// of array-pattern syntax's `es.array.from`.
function read([{ of, fromAsync, [(effect(), "key")]: other } = Array]) {
  return [of(4), fromAsync([9]), other];
}
read([void 0]);
