import { restoreProperty } from '../../helpers/restore-property.cjs';
/* eslint-disable no-extend-native -- Mutation sources under test. */

// The descriptor restores the initial realm, including an absent method in the stripped run.
QUnit.test('mutated-statics: a primitive observes a named prototype patch', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(String.prototype, 'at');
  assert.same('abc'.at(0), 'a');
  String.prototype.at = function (index) {
    assert.same(this, 'abc');
    assert.same(index, 0);
    return 'bogus';
  };
  try {
    assert.same('abc'.at(0), 'bogus');
  } finally {
    restoreProperty(String.prototype, 'at', descriptor);
  }
});

QUnit.test('mutated-statics: primitive method extraction and optional calls read the installed method', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(String.prototype, 'at');
  const calls = [];
  try {
    String.prototype.at = null;
    assert.same('ab'?.at?.(calls.push('skipped')).trim(), undefined);
    String.prototype.at ||= function (index) {
      calls.push(this, index);
      return 'p';
    };
    const kept = String.prototype.at ??= () => 'unexpected';
    const { at } = 'ab';
    assert.same(kept, at);
    assert.same(at.call('ab', 1), 'p');
    assert.same('ab'.at?.(0).padStart(2, 'x'), 'xp');
    assert.deepEqual(calls, ['ab', 1, 'ab', 0]);
    String.prototype.at &&= () => 'updated';
    assert.same('ab'.at(0), 'updated');
  } finally {
    restoreProperty(String.prototype, 'at', descriptor);
  }
});

QUnit.test('mutated-statics: a nested default reads the patched primitive method once', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(String.prototype, 'at');
  let reads = 0;
  try {
    Object.defineProperty(String.prototype, 'at', {
      configurable: true,
      get() {
        reads++;
        assert.same(this, 'ab');
        return () => 'patched';
      },
    });
    const { a: { at } = 'ab' } = {};
    assert.same(at.call('ab', 0), 'patched');
    function retained({ at: method = () => 'fallback', 0: first, 0: again } = 'ab') {
      return [method.call('ab', 0), first, again];
    }
    assert.deepEqual(retained(), ['patched', 'a', 'a']);
    let suppliedReads = 0;
    assert.deepEqual(retained({
      0: 'x',
      get at() {
        suppliedReads++;
        return () => 'supplied';
      },
    }), ['supplied', 'x', 'x']);
    assert.same(suppliedReads, 1);
    assert.deepEqual(retained({ 0: 'z' }), ['fallback', 'z', 'z']);
    const text = 'ab';
    const spread = {};
    const { text: { at: method } } = { ...spread, text };
    assert.same(method.call(text, 0), 'patched');
    function fromSpread(value, source) {
      const { text: { at: read } } = { ...source, text: value };
      return read;
    }
    assert.same(fromSpread(text, spread).call(text, 0), 'patched');
    let assigned;
    ({ text: { at: assigned } } = { ...spread, text });
    assert.same(assigned.call(text, 0), 'patched');
    ({ 0: { at: assigned } } = [text]);
    assert.same(assigned.call(text, 0), 'patched');
    function readIf(enabled) {
      // eslint-disable-next-line no-var -- a lexical declaration cannot occupy a bodyless slot
      if (enabled) var { text: { at: read } } = { ...spread, text };
      return read;
    }
    assert.same(readIf(false), undefined);
    assert.same(readIf(true).call(text, 0), 'patched');
    const { nested: { at: selected = () => 'unexpected', 0: first, 0: again } = 'ab' } = {};
    assert.deepEqual([selected.call(text, 0), first, again], ['patched', 'a', 'a']);
    assert.same(reads, 8);
  } finally {
    restoreProperty(String.prototype, 'at', descriptor);
  }
});

QUnit.test('mutated-statics: a constructor identity guard reads a patched primitive on its other branch', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(String.prototype, 'matchAll');
  function read(string) {
    let receiver = Symbol;
    if (string) receiver = 'ab';
    return receiver.matchAll;
  }
  try {
    String.prototype.matchAll = () => 'patched';
    assert.same(read(true).call('ab', /a/g), 'patched');
    assert.same(read(false), Symbol.matchAll);
  } finally {
    restoreProperty(String.prototype, 'matchAll', descriptor);
  }
});
