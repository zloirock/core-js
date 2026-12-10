import "core-js/modules/es.array.at";
import "core-js/modules/es.string.includes";
// Multi-segment qualified type-query `ReturnType<typeof X.inner.fn>` resolves `string[]`,
// narrowing `r.at(-1)` to `es.array.at` and `.includes('a')` strictly to `es.string.includes`.
declare const X: {
  inner: {
    fn(): string[];
  };
};
type R = ReturnType<typeof X.inner.fn>;
declare const r: R;
r.at(-1).includes('a');