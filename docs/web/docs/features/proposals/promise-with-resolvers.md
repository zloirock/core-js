# `Promise.withResolvers`
[Specification](https://tc39.es/proposal-promise-with-resolvers/)\
[Proposal repo](https://github.com/tc39/proposal-promise-with-resolvers)

## Modules
[`es.promise.with-resolvers`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.promise.with-resolvers.js).

## Built-ins signatures
```ts
class Promise {
  static withResolvers(): { promise: Promise, resolve: Function, reject: Function };
}
```

The constructor that `withResolvers` is called on determines the type of the returned object's `promise` property.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/promise-with-resolvers
core-js(-pure)/es|stable|actual|full/promise/with-resolvers
```

## Examples
```js
const d = Promise.withResolvers();
d.resolve(42);
d.promise.then(console.log); // -> 42
```
