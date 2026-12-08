// Babel's array fast path can discard an own iterator before post-only detection.
// Keep these source-order checks active in every leg that sees the original pattern.

import { testUnlessDetectLowered } from './helpers/test-unless-detect-lowered.js';

testUnlessDetectLowered('destructuring: a keyed array iterator serves its yielded receiver before the next value', assert => {
  const events = [];
  const first = [];
  Object.defineProperty(first, 'at', {
    get() {
      events.push('get:at');
      return function () { return 10 + this[this.length - 1]; };
    },
  });
  const row = [[], 0];
  let step = 0;
  row[Symbol.iterator] = function () {
    return {
      next() {
        const index = step++;
        events.push(`next:${ index }`);
        return index === 0 ? { value: first } : {
          get value() {
            events.push('get:tail');
            return 9;
          },
        };
      },
      return() {
        events.push('return');
        return {};
      },
    };
  };
  const { w: [{ at: method }, tail] } = { w: row };
  assert.same(method.call([1, 2], -1), 12);
  assert.same(tail, 9);
  assert.deepEqual(events, ['next:0', 'get:at', 'next:1', 'get:tail', 'return']);
});

testUnlessDetectLowered('destructuring: a keyed array iterator can yield a different instance family', assert => {
  const events = [];
  const row = [[], 0];
  row[Symbol.iterator] = function * () {
    yield 'abc';
    events.push('tail');
    yield 9;
  };
  const { w: [{ at: method }, tail] } = { w: row };
  assert.same(method.call('abc', -1), 'c');
  assert.same(method.call([21, 34], 0), '2');
  assert.same(tail, 9);
  assert.deepEqual(events, ['tail']);
});

testUnlessDetectLowered('destructuring: an abrupt first instance claim closes the keyed array iterator', assert => {
  const events = [];
  const row = [[], 0];
  row[Symbol.iterator] = function () {
    return {
      next() {
        events.push('next');
        return { value: null };
      },
      return() {
        events.push('return');
        return {};
      },
    };
  };
  assert.throws(() => {
    const { w: [{ at: method }, tail] } = { w: row };
    return [method, tail];
  }, TypeError);
  assert.deepEqual(events, ['next', 'return']);
});
