QUnit.test('an installed call property selects its own result', assert => {
  function run(override) {
    function f() { return Object; }
    if (override) f.call = () => ({ groupBy() { return this.value; }, value: 84 });
    const result = f.call(null);
    const groups = result.groupBy('a', String);
    return typeof groups === 'number' ? groups : groups.a[0];
  }
  assert.same(run(false), 'a');
  assert.same(run(true), 84);
});
