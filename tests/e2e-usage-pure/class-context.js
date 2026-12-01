QUnit.test('class: polyfill in constructor', assert => {
  class Collection {
    constructor(items) {
      this.items = Array.from(items);
    }
    has(item) {
      return this.items.includes(item);
    }
  }
  const c = new Collection([1, 2, 3]);
  assert.true(c.has(2));
  assert.false(c.has(4));
});

QUnit.test('class: polyfill in method', assert => {
  class Processor {
    process(arr) {
      return arr.filter(x => x > 0).map(x => x * 2);
    }
  }
  assert.deepEqual(new Processor().process([-1, 2, -3, 4]), [4, 8]);
});

QUnit.test('class: static method using polyfill', assert => {
  class Utils {
    static merge(...objects) {
      return Object.assign({}, ...objects);
    }
    describe() {
      return 'utils';
    }
  }
  assert.deepEqual(Utils.merge({ a: 1 }, { b: 2 }), { a: 1, b: 2 });
  assert.same(new Utils().describe(), 'utils');
});

QUnit.test('class: polyfill with inheritance', assert => {
  class Base {
    transform(arr) {
      return arr.toSorted();
    }
  }
  class Child extends Base {
    transform(arr) {
      return super.transform(arr).toReversed();
    }
  }
  assert.deepEqual(new Child().transform([2, 1, 3]), [3, 2, 1]);
});

QUnit.test('class: super.from in extends Array', assert => {
  class MyArray extends Array {
    static create(src) {
      return super.from(src);
    }
  }
  assert.deepEqual(MyArray.create([1, 2, 3]), [1, 2, 3]);
});

QUnit.test('class: computed own static member shadows this.<name>', assert => {
  const k = 'from';
  class C extends Array {
    static [k] = () => 'own';
    static run() {
      return this.from([1, 2, 3]);
    }
  }
  // `static [k]` (k === 'from') overrides the inherited Array.from, so this.from is the OWN member.
  // a polyfill that rewrote this.from to Array.from would return [1, 2, 3] instead of 'own'
  assert.same(C.run(), 'own');
});

QUnit.test('class: super.resolve in extends Promise', assert => {
  class MyPromise extends Promise {
    static resolveDouble(v) {
      return super.resolve(v * 2);
    }
  }
  return MyPromise.resolveDouble(21).then(v => {
    assert.same(v, 42);
  });
});

// super.resolve / super.from in extends - covered by fixture tests only,
// @babel/transform-classes races with core-js plugin in bundled context

// --- Advanced class patterns ---

QUnit.test('class: mixin factory producing class with polyfilled methods', assert => {
  function Sorted(Base) {
    return class extends Base {
      asSorted() { return this.items.toSorted(); }
      asReversed() { return this.items.toReversed(); }
    };
  }
  class Basket {
    constructor(items) { this.items = Array.from(items); }
  }
  class SortedBasket extends Sorted(Basket) {}
  // Set dedupes [3,1,4,1,5] -> {3,1,4,5}; Array.from preserves insertion order
  // eslint-disable-next-line unicorn/no-duplicate-set-values -- testing
  const b = new SortedBasket(new Set([3, 1, 4, 1, 5]));
  assert.deepEqual(b.asSorted(), [1, 3, 4, 5]);
  assert.deepEqual(b.asReversed(), [5, 4, 1, 3]);
});

QUnit.test('class: WeakMap-encapsulated polyfill in method', assert => {
  const cartItems = new WeakMap();
  class Cart {
    constructor(xs) { cartItems.set(this, Array.from(xs)); }
    withTax(rate) { return cartItems.get(this).map(p => p * (1 + rate)); }
    total(rate) { return this.withTax(rate).reduce((a, b) => a + b, 0); }
  }
  assert.same(new Cart([10, 20, 30]).total(0.1), 66);
});

QUnit.test('class: Set as instance prop, queried via public API', assert => {
  class UniqueTracker {
    constructor() { this.seen = new Set(); }
    add(x) {
      if (this.seen.has(x)) return false;
      this.seen.add(x);
      return true;
    }
    currentSize() { return this.seen.size; }
  }
  const t = new UniqueTracker();
  assert.true(t.add(1));
  assert.true(t.add(2));
  assert.false(t.add(1));
  assert.same(t.currentSize(), 2);
});

