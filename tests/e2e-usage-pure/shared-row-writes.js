// A list and its copy hold the same rows, so a cell written through one of them is read through the other.
// The element must then use the generic method: the string one does not work on the written array.
const replacement = [7, 'next'];

class Store {
  constructor(rows) {
    this.rows = rows;
  }
  read() {
    return this.rows;
  }
}

QUnit.test('shared rows: a copy stored in an instance', assert => {
  function method() {
    const rows = [['ab'], ['cd']];
    const stored = new Store(rows.slice()).read();
    stored[0][0] = replacement;
    return rows[0][0].at(-1);
  }
  function field() {
    const rows = [['ab'], ['cd']];
    const copy = rows.slice();
    const stored = new Store(copy).rows;
    stored[0][0] = replacement;
    return rows[0][0].at(-1);
  }
  function identity(value) {
    return value;
  }
  function passed() {
    const rows = [['ab'], ['cd']];
    const stored = identity(rows.slice());
    stored[0][0] = replacement;
    return rows[0][0].at(-1);
  }
  function pattern() {
    const rows = [['ab'], ['cd']];
    const [stored] = [rows.slice()];
    stored[0][0] = replacement;
    return rows[0][0].at(-1);
  }
  assert.same(method(), 'next', 'a method returns the copy');
  assert.same(field(), 'next', 'a field holds the copy');
  assert.same(passed(), 'next', 'a function returns the copy');
  assert.same(pattern(), 'next', 'a pattern takes the copy out of a literal');
});

QUnit.test('shared rows: a held row behind the spread of a changed list', assert => {
  class Table {
    rows = [['ab']];
    push(head) {
      const row = this.rows[0];
      head.push(['x']);
      const list = [...head, row];
      list[1][0] = replacement;
      return this.rows[0][0].at(-1);
    }
    several() {
      const row = this.rows[0];
      const head = [['x']];
      const tail = [['y'], ['z']];
      const list = [...head, ...tail, row];
      list[2][0] = replacement;
      const before = this.rows[0][0].at(-1);
      list[3][0] = replacement;
      return [before, this.rows[0][0].at(-1)];
    }
  }
  assert.same(new Table().push([]), 'next', 'after push');
  assert.deepEqual(new Table().several(), ['b', 'next'], 'after two lists of known length');
});

QUnit.test('shared rows: a row that a method picks from a copy', assert => {
  function sliced() {
    const rows = [['ab']];
    rows.slice().find(Boolean)[0] = replacement;
    const [row] = rows;
    return row[0].at(-1);
  }
  function named() {
    const rows = [['ab']];
    const copy = rows.slice();
    copy.find(Boolean)[0] = replacement;
    const [row] = rows;
    return row[0].at(-1);
  }
  function joined() {
    const rows = [['ab']];
    const copy = rows.concat([['cd']]);
    copy.find(Boolean)[0] = replacement;
    const [row] = rows;
    return row[0].at(-1);
  }
  function replaced() {
    const rows = [['ab']];
    const copy = rows.slice();
    copy[0] = [replacement];
    const [row] = rows;
    return row[0].at(-1);
  }
  assert.same(sliced(), 'next', 'from an anonymous copy');
  assert.same(named(), 'next', 'from a named copy');
  assert.same(joined(), 'next', 'from a joined list');
  assert.same(replaced(), 'b', 'the copy gets a row of its own');
});

QUnit.test('shared rows: a list in an object', assert => {
  function counted() {
    const names = ['ab', 'cd'];
    const state = { names, calls: 0 };
    state.calls++;
    const { calls, ...rest } = state;
    const copy = { ...state, calls: 2 };
    const found = names.find(name => name);
    return found.at(-1) + calls + rest.names.length + copy.calls;
  }
  function written() {
    const names = ['ab', 'cd'];
    const state = { names, calls: 0 };
    const same = state;
    same.names[0] = replacement;
    const found = names.find(name => name);
    return found.at(-1);
  }
  function copied() {
    const names = ['ab', 'cd'];
    const state = { names, calls: 0 };
    const { calls, ...rest } = state;
    rest.names.unshift(replacement);
    const found = names.find(name => name);
    return [calls, found.at(-1)];
  }
  assert.same(counted(), 'b122', 'uses of the object');
  assert.same(written(), 'next', 'a write through another name');
  assert.deepEqual(copied(), [0, 'next'], 'a write through the rest of the object');
});
