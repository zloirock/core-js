# ECMAScript: Iterator
## Modules
[`es.iterator.constructor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.constructor.js), [`es.iterator.chunks`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.chunks.js), [`es.iterator.concat`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.concat.js), [`es.iterator.dispose`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.dispose.js), [`es.iterator.drop`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.drop.js), [`es.iterator.every`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.every.js), [`es.iterator.filter`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.filter.js), [`es.iterator.find`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.find.js), [`es.iterator.flat-map`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.flat-map.js), [`es.iterator.for-each`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.for-each.js), [`es.iterator.from`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.from.js), [`es.iterator.includes`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.includes.js), [`es.iterator.join`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.join.js), [`es.iterator.map`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.map.js), [`es.iterator.reduce`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.reduce.js), [`es.iterator.some`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.some.js), [`es.iterator.take`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.take.js), [`es.iterator.to-array`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.to-array.js), [`es.iterator.windows`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.windows.js), [`es.iterator.zip`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.zip.js), [`es.iterator.zip-keyed`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.zip-keyed.js).

## Built-ins signatures
```ts
type ZipSource<T> = IterableObject<T> | Iterator<T>;

class Iterator {
  constructor(): Iterator; // abstract
  static concat(...items: Array<IterableObject>): Iterator<any>;
  static from(iterable: Iterable<any> | Iterator<any>): Iterator<any>;
  static zip(iterables: Iterable<ZipSource<value>>, options?: { mode?: 'shortest' | 'strict' = 'shortest' }): Iterator<Array<value>>;
  static zip(iterables: Iterable<ZipSource<value>>, options: {
    mode: 'longest', padding?: IterableObject<paddingValue>,
  }): Iterator<Array<value | paddingValue | undefined>>;
  static zipKeyed(iterables: Record<key, ZipSource<value> | undefined>, options?: {
    mode?: 'shortest' | 'strict' = 'shortest',
  }): Iterator<Partial<Record<key, value>>>;
  static zipKeyed(iterables: Record<key, ZipSource<value> | undefined>, options: {
    mode: 'longest', padding?: Partial<Record<key, paddingValue>>,
  }): Iterator<Partial<Record<key, value | paddingValue | undefined>>>;
  chunks(chunkSize: number): Iterator<any>;
  drop(limit: uint): Iterator<any>;
  every(callbackfn: (value: any, counter: uint) => boolean): boolean;
  filter(callbackfn: (value: any, counter: uint) => boolean): Iterator<any>;
  find(callbackfn: (value: any, counter: uint) => boolean): any;
  flatMap(callbackfn: (value: any, counter: uint) => IterableObject<any> | Iterator<any>): Iterator<any>;
  forEach(callbackfn: (value: any, counter: uint) => void): void;
  includes(searchElement: any, skippedElements?: number): boolean;
  join(separator?: string): string;
  map(callbackfn: (value: any, counter: uint) => any): Iterator<any>;
  reduce(callbackfn: (memo: any, value: any, counter: uint) => any, initialValue?: any): any;
  some(callbackfn: (value: any, counter: uint) => boolean): boolean;
  take(limit: uint): Iterator<any>;
  toArray(): Array<any>;
  windows(windowSize: number, undersized?: 'only-full' | 'allow-partial' | undefined): Iterator<any>;
  @@dispose(): undefined;
  @@toStringTag: 'Iterator';
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/iterator
{ core-js, @core-js/pure }/es|stable|actual|full/iterator/constructor
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/chunks
{ core-js, @core-js/pure }/es|stable|actual|full/iterator/concat
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/drop
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/every
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/filter
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/find
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/flat-map
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/for-each
{ core-js, @core-js/pure }/es|stable|actual|full/iterator/from
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/includes
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/join
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/map
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/reduce
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/some
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/take
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/to-array
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/windows
{ core-js, @core-js/pure }/es|stable|actual|full/iterator/zip
{ core-js, @core-js/pure }/es|stable|actual|full/iterator/zip-keyed
```

## Examples
<!-- eslint-disable unicorn/require-array-join-separator -- demonstrate the default join separator -->
```js
[1, 2, 3, 4, 5, 6, 7].values()
  .drop(1)
  .take(5)
  .filter(it => it % 2)
  .map(it => it ** 2)
  .toArray(); // => [9, 25]

Iterator.from({
  next: () => ({ done: Math.random() > 0.9, value: Math.random() * 10 | 0 }),
}).toArray(); // => [7, 6, 3, 0, 2, 8]

Iterator.concat([0, 1].values(), [2, 3], function * () {
  yield 4;
  yield 5;
}()).toArray(); // => [0, 1, 2, 3, 4, 5]

Iterator.zip([
  [0, 1, 2],
  [3, 4, 5],
]).toArray();  // => [[0, 3], [1, 4], [2, 5]]

Iterator.zipKeyed({
  a: [0, 1, 2],
  b: [3, 4, 5, 6],
  c: [7, 8, 9],
}, {
  mode: 'longest',
  padding: { c: 10 },
}).toArray(); // =>
/*
[
  { a: 0,         b: 3, c: 7  },
  { a: 1,         b: 4, c: 8  },
  { a: 2,         b: 5, c: 9  },
  { a: undefined, b: 6, c: 10 },
];
 */

function digits() {
  return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].values();
}

Array.from(digits().chunks(2));  // => [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]]

Array.from(digits().windows(2));  // => [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]]

Array.from([0, 1].values().windows(3, 'allow-partial'));  // => [[0, 1]]

Array.from([0, 1].values().windows(3));  // => []

[1, 2, 3].values().includes(2);     // => true
[1, 2, 3].values().includes(4);     // => false
[NaN].values().includes(NaN);       // => true
[1, 2, 3].values().includes(3, 2);  // => true
[1, 2, 3].values().includes(1, 1);  // => false

[1, 2, 3].values().join();     // => '1,2,3'
[1, 2, 3].values().join('-');  // => '1-2-3'
[1, null, 3].values().join();  // => '1,,3'
```

> [!WARNING]
> - To prevent prototype pollution, in the `pure` version, new `%IteratorPrototype%` methods are not added to the real `%IteratorPrototype%`, they are available only on wrappers - instead of `[].values().map(fn)` use `Iterator.from([]).map(fn)`.
