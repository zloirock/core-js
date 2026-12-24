'use strict';
var call = require('../internals/function-call');
var isPrototypeOf = require('../internals/object-is-prototype-of');
var isThenable = require('../internals/is-thenable');

// `Await` of a callback result, non-thenables are used without waiting
module.exports = function (Promise, value, resolve, reject) {
  try {
    var then = isThenable(value);
    // own promises are awaited as is, wrapping would delay them
    if (then !== false) return Promise.resolve(isPrototypeOf(Promise.prototype, value) ? value : {
      // reading of `then` can start an operation, so it should not be repeated
      // eslint-disable-next-line unicorn/no-thenable -- required, `then` of the result is already read
      then: function ($resolve, $reject) {
        call(then, value, $resolve, $reject);
      }
    }).then(resolve, reject);
  } catch (error) { return reject(error); }
  resolve(value);
};
