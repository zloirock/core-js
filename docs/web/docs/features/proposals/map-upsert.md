# `Map` upsert
[Specification](https://tc39.es/proposal-upsert/)\
[Proposal repo](https://github.com/tc39/proposal-upsert)

## Modules
[`es.map.get-or-insert`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.get-or-insert.js), [`es.map.get-or-insert-computed`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.map.get-or-insert-computed.js), [`es.weak-map.get-or-insert`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.weak-map.get-or-insert.js) and [`es.weak-map.get-or-insert-computed`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.weak-map.get-or-insert-computed.js).

## Built-ins signatures
```ts
class Map {
  getOrInsert(key: any, value: any): any;
  getOrInsertComputed(key: any, callbackfn: (key: any) => any): any;
}

class WeakMap {
  getOrInsert(key: object | nonRegisteredSymbol, value: any): any;
  getOrInsertComputed(key: object | nonRegisteredSymbol, callbackfn: (key: any) => any): any;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/map-upsert
{ core-js, @core-js/pure }/es|stable|actual|full/map(/prototype)/get-or-insert
{ core-js, @core-js/pure }/es|stable|actual|full/map(/prototype)/get-or-insert-computed
{ core-js, @core-js/pure }/es|stable|actual|full/weak-map(/prototype)/get-or-insert
{ core-js, @core-js/pure }/es|stable|actual|full/weak-map(/prototype)/get-or-insert-computed
```

> [!WARNING]
> Using a native symbol as a `WeakMap` key requires engine support for symbol keys in weak collections.

## [TypeScript type definitions]({docs-version}/docs/typescript-type-definitions)
[`@core-js/types/proposals/map-upsert`](https://github.com/zloirock/core-js/blob/v4/packages/core-js-types/src/base/proposals/map-upsert.d.ts)

## Examples
```js
const map = new Map([['a', 1]]);

map.getOrInsert('a', 2); // => 1

map.getOrInsert('b', 3); // => 3

map.getOrInsertComputed('a', key => key); // => 1

map.getOrInsertComputed('c', key => key); // => 'c'

map; // => Map { 'a' => 1, 'b' => 3, 'c' => 'c' }
```
