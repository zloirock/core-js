import { deepStrictEqual, strictEqual } from 'node:assert/strict';
import createWarn from '../../packages/core-js-service/internals/infrastructure/warn.js';

// Repeated requests must not repeat the same warning.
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

// Each service tracks its own warnings.
const reportedAgain = [];
const second = createWarn(message => reportedAgain.push(message));

strictEqual(second('csp-hashes-only', 'the page CSP allows no nonce'), true, 'each service tracks its own conditions');
strictEqual(reportedAgain.length, 1, 'the second service emits the warning once');
