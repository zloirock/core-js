QUnit.test('a compound write beside a pattern keeps the resulting string', assert => {
  function append(text) {
    let source = '';
    const { parse } = JSON,
          data = source += text;
    return [source.at(-1), parse(data)];
  }
  assert.deepEqual(append('21'), ['1', 21]);
});

QUnit.test('a captured write beside a pattern invalidates a string guard', assert => {
  let source = 'abc';
  function swap() {
    const { parse } = JSON,
          list = source = [7, 2];
    return parse(list[1]);
  }
  if (typeof source === 'string') {
    assert.same(swap(), 2);
    assert.same(source.at(0), 7);
  }
});

QUnit.test('an ordinary assignment can be overwritten by a moved closure write', assert => {
  let source;
  function swap() {
    const { parse } = JSON,
          list = source = [7, 2];
    return parse(list[1]);
  }
  source = 'abc';
  assert.same(swap(), 2);
  assert.same(source.at(0), 7);
});

QUnit.test('two moved writes stay ordered by the call to the writer', assert => {
  let source;
  const writer = {
    swap() {
      const { parse } = JSON,
            list = source = [7, 2];
      return parse(list[1]);
    },
  };
  const { parse } = JSON,
        text = source = '123';
  assert.same(parse(text), 123);
  assert.same(writer.swap(), 2);
  assert.same(source.at(0), 7);
});

QUnit.test('an instance field can overwrite a moved assignment', assert => {
  let source;
  class Replace {
    items = (source = [7, 2]);
  }
  const { parse } = JSON,
        text = source = '123';
  assert.same(parse(text), 123);
  assert.same(new Replace().items[1], 2);
  assert.same(source.at(0), 7);
});

QUnit.test('a conditional write can follow a string assignment in the same call', assert => {
  function read(skip) {
    let source = [1];
    (function (stop) {
      source = 'abc';
      if (stop) return;
      const { parse } = JSON,
            list = source = [7, 2];
      return parse(list[1]);
    })(skip);
    return source.at(0);
  }
  assert.same(read(true), 'a');
  assert.same(read(false), 7);
});

QUnit.test('reading the component of a class can run an instance field', assert => {
  let source;
  class View {
    items = (source = [7, 2]);
    static get Component() {
      const view = new this();
      return () => view.items[1];
    }
  }
  function createElement(Component) {
    return Component();
  }
  source = 'abc';
  assert.same(createElement(View.Component), 2);
  assert.same(source.at(0), 7);
});

// Babel's ES5 transform rejects the inner name even in a deferred read. The runtime
// suite in mutated-receiver-reads-runtime.mjs exercises that spelling before lowering.
QUnit.test('a class captured by its outer binding in a computed key can escape to a renderer', assert => {
  let source;
  let make;
  const { parse } = JSON,
        Component = class View {
          items = (source = [7]);
          clone() { return View; }
          [(make = () => createElement(Component), 'key')]() {}
        };
  function createElement(type) {
    return { type };
  }
  source = 'abc';
  const Rendered = make().type;
  assert.same(new Rendered().items[0], 7);
  assert.same(source.at(0), 7);
  assert.same(parse('1'), 1);
});

QUnit.test('an inherited setter can run an instance field on a static write', assert => {
  let source;
  class Base {
    static set value(item) {
      assert.same(new this().items[0], item);
    }
  }
  const { parse } = JSON,
        View = class extends Base {
          items = (source = [7]);
        };
  source = 'abc';
  View.label = 1;
  assert.same(source.at(0), 'a');
  View.value = parse('7');
  assert.same(source.at(0), 7);
});
