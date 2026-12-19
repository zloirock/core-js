// @types: annex-b/object-prototype-accessor-methods
'use strict';
var lookupAccessor = require('../internals/object-lookup-accessor');

// `Object.prototype.__lookupSetter__` method
// https://tc39.es/ecma262/#sec-object.prototype.__lookupSetter__
lookupAccessor(true);
