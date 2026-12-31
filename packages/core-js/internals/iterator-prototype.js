'use strict';
var isCallable = require('../internals/is-callable');
var defineBuiltIn = require('../internals/define-built-in');
var wellKnownSymbol = require('../internals/well-known-symbol');
var IS_PURE = require('../internals/is-pure');

var getPrototypeOf = Object.getPrototypeOf;
var ITERATOR = wellKnownSymbol('iterator');

// `%IteratorPrototype%` object
// https://tc39.es/ecma262/#sec-%iterator.prototype%-object
var IteratorPrototype, method, arrayIterator, candidate;

// Another copy may have installed only one of these methods.
var methods = ['keys', ITERATOR, 'entries'];
var test = {};
for (var i = 0; i < methods.length; i++) try {
  method = [][methods[i]];
  if (!isCallable(method)) continue;
  arrayIterator = method.call([]);
  // Safari 8 has buggy iterators w/o `next`
  if (!('next' in arrayIterator)) continue;
  candidate = getPrototypeOf(getPrototypeOf(arrayIterator));
  // A generator wrapper would yield %GeneratorPrototype% here.
  if (!candidate || candidate === Object.prototype || 'next' in candidate) continue;
  // FF44- legacy iterators case
  if (candidate[ITERATOR].call(test) === test) {
    IteratorPrototype = candidate;
    break;
  }
} catch (error) { /* empty */ }

if (!IteratorPrototype) IteratorPrototype = {};
else if (IS_PURE) IteratorPrototype = Object.create(IteratorPrototype);

// `%IteratorPrototype%[@@iterator]()` method
// https://tc39.es/ecma262/#sec-iterator.prototype-%symbol.iterator%
if (!isCallable(IteratorPrototype[ITERATOR])) {
  defineBuiltIn(IteratorPrototype, ITERATOR, function () {
    return this;
  });
}

module.exports = IteratorPrototype;