QUnit.test('class: Map init with Object.entries transform', assert => {
  class Config {
    constructor() { this.store = new Map(Object.entries({ a: 1, b: 2, c: 3 })); }
    get(k) { return this.store.get(k); }
    keys() { return Array.from(this.store.keys()).toSorted(); }
  }
  const c = new Config();
  assert.same(c.get('b'), 2);
  assert.deepEqual(c.keys(), ['a', 'b', 'c']);
});

QUnit.test('class: static method chain through polyfill helpers', assert => {
  class Stats {
    static dedupe(xs) { return Array.from(new Set(xs)); }
    static summary(xs) {
      const unique = Stats.dedupe(xs);
      return { count: unique.length, first: unique.at(0), last: unique.at(-1) };
    }
    instanceHook() { return Stats.dedupe([1, 1, 2]); }
  }
  assert.deepEqual(Stats.summary([3, 1, 2, 1, 3, 4]), { count: 4, first: 3, last: 4 });
  assert.deepEqual(new Stats().instanceHook(), [1, 2]);
});

QUnit.test('class: post-declaration static property assigned via polyfilled Set', assert => {
  class Registry {
    describe() { return 'registry'; }
    static has(name) { return Registry.instances.has(name); }
  }
  Registry.instances = new Set(Array.from({ length: 3 }, (_, i) => `inst-${ i }`));
  assert.true(Registry.has('inst-1'));
  assert.false(Registry.has('inst-5'));
  assert.same(new Registry().describe(), 'registry');
});

QUnit.test('class: post-declaration Map property pre-populated after class', assert => {
  class Translator {
    static translate(word) { return Translator.table.get(word) ?? word; }
    instanceRef() { return Translator.translate('hi'); }
  }
  Translator.table = new Map([['hi', 'hola'], ['bye', 'adios'], ['yes', 'si']]);
  assert.same(Translator.translate('hi'), 'hola');
  assert.same(Translator.translate('unknown'), 'unknown');
  assert.same(new Translator().instanceRef(), 'hola');
});

QUnit.test('class: sorted / reversed derived via polyfilled methods', assert => {
  class SortedList {
    constructor(xs) { this.items = Array.from(xs); }
    sorted() { return this.items.toSorted(); }
    reversed() { return this.items.toReversed(); }
  }
  const l = new SortedList([3, 1, 2]);
  assert.deepEqual(l.sorted(), [1, 2, 3]);
  assert.deepEqual(l.reversed(), [2, 1, 3]);
});

QUnit.test('class: setter-style API round-trip through Set/toSorted', assert => {
  class Bag {
    constructor() { this.itemsStore = []; }
    setItems(xs) { this.itemsStore = Array.from(new Set(xs)).toSorted(); }
    getItems() { return this.itemsStore; }
  }
  const b = new Bag();
  b.setItems([3, 1, 2, 1, 3]);
  assert.deepEqual(b.getItems(), [1, 2, 3]);
});

QUnit.test('class: child uses super method returning polyfill-built Array', assert => {
  class Base {
    protected() { return Array.from(new Set([1, 2, 3])).toSorted(); }
  }
  class Child extends Base {
    doubled() { return this.protected().map(x => x * 2); }
  }
  assert.deepEqual(new Child().doubled(), [2, 4, 6]);
});

QUnit.test('class: post-declaration static tags survive extends chain', assert => {
  class Base {
    kind() { return 'base'; }
    static first() { return Base.tags.at(0); }
  }
  // eslint-disable-next-line unicorn/no-duplicate-set-values -- testing
  Base.tags = Array.from(new Set(['x', 'y', 'z', 'y']));
  class Child extends Base {}
  assert.same(Child.first(), 'x');
  assert.same(Child.tags.length, 3);
  assert.same(new Child().kind(), 'base');
});

// optional super-method call must invoke the inherited method with `this === instance`, not
// `this === undefined` - the inherited method reads `this`, so a lost receiver would throw
QUnit.test('class: optional super-method call preserves this', assert => {
  class Base {
    data;
    getArr() { return this.data; }
  }
  class C extends Base {
    constructor() {
      super();
      this.data = [1, 2, 3];
    }
    m() { return super.getArr?.().at(0); }
  }
  assert.same(new C().m(), 1);
});

