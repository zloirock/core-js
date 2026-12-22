// A parser leg that makes no assertion must not count as a passing scenario.
import { createChecker, mergeScenarioSources, parseProgram, scenarioOrigin, scenarioSource, scenarioSources, stackFrames } from './harness.mjs';

const { check, checkDeep, throwsWith, finish } = createChecker('harness-contracts');
checkDeep('scenario source merge preserves distinct suite owners and deduplicates within each suite', mergeScenarioSources([
  { order: 5, seq: 0, dialect: 'ts', code: 'let x: number;', suite: 'later', label: 'later-0' },
  { order: 1, seq: 1, dialect: 'ts', code: 'let x: number;', suite: 'earlier', label: 'earlier-second' },
  { order: 1, seq: 0, dialect: 'ts', code: 'let x: number;', suite: 'earlier', label: 'earlier-first' },
  { order: 3, seq: 0, dialect: 'tsx', code: 'let x: number;', suite: 'other-dialect', label: 'tsx-0' },
]).map(row => `${ row.dialect }:${ row.suite }:${ row.label }`), [
  'ts:earlier:earlier-first',
  'tsx:other-dialect:tsx-0',
  'ts:later:later-0',
]);
const parenthesizedOrigin = scenarioOrigin({
  suite: null,
  site: { stack: `Error: scenario source\n    at fn (${ import.meta.url }:42:7)\n` },
});
checkDeep('scenarioOrigin resolves the registered suite file', parenthesizedOrigin, {
  suite: 'harness-contracts',
  where: 'harness-contracts.mjs:42',
});
const bareParenFile = 'file:///work%20(beta)/tests/polyfill-provider/one.mjs';
checkDeep('stackFrames preserves closing parentheses inside checkout paths', stackFrames(
  `Error: scenario source\n    at fn (${ bareParenFile }:99:3)\n    at ${ bareParenFile }:12:4\n`,
), [
  { url: bareParenFile, line: '99' },
  { url: bareParenFile, line: '12' },
]);
const beforeScenarioCount = scenarioSources.length;
const sharedScenario = 'const sharedScenarioOwnerContract: number = 1;';
scenarioSource(sharedScenario, { suite: 'harness-contracts' });
scenarioSource(sharedScenario, { suite: 'harness-contracts' });
scenarioSource(sharedScenario, { suite: 'harness-contracts-peer' });
checkDeep(
  'scenarioSource keeps distinct suite owners and deduplicates repeats within one suite',
  scenarioSources.slice(beforeScenarioCount).map(row => row.suite),
  ['harness-contracts', 'harness-contracts-peer'],
);
throwsWith('malformed output cannot look like an empty prologue', () => parseProgram('broken.js', 'const = ;'), 'broken.js:');
throwsWith('a recovered declaration still has an error', () => parseProgram('bad.mjs', 'const x;'), 'bad.mjs:');
check('complete declaration', parseProgram('good.mjs', 'const x = 1;').body.length, 1);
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
const output = lines.map(parts => parts.join(' ')).join('\n');
check('the empty-suite failure was logged', /FAIL\b.+empty-canary/u.test(output), true);
check('the silent-leg failure was logged', /FAIL\b.+(?:missing-leg-canary|parser coverage)/u.test(output), true);
finish();
