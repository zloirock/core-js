'use strict';
var DESCRIPTORS = require('../internals/descriptors');
var internalObjectKeys = require('../internals/object-keys-internal');
var enumBugKeys = require('../internals/enum-bug-keys');

// `Object.keys` method
// https://tc39.es/ecma262/#sec-object.keys
// Without descriptors, hidden metadata keys are enumerable, so do not reuse a pre-existing
// `Object.keys` (for example from another `core-js` copy or a third-party shim) that cannot hide ours.
// eslint-disable-next-line es/no-object-keys -- safe
module.exports = (DESCRIPTORS && Object.keys) || function keys(O) {
  return internalObjectKeys(O, enumBugKeys);
};