// non-poly STATIC-context super method (`super.custom`, the parent's own static - no polyfill) with
// >=2 trailing instance polys must combine into one guard like an instance super, calling the
// inherited static with `this === subclass constructor`. (was unplugin-only: the chain bailed to
// overlapping standalone transforms and crashed at compose time)
QUnit.test('class: non-poly static super + trailing instance polys combines', assert => {
  class Base {
    seed = [10, 20, 30];
    static custom() { return [10, 20, 30]; }
  }
  class C extends Base {
    static build() { return super.custom?.().map(x => x * 2).at(-1); }
  }
  assert.same(C.build(), 60);
  assert.deepEqual(new Base().seed, [10, 20, 30]);
  // optional short-circuit: a nullish super method skips the whole trailing chain
  class D extends Base {
    static build() { return super.missing?.().map(x => x).at(-1); }
  }
  assert.same(D.build(), undefined);
});

// `this.X?.()` in a static method of a subclass of Array is an inherited-static read: the
// polyfilled static is always defined, so the optional call deoptimizes to the injected
// static with `this` as receiver, and the TRAILING instance polys wrap its result. live
// oracle for the chain-combine handoff - a combine that keeps the raw method-GET drops the
// static injection (undefined on engines without native `Array.from`)
QUnit.test('class: optional inherited static with two trailing instance polyfills', assert => {
  class C extends Array {
    static make() {
      return this.from?.([[1], [2]]).flat().at(-1);
    }
  }
  assert.same(C.make(), 2);
});

// an OWN static shadowing the inherited name must keep dispatching to the user's method
// through the optional call - the polyfill machinery owns only the trailing instance methods
QUnit.test('class: optional call of own static shadowing an inherited name', assert => {
  class C extends Array {
    static from(x) {
      return [9].concat(x);
    }
    static make() {
      return this.from?.([1, 2]).flat().at(0);
    }
  }
  assert.same(C.make(), 9);
});

// an SE-prefixed computed key folding to an inherited static deopts the optional call: the
// key effect must run EXACTLY once ahead of the injected static (the overlapping-rewrite shape
// this locks against ran it twice and emitted unparsable output)
QUnit.test('class: SE-computed-key optional inherited static runs the key effect once', assert => {
  let effects = 0;
  class C extends Array {
    static make() {
      // eslint-disable-next-line @stylistic/no-extra-parens -- the parenthesized SE-prefixed key IS the case under test
      return this[(effects++, 'from')]?.([[1], [2]]).flat().at(-1);
    }
  }
  assert.same(C.make(), 2);
  assert.same(effects, 1);
});

// an OWN static shadowing the inherited name keeps the optional guard, so native short-circuit
// semantics survive a rebound `this`: the detached call must yield undefined, not throw on the
// missing method (the deopted shape called it unconditionally)
QUnit.test('class: shadowed inherited static keeps short-circuit under rebound this', assert => {
  class C extends Array {
    static from(x) {
      return [9, ...x];
    }
    static make() {
      return this.from?.([1, 2]).flat().at(0);
    }
  }
  assert.same(C.make(), 9);
  const detached = C.make;
  assert.same(detached.call({}), undefined);
});

// a method slot is writable: once `this.<m> = ...` installs a foreign function, the declared
// body's return type stops describing what a call yields. narrowing off that body picks an
// Array-specific helper, which delegates to a native String method the target may not have -
// the generic helper carries the string polyfill instead
QUnit.test('class: reassigned method slot keeps the generic dispatch', assert => {
  class Instance {
    rows() {
      return [1, 2];
    }
    swap() {
      this.rows = () => 'text';
    }
    read() {
      return this.rows().at(0);
    }
  }
  const inst = new Instance();
  assert.same(inst.read(), 1);
  inst.swap();
  assert.same(inst.read(), 't');
});

// the same slot on the STATIC side, written through the class binding rather than `this`
QUnit.test('class: static method slot written via the class binding stays generic', assert => {
  class Static {
    static list() {
      return [5, 6];
    }
    static swap() {
      Static.list = () => 'text';
    }
    static read() {
      return Static.list().at(1);
    }
    tag() {
      return 'instance';
    }
  }
  assert.same(new Static().tag(), 'instance');
  assert.same(Static.read(), 6);
  Static.swap();
  assert.same(Static.read(), 'e');
});

