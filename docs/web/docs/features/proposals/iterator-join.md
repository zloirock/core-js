# Iterator join
[Specification](https://tc39.es/proposal-iterator-join/)\
[Proposal repo](https://github.com/tc39/proposal-iterator-join)

## Modules
[`es.iterator.join`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.iterator.join.js).

## Built-ins signatures
```ts
class Iterator {
  join(separator?: string): string;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/iterator-join
{ core-js, @core-js/pure }/es|stable|actual|full/iterator(/prototype)/join
```

> [!WARNING]
> With `Iterator` from `@core-js/pure/es/iterator`, call the polyfilled instance methods on `Iterator.from(iterable)`.

## [TypeScript type definitions]({docs-version}/docs/typescript-type-definitions)
[`@core-js/types/proposals/iterator-join`](https://github.com/zloirock/core-js/blob/v4/packages/core-js-types/src/base/proposals/iterator-join.d.ts)

## Examples
<!-- eslint-disable unicorn/require-array-join-separator -- demonstrate the default join separator -->
```js
[1, 2, 3].values().join();     // => '1,2,3'
[1, 2, 3].values().join('-');  // => '1-2-3'
[1, null, 3].values().join();  // => '1,,3'
```
