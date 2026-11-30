QUnit.test('a method installed on a local replacement leaves Object.groupBy available', assert => {
  const box = { C: Object };
  const local = {};
  box.C = local;
  box.C.groupBy = () => 13;
  assert.same(Object.groupBy([3], Boolean).true[0], 3);
  assert.same(local.groupBy(), 13);
});

QUnit.test('a function returned by a factory replaces the method on its call receiver', assert => {
  const writer = {
    put(C) { C.groupBy = () => 7; },
    swap: (function () {
      return function () { this.put = () => 0; };
    })(),
  };
  writer.swap();
  assert.same(writer.put(Object), 0);
  assert.same(Object.groupBy([3], String)['3'][0], 3);
});
