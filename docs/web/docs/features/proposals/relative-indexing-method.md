# Relative indexing method
[Specification](https://tc39.es/proposal-relative-indexing-method/)\
[Proposal repo](https://github.com/tc39/proposal-relative-indexing-method)

## Modules
[`es.array.at`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.array.at.js), [`es.string.at`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.string.at.js) and [`es.typed-array.at`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.typed-array.at.js).

## Built-ins signatures
```ts
class Array {
  at(index: int): any;
}

class String {
  at(index: int): string | void;
}

class %TypedArray% {
  at(index: int): number | bigint | void;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/relative-indexing-method
{ core-js, @core-js/pure }/es|stable|actual|full/array(/prototype)/at
{ core-js, @core-js/pure }/es|stable|actual|full/string(/prototype)/at
core-js/es|stable|actual|full/{ typed-array, int8-array, uint8-array, ..., float64-array }/at
```

## Examples
```js
[1, 2, 3].at(1);  // => 2
[1, 2, 3].at(-1); // => 3

new Int32Array([1, 2, 3]).at(1);  // => 2
new Int32Array([1, 2, 3]).at(-1); // => 3

'abc'.at(1);  // => 'b'
'abc'.at(-1); // => 'c'
'𠮷'.at(0);   // => '\uD842'
```

## [TypeScript type definitions]({docs-version}/docs/typescript-type-definitions)
[`@core-js/types/proposals/relative-indexing-method`](https://github.com/zloirock/core-js/blob/v4/packages/core-js-types/src/base/proposals/relative-indexing-method.d.ts)
