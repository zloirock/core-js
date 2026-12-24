// The written type of a list says nothing about an array the file itself stores there later.
// The element found afterwards must use the generic method.
const cell = [7, 'next'];

function load(): { text: string }[] {
  return [{ text: 'ab' }, { text: 'cd' }];
}

QUnit.test('typed lists: a list in a field', assert => {
  class List {
    names: string[] = load().map(it => it.text);
    change() {
      this.names.forEach((...args: any[]) => { args[2][0] = cell; });
    }
    read() {
      const found = this.names.find(name => name)!;
      return found.at(-1);
    }
  }
  const data: { names: string[] } = JSON.parse('{ "names": ["ab", "cd"] }');
  function readData() {
    const found = data.names.find(name => name !== 'ab')!;
    return found.at(-1);
  }
  const list = new List();
  assert.same(list.read(), 'b', 'before the callback');
  list.change();
  assert.same(list.read(), 'next', 'after the callback');
  assert.same(readData(), 'd', 'a parsed object');
});

QUnit.test('typed lists: a predicate over a copy of rows', assert => {
  const rows: string[][] = [['ab'], ['cd']];
  function read() {
    const copy = rows.slice();
    const row = copy.find(it => it && it[0] !== 'ab')!;
    return row[0].at(-1);
  }
  function change() {
    const source: any[][] = [['ab'], ['cd']];
    const copy = source.slice();
    const row = copy.find(it => it && (it[0] = cell))!;
    return row[0].at(-1);
  }
  assert.same(read(), 'd', 'the predicate only tests the row');
  assert.same(change(), 'next', 'the predicate changes the row');
});

QUnit.test('typed lists: a list declared below its reader', assert => {
  function read(text: string) {
    const found = data.names.find(name => name !== text)!;
    return [found.at(-1), titles.concat(text).at(-1)];
  }
  const data: { names: string[] } = JSON.parse('{ "names": ["ab", "cd"] }');
  const { titles }: { titles: string[] } = JSON.parse('{ "titles": ["ef"] }');
  assert.deepEqual(read('ab'), ['d', 'ab']);
});
