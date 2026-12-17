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

testUnlessDetectLowered('a nested iterator supplies the method and the next value', assert => {
  // The source-order suite checks the binding between yields. Babel's ES5
  // lowering collects both values before assigning either binding.
  let steps = 0;
  const box = { rows: [[7], 0] };
  let method, tail;
  box.rows[Symbol.iterator] = function * () {
    yield { at: () => 99 };
    steps++;
    yield 1;
  };
  ({ rows: [{ at: method }, tail] } = box);
  assert.same(method.call([7], 0), 99);
  assert.same(tail, 1);
  assert.same(steps, 1);
});

testUnlessDetectLowered('destructuring: a synchronous pattern ignores the asynchronous iterator', assert => {
  const row = [[7], 0];
  row[Symbol.asyncIterator] = () => { throw new Error('Unexpected async iteration'); };
  let method, tail;
  ({ w: [{ at: method }, tail] } = { w: row });
  assert.same(method.call([7], 0), 7);
  assert.same(tail, 0);
});

testUnlessDetectLowered('destructuring: an assignment returns the array but reads the yielded values', assert => {
  const row = ['abc', 0];
  row[Symbol.iterator] = function * () {
    yield 'xyz';
    yield [1];
  };
  let first, at, result;
  result = ([first, { at }] = row);
  assert.true(result === row);
  assert.same(first, 'xyz');
  assert.same(at.call([1], 0), 1);
});

testUnlessDetectLowered('destructuring: an array alias keeps the original iterator in an assignment', assert => {
  const row = ['abc', 0];
  const alias = row;
  row[Symbol.iterator] = function * () {
    yield 'xyz';
    yield [1];
  };
  let first, at, result;
  result = ([first, { at }] = alias);
  assert.true(result === row);
  assert.same(first, 'xyz');
  assert.same(at.call([1], 0), 1);
});
