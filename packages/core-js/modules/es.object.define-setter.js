// @types: annex-b/object-prototype-accessor-methods
'use strict';
var defineAccessor = require('../internals/object-define-accessor');

// `Object.prototype.__defineSetter__` method
// https://tc39.es/ecma262/#sec-object.prototype.__defineSetter__
defineAccessor(true);
