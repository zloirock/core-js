# `Promise.allSettled`
[Specification](https://tc39.es/proposal-promise-allSettled/)\
[Proposal repo](https://github.com/tc39/proposal-promise-allSettled)

## Modules
[`es.promise.all-settled`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.promise.all-settled.js).

## Built-ins signatures
```ts
class Promise {
  static allSettled(iterable: Iterable): Promise;
}
```

This method uses the constructor it is called on to create the returned promise.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/promise-all-settled
core-js(-pure)/es|stable|actual|full/promise/all-settled
```

## Examples
```js
Promise.allSettled([
  Promise.resolve(1),
  Promise.reject(2),
  Promise.resolve(3),
]).then(console.log); // -> [{ status: 'fulfilled', value: 1 }, { status: 'rejected', reason: 2 }, { status: 'fulfilled', value: 3 }]
```
