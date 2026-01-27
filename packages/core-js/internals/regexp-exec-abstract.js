'use strict';
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var anObject = require('../internals/an-object');
var isCallable = require('../internals/is-callable');
var hasOwn = require('../internals/has-own-property');
var classof = require('../internals/classof-raw');
var getInternalState = require('../internals/internal-state').get;
var regexpExec = require('../internals/regexp-exec');

var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var $TypeError = TypeError;
var RegExpPrototype = RegExp.prototype;
var IS_PATCHED = !!getInternalState(regexpExec).patchedRegExpExec;
var indexOf = uncurryThis(''.indexOf);

var isSharedLegacyExec = function (exec, state) {
  if (!IS_PATCHED || !isCallable(exec)) return false;
  state = state || getInternalState(exec);
  return !state.patchedRegExpExec &&
    typeof state.source == 'string' &&
    indexOf(state.source, 'function exec(') !== -1 &&
    (getOwnPropertyDescriptor(RegExpPrototype, 'exec') || {}).value === exec;
};

// `RegExpExec` abstract operation
// https://tc39.es/ecma262/#sec-regexpexec
// when `stopOnGlobalNull` is truthy, returns `false` if our built-in `exec` exhausted a non-sticky search
var regExpExec = module.exports = function (R, S, stopOnGlobalNull) {
  // @dependency: es.regexp.exec
  var exec = R.exec;
  if (!isCallable(exec)) {
    if (classof(R) !== 'RegExp') throw new $TypeError('RegExp#exec called on incompatible receiver');
    exec = regexpExec;
  } else if (exec !== regexpExec && isSharedLegacyExec(exec) && !hasOwn(R, 'exec')) {
    // if an older core-js copy (>= 3.7.0, or without WeakMap) replaced `RegExp.prototype.exec`, run ours instead
    exec = regexpExec;
  }
  var internal = stopOnGlobalNull && getInternalState(exec).patchedRegExpExec;
  if (isCallable(internal)) return internal(R, S);
  var result = call(exec, R, S);
  if (result !== null) anObject(result);
  return result;
};

regExpExec.isSharedLegacyExec = isSharedLegacyExec;
