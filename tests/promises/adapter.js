'use strict';
delete globalThis.Promise;

const pkg = process.argv.includes('--pure') ? 'core-js-pure' : 'core-js';

// eslint-disable-next-line import/no-dynamic-require -- dynamic
const Promise = require(`../../packages/${ pkg }/es/promise`);
const assert = process.getBuiltinModule('node:assert/strict');

// The conformance suites leave some rejected promises unhandled.
process.on('unhandledRejection', () => { /* empty */ });

module.exports = {
  deferred() {
    const deferred = {};
    deferred.promise = new Promise((resolve, reject) => {
      deferred.resolve = resolve;
      deferred.reject = reject;
    });
    return deferred;
  },
  resolved(value) {
    return Promise.resolve(value);
  },
  rejected(reason) {
    return Promise.reject(reason);
  },
  defineGlobalPromise() {
    globalThis.Promise = Promise;
    globalThis.assert = assert;
  },
  removeGlobalPromise() {
    delete globalThis.Promise;
  },
};
