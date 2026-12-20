// @types: proposals/accessible-object-hasownproperty
'use strict';
var $ = require('../internals/export');
var hasOwn = require('../internals/has-own-property');
var fails = require('../internals/fails');

// Rhino 1.7.15-1.9.3 rejects primitive receivers
var FORCED = fails(function () {
  // eslint-disable-next-line es/no-object-hasown -- required for testing
  return !Object.hasOwn('a', 0);
});

// `Object.hasOwn` method
// https://tc39.es/ecma262/#sec-object.hasown
$({ target: 'Object', stat: true, forced: FORCED }, {
  hasOwn: hasOwn,
});
