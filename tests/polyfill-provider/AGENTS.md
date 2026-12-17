# polyfill-provider tests

Test shared decisions through both parsers with `harness.mjs` (Babel with `@babel/traverse`, oxc with `estree-toolkit`). Fixtures check what the emitters print.

## Running

- Use the Node range in `tests/AGENTS.md`. Both parsers come from the root workspace.
- Run `npm run build-types` before `npm run test-polyfill-provider`. The latter runs all suites, checks recorded scenarios and TypeScript fixtures with `tsc`, and accepts no suite filter.
- For a focused check with dependencies installed, use the same working directory as the runner, for example `(cd tests/polyfill-provider && node --import zx/globals harness-contracts.mjs)`. Some suites resolve fixture paths from there. This omits the full TypeScript checks.
- Register new suites in `SUITES` in `index.mjs`. The runner rejects duplicates and unlisted suites. For escape analysis, extend the relevant `holder-*` domain from the fixture corpus and keep both walks in agreement.

## Rules

- A new decision in the provider needs its suite here, not only a fixture: a fixture locks one printed result, while these lock the decision for every shape and both parsers
- When a provider decision needs a runtime oracle, compare native execution with both emitters. Existing cases include JSX tag bindings and TDZ in guarded destructuring. The e2e and differential suites also cover executable JS and TS through the full transform
- Add a scenario through the harness rather than against one parser, or it silently stops being cross-parser
- Assert a resolved type through `type.primitive` and `type.constructor`. A field the type does not carry reads `undefined`, the comparison passes, and the case proves nothing
- The harness runs both parsers. Babel normally records parentheses on the enclosed node, while oxc preserves a `ParenthesizedExpression`. Exercise both shapes when the decision depends on a wrapper. `tests/babel-plugin/parser-dialect-equivalence.mjs` also compares both Babel parser modes through the emitter
- Before measuring the type model over a corpus, or drawing a conclusion from such a measurement: `agents/type-model-corpus.md`
- A source carrying TS syntax passes `tsc` or says why it does not, and `tsc-validity.mjs` holds two corpora to that: every source the harness recorded, and every TypeScript input of the transpiler fixtures. Its header states the context a source is checked in and the two allowances
  - Deliberate invalidity is marked by a `// @ts-expect-error <why>` line above the rejected line, through `expectError(why)` in a generated row; a suite whose TS syntax only wraps dynamic JavaScript gives its reason in `createChecker(name, { tsc })`. A source whose claim needs module semantics writes `export {}`
  - A source a suite hands to an emitter or to a parser of its own in a TS dialect is recorded by `scenarioSource` at that call
  - Ground truth for a type-resolution decision is `tsc` itself - mutual assignability, `Eq<A, B>` - never the other emitter and never a fixture, since both emitters read THIS resolver and a shared bias prints identically on both
- Set `configFile: false` and `babelrc: false` on every `@babel/core` call. Otherwise the working directory can select a config that changes only the Babel side.
