# Array find from last
[Specification](https://tc39.es/proposal-array-find-from-last/index.html)\
[Proposal repo](https://github.com/tc39/proposal-array-find-from-last)

## Modules
[`es.array.find-last`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.array.find-last.js), [`es.array.find-last-index`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.array.find-last-index.js), [`es.typed-array.find-last`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.typed-array.find-last.js) and [`es.typed-array.find-last-index`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.typed-array.find-last-index.js).

## Built-ins signatures
```ts
class Array {
  findLast(callbackfn: (value: any, index: number, target: any) => boolean, thisArg?: any): any;
  findLastIndex(callbackfn: (value: any, index: number, target: any) => boolean, thisArg?: any): number;
}

class %TypedArray% {
  // element is bigint for BigInt64Array and BigUint64Array, and number for other typed arrays.
  // During iteration, callbacks can receive undefined for indices lost when the buffer is detached or shrinks.
  findLast(callbackfn: (value: element, index: number, target: %TypedArray%) => boolean, thisArg?: any): element | void;
  findLastIndex(callbackfn: (value: element, index: number, target: %TypedArray%) => boolean, thisArg?: any): number;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/array-find-from-last
core-js(-pure)/es|stable|actual|full/array(/virtual)/find-last
core-js(-pure)/es|stable|actual|full/array(/virtual)/find-last-index
core-js/es|stable|actual|full/typed-array/find-last
core-js/es|stable|actual|full/typed-array/find-last-index
```

## Examples
```js
function isOdd(value) {
  return value % 2;
}
[1, 2, 3, 4].findLast(isOdd);      // => 3
[1, 2, 3, 4].findLastIndex(isOdd); // => 2
```
