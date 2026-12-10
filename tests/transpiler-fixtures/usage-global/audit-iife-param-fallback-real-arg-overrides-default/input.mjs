// A classifiable call argument (`Int8Array`) overrides the `{ from }` default binding so
// `es.typed-array.from` is injected without `es.array.from` (the syntactic `Set` reference in the
// default expression still brings in `es.set.*`).
const cond = Math.random() > 0.5;
(function ({ from } = cond ? Array : Set) {
  from([1, 2, 3]);
})(Int8Array);
