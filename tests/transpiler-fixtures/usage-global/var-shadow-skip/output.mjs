require("core-js/modules/es.array.at");
require("core-js/modules/es.string.at");
// Local Array and Promise bindings shadow the globals. The at read on the local prototype still needs generic
// instance-method coverage.
var Array = require('./array');
var Promise = require('./promise');
Array.from(x);
new Promise(fn);
Array.prototype.at.call(y, -1);