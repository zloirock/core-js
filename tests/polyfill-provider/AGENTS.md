# polyfill-provider tests

Unit tests for `@core-js/polyfill-provider`, the layer both plugins share. Everything here tests decisions, not printed output - what the emitters do with those decisions is covered by the fixtures.

## Target environment

Node `^22.18.0 || >=24.11.0`, on the root dependencies - both parsers come from the workspace, and the `package.json` here declares only `typescript`, for the `tsc` gate, which also reads the built `@core-js/types` - `npm run build-types` comes first. Run with `npm run test-polyfill-provider`; `index.mjs` imports every suite in this directory and each throws on failure, so a failure surfaces as a load-time error, and the gate runs once all of them have finished.

## How the suites are built

`harness.mjs` normalizes the two parsers - Babel with `@babel/traverse`, oxc with `estree-toolkit` - behind one adapter shape, so a scenario written once runs through both. That is the point of the suite: a decision that differs between parsers is a regression, whichever side is wrong.

Beyond the per-area suites there are the `holder-*` ones, around the escape analysis. That analysis answers one question - can anything outside reach this object and write to it - through two independent walks, and the equivalence suite checks that both walks agree. The rest widen a single axis of that question into its whole domain: the syntactic positions a value can sit in, the callee slots it can be handed to, the channels a receiver body can leak through. They exist because those walks are hand-written case lists whose failure mode is silence - a case nobody enumerated falls through to the default and nothing complains - and the domain is taken from this project's own fixture corpus rather than from a parser's node table.

## Rules

- A new decision in the provider needs its suite here, not only a fixture: a fixture locks one printed result, while these lock the decision for every shape and both parsers
- When a provider decision needs a runtime oracle, compare native execution with both emitters. Existing cases include JSX tag bindings and TDZ in guarded destructuring. The e2e and differential suites also cover executable JS and TS through the full transform
- Add a scenario through the harness rather than against one parser, or it silently stops being cross-parser
- Assert a resolved type through `type.primitive` and `type.constructor`. A field the type does not carry reads `undefined`, the comparison passes, and the case proves nothing
- When adding to the escape analysis, extend the domain suite of the axis you touched too - otherwise the new case is tested only where someone remembered it
- The harness runs both parsers. Babel normally records parentheses on the enclosed node, while oxc preserves a `ParenthesizedExpression`. Exercise both shapes when the decision depends on a wrapper. `tests/babel-plugin/parser-dialect-equivalence.mjs` also compares both Babel parser modes through the emitter
- Before measuring the type model over a corpus, or drawing a conclusion from such a measurement: `agents/type-model-corpus.md`
- A source carrying TS syntax passes `tsc` or says why it does not, and `tsc-validity.mjs` holds two corpora to that: every source the harness recorded, and every TypeScript input of the transpiler fixtures. Its header states the context a source is checked in and the two allowances
  - Deliberate invalidity is marked by a `// @ts-expect-error <why>` line above the rejected line, through `expectError(why)` in a generated row; a suite whose TS syntax only wraps dynamic JavaScript gives its reason in `createChecker(name, { tsc })`. A source whose claim needs module semantics writes `export {}`
  - A source a suite hands to an emitter or to a parser of its own in a TS dialect is recorded by `scenarioSource` at that call
  - Ground truth for a type-resolution decision is `tsc` itself - mutual assignability, `Eq<A, B>` - never the other emitter and never a fixture, since both emitters read THIS resolver and a shared bias prints identically on both
- Every `@babel/core` call here pins `configFile: false` and `babelrc: false`. The oxc leg has no config lookup of its own, so an ambient config lowers ONE side and the comparison stops being about the two walkers; the repository root carries such a config, and whether this suite finds it depends on the launcher's cwd alone - the same file answered `250 passed, 0 failed` from one directory and `222 passed, 28 failed` from the other, with the green half green for the wrong reason. A cwd is not an argument, so nothing here may read one
