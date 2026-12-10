import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import createWarn from '../../packages/core-js-service/internals/infrastructure/warn.js';

// one message per condition, however many times it is hit - `script-tag` and the adapter run on
// every request, so anything else prints into every response
const reported = [];
const warn = createWarn(message => reported.push(message));

strictEqual(warn('csp-hashes-only', 'the page CSP allows no nonce'), true, 'the first warning is emitted');
strictEqual(warn('csp-hashes-only', 'the page CSP allows no nonce'), false, 'a repeated warning is suppressed');
strictEqual(warn('csp-hashes-only', 'a different message, same condition'), false, 'warning deduplication uses the condition');
strictEqual(warn('response-compressed', 'the response arrived compressed'), true, 'a different condition emits a warning');

deepStrictEqual(reported, [
  '[core-js] the page CSP allows no nonce',
  '[core-js] the response arrived compressed',
], 'emitted warnings include the core-js prefix');

// two services do not share the record of what has been reported: installing the middleware twice
// would otherwise leave the second one silent
const reportedAgain = [];
const second = createWarn(message => reportedAgain.push(message));

strictEqual(second('csp-hashes-only', 'the page CSP allows no nonce'), true, 'each service tracks its own conditions');
strictEqual(reportedAgain.length, 1, 'the second service emits the warning once');
