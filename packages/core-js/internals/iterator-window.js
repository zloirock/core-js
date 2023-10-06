'use strict';
var anObject = require('../internals/an-object');
var call = require('../internals/function-call');
var createIteratorProxy = require('../internals/iterator-create-proxy');
var createIterResultObject = require('../internals/create-iter-result-object');
var getIteratorDirect = require('../internals/get-iterator-direct');
var iteratorClose = require('../internals/iterator-close');
var chunkSizeValidation = require('../internals/iterator-chunk-size-validation');
var arraySliceSimple = require('../internals/array-slice-simple');
var V8_VERSION = require('../internals/environment-v8-version');
var uncurryThis = require('../internals/function-uncurry-this');

var $TypeError = TypeError;
var push = uncurryThis([].push);
var nativeSlice = uncurryThis([].slice);
// V8 < 3.30 can lose elements through inherited setters.
var ASSIGNS_ELEMENTS = V8_VERSION && V8_VERSION < 40;
var ALLOW_PARTIAL = 'allow-partial';

var IteratorProxy = createIteratorProxy(function () {
  var slice = ASSIGNS_ELEMENTS ? arraySliceSimple : nativeSlice;
  var iterator = this.iterator;
  var next = this.next;
  var buffer = this.buffer;
  var windowSize = this.windowSize;
  var allowPartial = this.allowPartial;
  var result, done;
  while (true) {
    result = anObject(call(next, iterator));
    done = this.done = !!result.done;
    if (allowPartial && done && buffer.length && buffer.length < windowSize) return createIterResultObject(slice(buffer), false);
    if (done) return createIterResultObject(undefined, true);

    if (buffer.length === windowSize) this.buffer = buffer = slice(buffer, 1);
    push(buffer, result.value);
    if (buffer.length === windowSize) return createIterResultObject(slice(buffer), false);
  }
}, false, true);

// `Iterator.prototype.windows` and obsolete `Iterator.prototype.sliding` methods
// https://tc39.es/ecma262/#sec-iterator.prototype.windows
module.exports = function (O, windowSize, undersized) {
  anObject(O);
  chunkSizeValidation(windowSize, O);
  if (undersized !== undefined && undersized !== 'only-full' && undersized !== ALLOW_PARTIAL) {
    return iteratorClose(O, 'throw', new $TypeError('Incorrect `undersized` argument'));
  }
  return new IteratorProxy(getIteratorDirect(O), {
    windowSize: windowSize,
    buffer: [],
    allowPartial: undersized === ALLOW_PARTIAL,
  });
};
