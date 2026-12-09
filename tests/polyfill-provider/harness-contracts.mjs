// A parser leg that makes no assertion must not count as a passing scenario.
import { createChecker, mergeScenarioSources, parseProgram } from './harness.mjs';

const { check, checkDeep, throwsWith, finish } = createChecker('harness-contracts');
checkDeep('scenario source merge keeps the earliest suite owner per dialect and code', mergeScenarioSources([
  { order: 5, seq: 0, dialect: 'ts', code: 'let x: number;', suite: 'later' },
  { order: 1, seq: 1, dialect: 'ts', code: 'let x: number;', suite: 'earlier-second' },
  { order: 1, seq: 0, dialect: 'ts', code: 'let x: number;', suite: 'earlier-first' },
  { order: 3, seq: 0, dialect: 'tsx', code: 'let x: number;', suite: 'other-dialect' },
]).map(row => `${ row.dialect }:${ row.suite }`), ['ts:earlier-first', 'tsx:other-dialect']);
throwsWith('malformed output cannot look like an empty prologue', () => parseProgram('broken.js', 'const = ;'), 'broken.js:');
const typedScript = parseProgram('test.tsx', 'var n: number = 1; var view = <section />;', { sourceType: 'script' });
check('typed JSX script retains both statements', typedScript.body.length, 2);
check('typed JSX keeps its script goal', typedScript.sourceType, 'script');
const originalEcho = globalThis.echo;
const lines = [];
globalThis.echo = (...parts) => lines.push(parts);
try {
  const empty = createChecker('empty-canary');
  throwsWith('an empty suite fails', () => empty.finish(), '1 failed');
  const oneLeg = createChecker('missing-leg-canary');
  oneLeg.runBoth('parser coverage', 'const x = 1;', adapter => {
    if (adapter.name === 'babel') oneLeg.check('babel assertion', true, true);
  });
  throwsWith('one silent parser leg fails', () => oneLeg.finish(), '1 failed');
  const both = createChecker('two-leg-control');
  both.runBoth('parser coverage', 'const x = 1;', adapter => both.check(adapter.name, true, true));
  both.finish();
} finally {
  globalThis.echo = originalEcho;
}
check('the negative controls produced diagnostics', lines.length > 0, true);
finish();
