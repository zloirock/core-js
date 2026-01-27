// @types: proposals/regexp-dotall-flag
// @types: proposals/regexp-named-groups
'use strict';
var $ = require('../internals/export');
var exec = require('../internals/regexp-exec');
var isCallable = require('../internals/is-callable');
var getInternalState = require('../internals/internal-state').get;

var current = /./.exec;

var FORCED = current !== exec && !(isCallable(current) && getInternalState(current).patchedRegExpExec);

// `RegExp.prototype.exec` method
// https://tc39.es/ecma262/#sec-regexp.prototype.exec
// do not overwrite a compatible core-js wrapper installed after `internals/regexp-exec` was cached
$({ target: 'RegExp', proto: true, forced: FORCED }, {
  exec: exec,
});
