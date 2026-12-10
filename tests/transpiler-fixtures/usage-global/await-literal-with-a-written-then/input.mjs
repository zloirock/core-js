// Writing `Object.prototype.then` turns awaited literals into thenables: `viaRecord` injects no
// `es.array.of`, while `viaList` still conservatively brings in `es.promise.with-resolvers`
// alongside array-pattern `es.array.from` (the pure twin keeps both reads native).
Object.prototype.then = function (done) {
  delete Object.prototype.then;
  done({ a: Set });
};
const record = () => ({ a: Array });
const list = () => [Promise];
export async function viaRecord() {
  const { a: A } = await record();
  return A.of(1);
}
export async function viaList() {
  const [P] = await list();
  return P.withResolvers();
}
