import { deepEqual, equal } from 'node:assert/strict';
import { evaluate } from '../evaluate.mjs';

{
  const result = evaluate({
    done: true,
    failed: 0,
    total: 2,
    failures: [{ test: 'leaky', message: 'late failure of leaky' }],
  });
  equal(result.passed, false, 'reports an assertion logged after QUnit has finished as a failure #1');
  equal(result.summary, '1 of 2 assertions failed', 'reports an assertion logged after QUnit has finished as a failure #2');
  deepEqual(result.details, ['    leaky: late failure of leaky'], 'reports an assertion logged after QUnit has finished as a failure #3');
}

equal(evaluate({ done: true, failed: 2, total: 10, failures: [] }).passed, false, 'reports regular failures and rejects a page that ran no assertions #1');
deepEqual(evaluate({ done: true, failed: 0, total: 0, failures: [] }), {
  passed: false,
  summary: 'no assertions ran',
  details: [],
}, 'reports regular failures and rejects a page that ran no assertions #2');
equal(evaluate({ done: true, failed: 0, total: 10, failures: [] }).passed, true, 'reports regular failures and rejects a page that ran no assertions #3');

deepEqual(evaluate({
  done: true,
  failed: 3,
  total: 10,
  failures: [{ module: 'Promise', test: 'then', message: 'first line\nsecond line', expected: '[\n  1\n]', actual: 'undefined' }],
}), {
  passed: false,
  summary: '3 of 10 assertions failed',
  details: [
    '    Promise > then: first line\n    second line',
    '      expected: [\n        1\n      ]\n      actual: undefined',
    '    and 2 more',
  ],
}, 'formats failures with the module, expected and actual values and the number of unlisted ones');
// the failure count of an earlier QUnit done stays on the page while a late test runs
deepEqual(evaluate({
  done: false,
  failed: 3,
  total: 10,
  failures: [{ test: 'then', message: 'failure' }],
}).details, ['    then: failure'], 'does not count unlisted failures of a run that has not ended');
deepEqual(evaluate({ done: true, failed: 0, total: 10, failures: [] }, value => `<${ value }>`), {
  passed: true,
  summary: '<10> assertions passed',
  details: [],
}, 'highlights the number of passed assertions and lists no failures');

echo(chalk.green('Sauce Labs results evaluation tested'));