// the base alias is written ONCE, unconditionally, before the class captures it: that write is the
// only value `extends` can observe, so the super static polyfills off the written constructor (a
// conditional write leaves the base ambiguous and native)
QUnit.test('class: super static off a base alias overwritten before the class', assert => {
  // eslint-disable-next-line no-useless-assignment -- the dead init is the shape under test: the write before the class wins
  let base = Object;
  base = Array;
  class Alias extends base {
    static go() {
      return super.from('ab');
    }
  }
  assert.deepEqual(Alias.go(), ['a', 'b']);
  // eslint-disable-next-line no-useless-assignment -- the dead init is the shape under test: the write before the class wins
  let box = { B: Object };
  box = { B: Array };
  class Boxed extends box.B {
    static go() {
      return super.of(1, 2);
    }
  }
  assert.deepEqual(Boxed.go(), [1, 2]);
});

// a static read off the SUBCLASS NAME lands on the base's own surface, through a binding no
// reaching-value walk connects back to the base - so a base spelled through a container hop owes
// its statics exactly as a bare one does, or the read answers undefined where every engine with
// the constructor answers the member
QUnit.test('class: inherited static off a subclass whose base is a container hop', assert => {
  function parity(value) {
    return value % 2 ? 'odd' : 'even';
  }
  const box = { Base: Map };
  class Hopped extends box.Base {}
  assert.deepEqual(Hopped.groupBy([1, 2, 3], parity).get('odd'), [1, 3]);
  const nested = { inner: { Base: Map } };
  class Deeper extends nested.inner.Base {}
  assert.deepEqual(Deeper.groupBy([4, 5], parity).get('even'), [4]);
  const alias = box;
  class Aliased extends alias.Base {}
  assert.deepEqual(Aliased.groupBy([6, 7], parity).get('odd'), [7]);
});

// a class expression bound to a name resolves its own static field through the source parens
// between the declarator and the class; the anonymous form answers like the named one
QUnit.test('class: static field read through a wrapped class expression binding', assert => {
  /* eslint-disable unicorn/no-static-only-class, @stylistic/no-extra-parens -- the wrapped static-only class expression is the shape under test */
  const wrapped = (class Y { static list = [2]; });
  const anonymous = class { static list = [4]; };
  /* eslint-enable unicorn/no-static-only-class, @stylistic/no-extra-parens -- end of the class expressions under test */
  assert.same(wrapped.list.at(0), 2);
  assert.same(anonymous.list.at(0), 4);
});

/* eslint-disable unicorn/no-static-only-class, no-lone-blocks -- the class slots and nested blocks are the source shapes under test */
QUnit.test('class keys precede static field initializers', assert => {
  let key = 'from';
  class Keyed {
    static ran = (key = 'of', 1);
    static [Array[key]([1, 2]).length] = 'field';
  }
  assert.same(Keyed[2], 'field', 'the key reads from before the initializer writes of');
  assert.same(Keyed.ran, 1);
  assert.same(key, 'of');
});

QUnit.test('class method keys and immediate key calls precede static writes', assert => {
  let method = 'from';
  class Methods {
    static ran = (method = 'of', 1);
    static [Array[method]([1, 2]).length]() { return 'method'; }
  }
  assert.same(Methods[2](), 'method');

  let immediate = 'from';
  class Immediate {
    static ran = (immediate = 'of', 1);
    static [(() => Array[immediate]([1, 2]).length)()] = 'immediate';
  }
  assert.same(Immediate[2], 'immediate');
});

QUnit.test('nested branch blocks preserve assignment and conditional overwrite order', assert => {
  function read(flag, overwrite) {
    let value = 'before';
    if (flag) {
      { { value = [1, 2]; } }
      if (overwrite) value = 'abc';
      return value.includes('ab');
    }
    return value.at(0);
  }
  assert.false(read(true, false));
  assert.true(read(true, true), 'the conditional tail write keeps the string alternative');
  assert.same(read(false, false), 'b', 'a sibling branch sees the original value');
});

QUnit.test('opposite branch writes leave the local string at its read', assert => {
  function read(flag) {
    let value = 'abc';
    if (flag) {
      // eslint-disable-next-line no-useless-assignment -- the unreachable write must not affect the sibling read
      { value = [1, 2]; }
      throw 0;
    // eslint-disable-next-line unicorn/no-useless-else -- preserve the opposite arms under test
    } else return value.includes('ab');
  }
  assert.true(read(false));
  let caught;
  try {
    read(true);
  } catch (error) {
    caught = error;
  }
  assert.same(caught, 0, 'the other branch still throws its original value');
});

