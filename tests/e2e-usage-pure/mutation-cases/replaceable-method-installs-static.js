import { restoreProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a replaced method leaves the polyfill available until the original installs a static', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(Object, 'groupBy');
  function swap() { this.put = () => 0; }
  function read(replace) {
    const writer = {
      put(C) { Object.defineProperty(C, 'groupBy', { configurable: true, value() { return this === C ? 17 : 0; } }); },
      swap,
    };
    if (replace) writer.swap();
    writer.put(globalThis.Object);
    const groups = Object.groupBy([3], String);
    return typeof groups === 'number' ? groups : groups['3'][0];
  }
  try {
    assert.same(read(true), 3);
    assert.same(read(false), 17);
  } finally {
    restoreProperty(Object, 'groupBy', descriptor);
  }
});
