# Array filtering
[Specification](https://tc39.es/proposal-array-filtering/)\
[Proposal repo](https://github.com/tc39/proposal-array-filtering)

## Modules
[`esnext.array.filter-reject`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/esnext.array.filter-reject.js), [`esnext.typed-array.filter-reject`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/esnext.typed-array.filter-reject.js).

## Built-ins signatures
```ts
class Array {
  filterReject(callbackfn: (value: any, index: number, target: any) => boolean, thisArg?: any): Array<mixed>;
}

class %TypedArray% {
  // element is bigint for BigInt64Array and BigUint64Array, and number for other typed arrays.
  filterReject(callbackfn: (value: element, index: number, target: %TypedArray%) => boolean, thisArg?: any): %TypedArray%;
}
```

On arrays, `filterReject` uses `@@species` to choose the result constructor, which can return a non-array object.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/array-filtering-stage-1
core-js(-pure)/full/array(/virtual)/filter-reject
core-js/full/typed-array/filter-reject
```

## Examples
```js
[1, 2, 3, 4, 5].filterReject(it => it % 2); // => [2, 4]
```
