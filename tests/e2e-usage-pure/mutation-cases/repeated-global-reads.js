import { withTemporaryProperty } from '../../helpers/restore-property.cjs';

QUnit.test('a loop test reads the ponyfill until the body replaces the global', assert => {
  function Shim() { /* empty */ }
  withTemporaryProperty(globalThis, 'Promise', undefined, () => {
    const reads = [];
    while (reads.push(Promise) < 2) {
      globalThis.Promise = Shim;
    }
    assert.same(typeof reads[0].resolve, 'function');
    assert.same(reads[1], Shim);
  });
});

QUnit.test('a skipped or throwing store leaves the ponyfill available on re-entry', assert => {
  const broken = {};
  function fail() { throw new Error('store failed'); }
  withTemporaryProperty(globalThis, 'Map', broken, () => {
    function read(install) {
      const { Map: captured } = globalThis;
      const current = [Map, globalThis.Map, captured];
      if (install) globalThis.Map = install();
      return current;
    }
    const first = read();
    assert.same(typeof first[0], 'function');
    assert.same(first[1], first[0]);
    assert.same(first[2], first[0]);
    assert.throws(() => read(fail), /store failed/);
    const beforeStore = read(() => undefined);
    assert.same(beforeStore[0], first[0]);
    assert.same(beforeStore[1], first[0]);
    assert.deepEqual(read(), [undefined, undefined, undefined]);
  });
});
