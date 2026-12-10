// Inner multi-prop variant: two polyfilled inner props (`from`, `of`) share one outer prop and
// one side-effecting sequence receiver. Both resolve into a single mirrored literal inside the
// sequence `(sideEffect(), { Array: { from: _Array$from, of: _Array$of } })`, keeping
// `sideEffect()` evaluated once.
let sideEffectCount = 0;
const sideEffect = () => sideEffectCount++;
const { Array: { from, of } } = (sideEffect(), globalThis);
