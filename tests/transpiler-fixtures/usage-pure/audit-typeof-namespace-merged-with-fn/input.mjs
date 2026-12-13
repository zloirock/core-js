// Declaration-merged `function fn` + `namespace fn` resolves `ReturnType<typeof fn.inner>`
// to Array (`_atMaybeArray`) on a declared binding without initializer masking.
declare function fn(): string;
declare namespace fn {
  function inner(): number[];
}
declare const r: ReturnType<typeof fn.inner>;
r.at(0);
