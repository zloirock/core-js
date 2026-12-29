QUnit.test('the first inherited call precedes a constructor write beside a pattern', assert => {
  class Bag extends Array {
    constructor(...items) {
      super(...items);
      const { parse } = JSON,
            installed = Bag.of = () => parse('31');
      assert.same(installed(), 31);
    }
  }
  assert.same(Bag.of(6)[0], 6);
  assert.same(Bag.of(6), 31);
});
