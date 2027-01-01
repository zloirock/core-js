QUnit.test('a callback replaces the method that produces the next receiver', assert => {
  function format(change) {
    const keys = Object.keys({ p: 1 });
    change(keys);
    return keys.slice(0, 3).at(0);
  }
  function patch(keys) {
    keys.slice = () => 'xy';
  }
  assert.same(format(patch), 'x');
  assert.same(format(keys => keys.length), 'p');
});

QUnit.test('a callback installs a method under a computed key', assert => {
  function format(change) {
    const keys = Object.keys({ p: 1 });
    change(keys);
    return keys.join('/').at(0);
  }
  assert.same(format(keys => {
    const key = Object.keys({ join: 1 })[0];
    keys[key] = () => [7];
  }), 7);
});

QUnit.test('a callback replaces exec on a regular expression', assert => {
  function match(change) {
    const pattern = new RegExp('a');
    change(pattern);
    return pattern.exec('a').at(0);
  }
  assert.same(match(pattern => {
    pattern.exec = () => 'xy';
  }), 'x');
});
