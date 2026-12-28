import { Base, CheckBase, PatternBase, ReplacingBase, handed, replaceRead } from './helpers/static-method-instance-reader.js';
import { testUnlessDetectLowered } from './helpers/test-unless-detect-lowered.js';

QUnit.test('static method callers: the constructor calls it through new.target', assert => {
  class C {
    constructor() {
      this.items = new.target.read(false);
    }
    static read(fromArray) {
      return (fromArray ? Array : Iterator).from([1]);
    }
  }
  assert.deepEqual(C.read(true), [1]);
  assert.same(new C().items.next().value, 1);
});

QUnit.test('static method callers: an ancestor from another module calls it through the instance', assert => {
  class C extends Base {
    static read(fromArray) {
      return (fromArray ? Array : Iterator).from([1]);
    }
  }
  new C();
  assert.deepEqual(C.read(true), [1]);
  assert.same(handed.pop().next().value, 1);
});

QUnit.test('static method callers: a parameter pattern keeps the argument of an unseen caller', assert => {
  class C extends PatternBase {
    static read({ from }) {
      return from([1]);
    }
  }
  new C();
  assert.deepEqual(C.read(Array), [1]);
  assert.same(handed.pop(), 1);
});

QUnit.test('static method callers: a parameter default names the constructor an unseen caller replaces', assert => {
  class C extends PatternBase {
    static read({ from } = Array) {
      return from([1]);
    }
  }
  new C();
  assert.deepEqual([C.read(Array), C.read()], [[1], [1]]);
  assert.same(handed.pop(), 1);
});

// The lowered pattern reads the static off whatever argument arrives, and Node 22 has no native `Error.isError`.
testUnlessDetectLowered('static method callers: visible callers pass two constructors beside an unseen caller', assert => {
  class C extends CheckBase {
    static read({ isError }, value) {
      return isError(value);
    }
  }
  new C();
  assert.deepEqual([C.read(TypeError, new TypeError('x')), C.read(Error, 1)], [true, false]);
  assert.same(handed.pop(), 7);
});

QUnit.test('static method callers: a generator keeps its argument beside a call through new.target', assert => {
  class C {
    constructor() {
      this.count = new.target.count?.();
    }
    static * read({ from }) {
      yield from([1]);
    }
  }
  new C();
  assert.deepEqual([...C.read(Array)], [[1]]);
});

QUnit.test('static method callers: a function expression ancestor calls it through new.target', assert => {
  let items;
  const Local = function () {
    items = new.target.read(false);
  };
  class C extends Local {
    static read(fromArray) {
      return (fromArray ? Array : Iterator).from([1]);
    }
  }
  new C();
  assert.deepEqual(C.read(true), [1]);
  assert.same(items.next().value, 1);
});

QUnit.test('static method callers: the constructor reads a computed key of the instance in a logical assignment', assert => {
  let items;
  class C {
    constructor(key) {
      const Target = this[key] ??= Array;
      items = Target.read(false);
    }
    static read(fromArray) {
      return (fromArray ? Array : Iterator).from([1]);
    }
  }
  new C('constructor');
  assert.deepEqual(C.read(true), [1]);
  assert.same(items.next().value, 1);
});

QUnit.test('static method callers: a visible caller passes a constructor without the static', assert => {
  class C extends ReplacingBase {
    static read({ from }) {
      return from ? from([1]) : [];
    }
  }
  new C();
  assert.deepEqual([C.read(Array), C.read(Object)], [[true], [false]]);
});

QUnit.test('static method callers: a method reading a computed key keeps the argument of a generator', assert => {
  class C {
    size = 2;
    get(key) {
      return this[key];
    }
    static * list({ from }) {
      yield from([1]);
    }
  }
  const item = new C();
  assert.same(item.get('size'), 2);
  assert.deepEqual([...C.list(Array)], [[1]]);
});

QUnit.test('static method callers: a function reading new.target stays a plain method of an object literal', assert => {
  const read = function () {
    return new.target;
  };
  const holder = {
    read,
    list: Array,
    run(constructor) {
      return constructor.from([1]);
    },
  };
  assert.same(holder.read(), undefined);
  assert.deepEqual(holder.run(holder.list), [1]);
});

QUnit.test('static method callers: an accessor hands the instance to a function that replaces the method', assert => {
  class C {
    get self() {
      return this;
    }
    static read({ from }, list = from([1])) {
      return list;
    }
  }
  replaceRead(new C().self);
  assert.deepEqual(C.read(Array), [true]);
});

QUnit.test('static method callers: construction that runs no member keeps the visible caller', assert => {
  class Fluent {
    constructor(count) {
      this.count = count;
    }
    add() {
      return this;
    }
    static last(fromEnd) {
      return [1, 2][fromEnd ? 'at' : 'slice'](-1);
    }
  }
  const Plain = function () {
    this.ready = true;
  };
  class Child extends Plain {
    static last(fromEnd) {
      return [3, 4][fromEnd ? 'at' : 'slice'](-1);
    }
  }
  class Keyed {
    constructor(options) {
      for (const key in options) this[key] = options[key];
    }
    static last(fromEnd) {
      return [5, 6][fromEnd ? 'at' : 'slice'](-1);
    }
  }
  class Probed {
    constructor() {
      this.ready = Boolean(new.target.helper);
    }
    static helper() { /* empty */ }
    static last(fromEnd) {
      return [7, 8][fromEnd ? 'at' : 'slice'](-1);
    }
  }
  class Unnamed {
    constructor() {
      new.target.helper();
    }
    static helper() { /* empty */ }
    static ''(fromEnd) {
      return [9, 10][fromEnd ? 'at' : 'slice'](-1);
    }
  }
  new Fluent(1);
  new Child();
  new Keyed({ size: 1 });
  new Probed();
  new Unnamed();
  assert.deepEqual([Fluent.last(true), Child.last(true), Keyed.last(true), Probed.last(true), Unnamed[''](true)], [2, 4, 6, 8, 10]);
});

QUnit.test('static method callers: a visible call hands the constructor through an alias, a box or a selection', assert => {
  const Ctor = Array;
  const box = { ctor: Array };
  const shim = false;
  class C extends ReplacingBase {
    static list(source) {
      return source.from([1]);
    }
  }
  new C();
  assert.deepEqual([C.list(Ctor), C.list(box.ctor), C.list(shim ? { from: () => [9] } : Array)], [[1], [1], [1]]);
});

QUnit.test('static method callers: a realm parameter is read by a constant key behind an effect', assert => {
  let runs = 0;
  class C extends ReplacingBase {
    static list(realm) {
      const key = 'Array';
      return realm[(runs++, key)].from([1]);
    }
  }
  new C();
  assert.deepEqual([C.list(globalThis), runs], [[1], 1]);
});

QUnit.test('static method callers: the constructor comes from an inherited field', assert => {
  class Parent {
    static source = Array;
  }
  class Child extends Parent { /* empty */ }
  class C extends ReplacingBase {
    static list(source) {
      return source.from([1]);
    }
  }
  new C();
  assert.deepEqual(C.list(Child.source), [1]);
});
