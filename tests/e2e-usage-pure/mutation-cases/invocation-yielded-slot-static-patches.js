import { restoreProperty } from '../../helpers/restore-property.cjs';
import { testUnlessDetectLowered } from '../helpers/test-unless-detect-lowered.js';

// A static patched THROUGH a slot of the container an invocation yields - an inline callee filling
// the slot from a parameter, a `new`, a destructured slot of a `new` or of an `await` - is the static
// itself, so later reads keep the patched native. Every test patches a static of its own so
// one test's write-tracking flag does not cover a sibling test
/* eslint-disable es/no-async-functions -- safe */
function patched() { return 'PATCHED'; }

QUnit.test('mutation call channel: a slot an inline callee fills from a parameter', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'from');
  try {
    const w = (x => [x, 0])(Array);
    w[0].from = patched;
    assert.same(Array.from([1]), 'PATCHED');
  } finally {
    restoreProperty(Array, 'from', descriptor);
  }
});

QUnit.test('mutation call channel: a slot of the container a constructor returns', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Array, 'of');
  function Make() { return [Array, 0]; }
  try {
    const w = new Make();
    w[0].of = patched;
    assert.same(Array.of(1), 'PATCHED');
  } finally {
    restoreProperty(Array, 'of', descriptor);
  }
});

// a standalone POST pass detects on lowered text, where a destructure and an `await` are helper calls
// the census cannot see through
testUnlessDetectLowered('mutation call channel: a destructured slot of a constructor call', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'entries');
  function Make() { return [Object, 0]; }
  try {
    const [O] = new Make();
    O.entries = patched;
    assert.same(Object.entries({}), 'PATCHED');
  } finally {
    restoreProperty(Object, 'entries', descriptor);
  }
});

testUnlessDetectLowered('mutation call channel: a destructured slot of an awaited call', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'values');
  function make() { return [Object, 0]; }
  return (async () => {
    try {
      const [O] = await make();
      O.values = patched;
      assert.same(Object.values({}), 'PATCHED');
    } finally {
      restoreProperty(Object, 'values', descriptor);
    }
  })();
});
