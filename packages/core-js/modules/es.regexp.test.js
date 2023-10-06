'use strict';
// TODO: Remove from `core-js@4` since it's moved to entry points
require('../modules/es.regexp.exec');
var $ = require('../internals/export');
var anObject = require('../internals/an-object');
var toString = require('../internals/to-string');
var regExpExec = require('../internals/regexp-exec-abstract');
var UNSUPPORTED_DOT_ALL = require('../internals/regexp-unsupported-dot-all');

var DELEGATES_TO_EXEC = function () {
  var execCalled = false;
  var re = /[ac]/;
  re.exec = function () {
    execCalled = true;
    return /./.exec.apply(this, arguments);
  };
  return re.test('abc') === true && execCalled;
}();

// `RegExp.prototype.test` method
// https://tc39.es/ecma262/#sec-regexp.prototype.test
$({ target: 'RegExp', proto: true, forced: !DELEGATES_TO_EXEC || UNSUPPORTED_DOT_ALL }, {
  test: function test(S) {
    return regExpExec(anObject(this), toString(S)) !== null;
  },
});
