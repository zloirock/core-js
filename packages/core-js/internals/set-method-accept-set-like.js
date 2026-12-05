'use strict';
var getBuiltIn = require('../internals/get-built-in');

var createSetLike = function (size) {
  return {
    size: size,
    has: function () {
      return false;
    },
    keys: function () {
      return {
        next: function () {
          return { done: true };
        }
      };
    }
  };
};

var createSetLikeWithHugeSize = function (size) {
  return {
    size: size,
    has: function () {
      return true;
    },
    keys: function () {
      throw new Error('e');
    }
  };
};

// a method using `keys` of a set-like object calls it without arguments and throws on a primitive result of its `next`
// WebKit ~ Safari 26.2 - 26.6 and Bun 1.2.23 - 1.3.11 accept a primitive result of `keys().next()`
// https://bugs.webkit.org/show_bug.cgi?id=309961
// WebKit ~ Safari < 18.4 and Bun < 1.1.31 pass an argument to `keys`
// https://bugs.webkit.org/show_bug.cgi?id=280952
var keysProtocolIsCorrect = function (Set, name) {
  var keysArguments = -1;
  var nextCalls = 0;
  try {
    new Set([1])[name]({
      size: 0,
      has: function () {
        return false;
      },
      keys: function () {
        keysArguments = arguments.length;
        return {
          next: function () {
            return nextCalls++ ? { done: true } : 1;
          }
        };
      }
    });
  } catch (error) {
    return !keysArguments && nextCalls === 1;
  }
  return false;
};

module.exports = function (name, callback) {
  var Set = getBuiltIn('Set');
  try {
    new Set()[name](createSetLike(0));
    try {
      // late spec change, early WebKit ~ Safari 17 implementation does not pass it
      // https://github.com/tc39/proposal-set-methods/pull/88
      // also covered engines with
      // https://bugs.webkit.org/show_bug.cgi?id=272679
      new Set()[name](createSetLike(-1));
      return false;
    } catch (error2) {
      // `isSubsetOf` does not use `keys`
      if (name !== 'isSubsetOf' && !keysProtocolIsCorrect(Set, name)) return false;
      if (!callback) return true;
      // V8 ~ Chrome < 128 and NodeJS < 22.10 convert an infinite size of a set-like object to int32
      // https://issues.chromium.org/issues/351332634
      // V8 ~ Chrome < 130 and NodeJS < 24.0 convert a finite size of a set-like object to int32
      // https://issues.chromium.org/issues/365705851
      try {
        new Set()[name](createSetLikeWithHugeSize(-Infinity));
        return false;
      } catch (error) {
        var set = new Set([1, 2]);
        // 2 ** 32, converted to 0 like `Infinity` in V8 ~ Chrome < 128
        return callback(set[name](createSetLikeWithHugeSize(4294967296)));
      }
    }
  } catch (error) {
    return false;
  }
};