QUnit.test('opposite branches preserve loop-carried and closure-carried values', assert => {
  let carried = 'ab';
  let loopResult;
  let freshResult;
  for (let i = 0; i < 2; i++) {
    let fresh = 'ab';
    if (!i) {
      carried = ['a', 'b'];
      // eslint-disable-next-line no-useless-assignment -- this write must not carry into the next fresh binding
      fresh = ['a', 'b'];
    } else {
      loopResult = carried.includes('a,b');
      freshResult = fresh.includes('ab');
    }
  }
  assert.false(loopResult, 'a previous iteration can run the other arm');
  assert.true(freshResult, 'a block binding starts afresh on each iteration');

  let value = 'ab';
  function read(flag) {
    if (flag) value = ['a', 'b'];
    else return value.includes('a,b');
  }
  read(true);
  assert.false(read(false), 'a previous invocation can run the other arm');
});

QUnit.test('each fresh loop binding is read before its own class initializer', assert => {
  for (let i = 0; i < 2; i++) {
    let key = 'from';
    class Keyed {
      static ran = (key = 'of', 1);
      static [Array[key]([1, 2]).length] = i;
    }
    assert.same(Keyed[2], i, 'the next iteration creates a new binding');
    assert.same(key, 'of');
  }
});
/* eslint-enable unicorn/no-static-only-class, no-lone-blocks -- end of the source forms above */

// a static block and a later static field read a static DATA field of their own class through the
// class name: the class-scope binding is initialized before any static element runs, and the field
// before the reader has evaluated
QUnit.test('class context: a static block and a static field read an earlier static field', assert => {
  let fromBlock;
  class Holder {
    static M = Map;
    static {
      fromBlock = Holder.M.groupBy;
    }
    static G = Holder.M.groupBy;
  }
  assert.same(typeof fromBlock, 'function');
  assert.same(typeof Holder.G, 'function');
  assert.same(fromBlock, Holder.G);
});

// a class EXPRESSION binds its inner name inside its own body: a static read through that name takes
// its polyfill in a static block, a method and a field, whatever outer binding holds the class
QUnit.test('class context: a class expression reads its own statics through its inner name', assert => {
  let fromBlock;
  const Outer = class Inner {
    static P = Promise;
    static {
      fromBlock = Inner.P.withResolvers;
    }

    static attempt() {
      return Inner.P.try;
    }

    static I = Iterator;
    static concat = Inner.I.concat;
  };
  assert.same(typeof fromBlock, 'function');
  assert.same(typeof Outer.attempt(), 'function');
  assert.deepEqual(Outer.concat([1], [2]).toArray(), [1, 2]);
});

// a class evaluates its computed keys before its static field values, so a write in a key reaches a
// field read the source places above it: the field groups through what the key stored
QUnit.test('class context: a key write reaches a static field read above it', assert => {
  let C;
  C = Map;
  // eslint-disable-next-line unicorn/no-static-only-class -- the class's own key and field order is the case under test
  class Keyed {
    static grouped = C.groupBy([1, 2, 3], x => x % 2);
    static [(C = Object, 'key')] = 1;
  }
  assert.false(Keyed.grouped instanceof Map);
  assert.deepEqual(Keyed.grouped[1], [1, 3]);
});

// a static block scopes what it declares - a `var` and a function too - so the other elements of the class read
// the OUTER name past a block-local one: a field, another static block and a static method take the global's
// polyfill, while the block's own reads stay on its locals. the statics read here are native on no Node of the
// supported range, so every leg observes a lost polyfill
QUnit.test('class context: a static block declaration covers only its own block', assert => {
  let local, ranged;
  class Shadowed {
    static {
      const Iterator = { zip: 'const' };
      // eslint-disable-next-line no-var -- a static block's `var` is one of the declaration kinds under test
      var Math = { sumPrecise: 'var' };
      local = [Iterator.zip, Math.sumPrecise];
    }

    static {
      function Iterator() { return 'function'; }
      local.push(Iterator());
    }

    static total = Math.sumPrecise([1, 2, 3]);

    static {
      ranged = Array.from(Iterator.range(0, 3));
    }

    static zipped() {
      return Array.from(Iterator.zip([[1, 2], [3, 4]]));
    }
  }
  assert.deepEqual(local, ['const', 'var', 'function']);
  assert.same(Shadowed.total, 6);
  assert.deepEqual(ranged, [0, 1, 2]);
  assert.deepEqual(Shadowed.zipped(), [[1, 3], [2, 4]]);
});
// A computed name reads the outer binding; the method default and its later write have their own values.
QUnit.test('class: member reads across definition and parameter frames', assert => {
  const value = 'outer';
  let keys = 0;
  class Box {
    // eslint-disable-next-line no-shadow -- definition-time and parameter bindings must stay distinct
    [(keys++, value.at(0))](value = [1, 2]) {
      const first = value.at(-1);
      value = 'ab';
      return [first, value.includes('b')];
    }
  }
  const box = new Box();
  assert.deepEqual(box.o(), [2, true]);
  assert.deepEqual(box.o?.([3, 4]), [4, true]);
  assert.same(keys, 1);
  assert.same(value, 'outer');
});

