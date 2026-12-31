# ECMAScript: Collections
`core-js` uses native collections in most cases and only fixes methods / constructors where required; in old environments, it uses a fast polyfill (O(1) lookup).

## Map
### Modules
[`es.map.constructor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.constructor.js), [`es.map.species`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.species.js), [`es.map.group-by`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.group-by.js), [`es.map.get-or-insert`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.get-or-insert.js) and [`es.map.get-or-insert-computed`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.get-or-insert-computed.js).

### Built-ins signatures
```ts
class Map {
  constructor(iterable?: Iterable<[key, value]>): Map;
  clear(): void;
  delete(key: any): boolean;
  forEach(callbackfn: (value: any, key: any, target: any) => void, thisArg?: any): void;
  get(key: any): any;
  getOrInsert(key: any, value: any): any;
  getOrInsertComputed(key: any, callbackfn: (key: any) => any): any;
  has(key: any): boolean;
  set(key: any, val: any): this;
  values(): Iterator<value>;
  keys(): Iterator<key>;
  entries(): Iterator<[key, value]>;
  @@iterator(): Iterator<[key, value]>;
  readonly attribute size: number;
  static groupBy(items: Iterable, callbackfn: (value: any, index: number) => key): Map<key, Array<mixed>>;
  static getter @@species: this;
}
```

### [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/map
{ core-js, @core-js/pure }/es|stable|actual|full/map/constructor
{ core-js, @core-js/pure }/es|stable|actual|full/map/group-by
{ core-js, @core-js/pure }/es|stable|actual|full/map(/prototype)/get-or-insert
{ core-js, @core-js/pure }/es|stable|actual|full/map(/prototype)/get-or-insert-computed
```

### Examples
```js
let array = [1];

let map = new Map([['a', 1], [42, 2]]);
map.set(array, 3).set(true, 4);

map.size;        // => 4
map.has(array);  // => true
map.has([1]);    // => false
map.get(array);  // => 3
map.forEach((val, key) => {
  console.log(val); // -> 1, 2, 3, 4
  console.log(key); // -> 'a', 42, [1], true
});
map.delete(array);
map.size;        // => 3
map.get(array);  // => undefined
Array.from(map); // => [['a', 1], [42, 2], [true, 4]]

map = new Map([['a', 1], ['b', 2], ['c', 3]]);

for (let [key, value] of map) {
  console.log(key);                                 // -> 'a', 'b', 'c'
  console.log(value);                               // -> 1, 2, 3
}
for (let value of map.values()) console.log(value); // -> 1, 2, 3
for (let key of map.keys()) console.log(key);       // -> 'a', 'b', 'c'
for (let [key, value] of map.entries()) {
  console.log(key);                                 // -> 'a', 'b', 'c'
  console.log(value);                               // -> 1, 2, 3
}

map = Map.groupBy([1, 2, 3, 4, 5], it => it % 2);
map.get(1); // => [1, 3, 5]
map.get(0); // => [2, 4]

map = new Map([['a', 1]]);

map.getOrInsert('a', 2); // => 1

map.getOrInsert('b', 3); // => 3

map.getOrInsertComputed('a', key => key); // => 1

map.getOrInsertComputed('c', key => key); // => 'c'

map; // => Map { 'a' => 1, 'b' => 3, 'c' => 'c' }
```

## Set
### Modules
[`es.set.constructor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.constructor.js), [`es.set.species`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.species.js), [`es.set.difference`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.difference.js), [`es.set.intersection`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.intersection.js), [`es.set.is-disjoint-from`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.is-disjoint-from.js), [`es.set.is-subset-of`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.is-subset-of.js), [`es.set.is-superset-of`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.is-superset-of.js), [`es.set.symmetric-difference`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.symmetric-difference.js), [`es.set.union`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.set.union.js).

### Built-ins signatures
```ts
class Set {
  constructor(iterable?: Iterable<value>): Set;
  add(key: any): this;
  clear(): void;
  delete(key: any): boolean;
  forEach(callbackfn: (value: any, key: any, target: any) => void, thisArg?: any): void;
  has(key: any): boolean;
  values(): Iterator<value>;
  keys(): Iterator<value>;
  entries(): Iterator<[value, value]>;
  difference(other: SetLike<mixed>): Set;
  intersection(other: SetLike<mixed>): Set;
  isDisjointFrom(other: SetLike<mixed>): boolean;
  isSubsetOf(other: SetLike<mixed>): boolean;
  isSupersetOf(other: SetLike<mixed>): boolean;
  symmetricDifference(other: SetLike<mixed>): Set;
  union(other: SetLike<mixed>): Set;
  @@iterator(): Iterator<value>;
  readonly attribute size: number;
  static getter @@species: this;
}
```

### [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/set
{ core-js, @core-js/pure }/es|stable|actual|full/set/constructor
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/difference
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/intersection
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/is-disjoint-from
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/is-subset-of
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/is-superset-of
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/symmetric-difference
{ core-js, @core-js/pure }/es|stable|actual|full/set(/prototype)/union
```

### Examples
```js
let set = new Set(['a', 'b', 'a', 'c']);
set.add('d').add('b').add('e');
set.size;        // => 5
set.has('b');    // => true
set.forEach(it => {
  console.log(it);            // -> 'a', 'b', 'c', 'd', 'e'
});
set.delete('b');
set.size;        // => 4
set.has('b');    // => false
Array.from(set); // => ['a', 'c', 'd', 'e']

set = new Set([1, 2, 3, 2, 1]);

for (let value of set) console.log(value);          // -> 1, 2, 3
for (let value of set.values()) console.log(value); // -> 1, 2, 3
for (let key of set.keys()) console.log(key);       // -> 1, 2, 3
for (let [key, value] of set.entries()) {
  console.log(key);                                 // -> 1, 2, 3
  console.log(value);                               // -> 1, 2, 3
}

new Set([1, 2, 3]).union(new Set([3, 4, 5]));               // => Set { 1, 2, 3, 4, 5 }
new Set([1, 2, 3]).intersection(new Set([3, 4, 5]));        // => Set { 3 }
new Set([1, 2, 3]).difference(new Set([3, 4, 5]));          // => Set { 1, 2 }
new Set([1, 2, 3]).symmetricDifference(new Set([3, 4, 5])); // => Set { 1, 2, 4, 5 }
new Set([1, 2, 3]).isDisjointFrom(new Set([4, 5, 6]));      // => true
new Set([1, 2, 3]).isSubsetOf(new Set([5, 4, 3, 2, 1]));    // => true
new Set([5, 4, 3, 2, 1]).isSupersetOf(new Set([1, 2, 3]));  // => true
```

## WeakMap

### Modules
[`es.weak-map.constructor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.weak-map.constructor.js), [`es.weak-map.get-or-insert`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.weak-map.get-or-insert.js) and [`es.weak-map.get-or-insert-computed`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.weak-map.get-or-insert-computed.js).

### Built-ins signatures
```ts
class WeakMap {
  constructor(iterable?: Iterable<[object | nonRegisteredSymbol, value]>): WeakMap;
  delete(key: any): boolean;
  get(key: any): value | undefined;
  getOrInsert(key: object | nonRegisteredSymbol, value: any): any;
  getOrInsertComputed(key: object | nonRegisteredSymbol, callbackfn: (key: any) => any): any;
  has(key: any): boolean;
  set(key: object | nonRegisteredSymbol, val: any): this;
}
```
### [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/weak-map
{ core-js, @core-js/pure }/es|stable|actual|full/weak-map/constructor
{ core-js, @core-js/pure }/es|stable|actual|full/weak-map(/prototype)/get-or-insert
{ core-js, @core-js/pure }/es|stable|actual|full/weak-map(/prototype)/get-or-insert-computed
```

### Examples
```js
let a = [1];
let b = [2];
let c = [3];

let weakmap = new WeakMap([[a, 1], [b, 2]]);
weakmap.set(c, 3).set(b, 4);
weakmap.has(a);   // => true
weakmap.has([1]); // => false
weakmap.get(a);   // => 1
weakmap.delete(a);
weakmap.get(a);   // => undefined

// Private properties store:
let Person = (() => {
  let names = new WeakMap();
  return class {
    constructor(name) {
      names.set(this, name);
    }
    getName() {
      return names.get(this);
    }
  };
})();

let person = new Person('Vasya');
person.getName(); // => 'Vasya'
```

## WeakSet
### Modules
[`es.weak-set.constructor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.weak-set.constructor.js).

### Built-ins signatures
```ts
class WeakSet {
  constructor(iterable?: Iterable<object | nonRegisteredSymbol>): WeakSet;
  add(key: object | nonRegisteredSymbol): this;
  delete(key: any): boolean;
  has(key: any): boolean;
}
```

### [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/weak-set
{ core-js, @core-js/pure }/es|stable|actual|full/weak-set/constructor
```
### Examples
```js
let a = [1];
let b = [2];
let c = [3];

let weakset = new WeakSet([a, b, a]);
weakset.add(c).add(b).add(c);
weakset.has(b);   // => true
weakset.has([2]); // => false
weakset.delete(b);
weakset.has(b);   // => false
```

> [!WARNING]
> - In IE11, the `WeakMap` and `WeakSet` polyfills hold a strong reference to any key that is already non-extensible when added. They keep it until the entry is deleted or the collection is garbage-collected.
> - Native symbols as `WeakMap` and `WeakSet` keys can't be properly polyfilled without memory leaks.