QUnit.test('class: static presence differs between the key and parameter body', assert => {
  const effects = [];
  class Box {
    [(effects.push('key'), Array.from([1])[0])](Array) {
      effects.push('body');
      return Array.from((effects.push('argument'), [2]));
    }
  }
  const receiver = {
    tag: 10,
    from(xs) { effects.push('user'); return this.tag + xs[0]; },
  };
  assert.same(new Box()[1](receiver), 12);
  assert.deepEqual(effects, ['key', 'body', 'argument', 'user']);
});

QUnit.test('class: named inherited statics preserve the subclass receiver', assert => {
  class Base extends Array {}
  class Bag extends Base {
    static fromBase(values) { return super.from(values); }
    read() { return Bag.of(5); }
  }
  const copied = Bag.from([3]);
  assert.same(copied[0], 3);
  assert.true(copied instanceof Bag);
  assert.true(Bag.fromBase([4]) instanceof Bag);
  assert.true(new Bag().read() instanceof Bag);
  const of = Bag.of; // eslint-disable-line prefer-destructuring -- Keep the member-value read under test.
  assert.true(of.call(Bag, 6) instanceof Bag);
});

QUnit.test('class: inherited Map.groupBy constructs a base Map', assert => {
  class Groups extends Map {
    static group(items) { return super.groupBy(items, x => x); }
  }
  const groups = Groups.group(['x']);
  assert.deepEqual(groups.get('x'), ['x']);
  assert.false(groups instanceof Groups);
});

QUnit.test('class: aliases keep local methods and written static slots', assert => {
  // eslint-disable-next-line unicorn/no-static-only-class -- This must be a shadowing class binding.
  class Iterator { static from() { return 'user'; } }
  const I = Iterator;
  assert.same(I.from([]), 'user');
  const Base = class extends Array {};
  Base.from = function () { return this; };
  class Bag extends Base {}
  assert.same(Bag.from([]), Bag);
});

QUnit.test('class: named inherited optional key effects run once', assert => {
  const effects = [];
  class Bag extends Array {}
  // eslint-disable-next-line no-sequences -- Observe the optional key and argument evaluation order.
  const result = Bag?.[effects.push('key'), 'from']?.((effects.push('argument'), [7]));
  assert.true(result instanceof Bag);
  assert.deepEqual(effects, ['key', 'argument']);
});

QUnit.test('class: a captured static precedes the constructor replacing it', assert => {
  class Bag extends Array {
    constructor(...values) {
      super(...values);
      Bag.of = () => 31;
    }
    static read() { return Bag.of(5); }
  }
  const of = Bag.of; // eslint-disable-line prefer-destructuring -- Capture the inherited member before construction.
  const value = of.call(Bag, 6);
  assert.true(value instanceof Bag);
  assert.same(value[0], 6);
  assert.same(Bag.read(), 31);
});

QUnit.test('class: a method reads the field installed at its call', assert => {
  class Base { items = 'xy'; }
  class Rows extends Base {
    first = this.last();
    items = [37];
    last() { return this.items.at(-1); }
  }
  const rows = new Rows();
  assert.same(rows.first, 'y');
  assert.same(rows.last(), 37);
});

QUnit.test('class: a function from a static getter uses its call receiver', assert => {
  class Lists extends Array {
    static get read() { return function () { return this.from([7]); }; }
  }
  let reads = 0;
  const other = {
    get from() {
      reads++;
      return function () { return this === other && 83; };
    },
  };
  const read = Lists.read; // eslint-disable-line prefer-destructuring -- Capture the getter's function before calling it.
  assert.true(Lists.read() instanceof Lists);
  assert.same(read.call(other), 83);
  assert.same(reads, 1);
});
