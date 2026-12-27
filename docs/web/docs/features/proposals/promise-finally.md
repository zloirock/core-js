# `Promise.prototype.finally`
[Specification](https://tc39.es/proposal-promise-finally/index.html)\
[Proposal repo](https://github.com/tc39/proposal-promise-finally)

## Modules
[`es.promise.finally`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.promise.finally.js).

## Built-ins signatures
```ts
class Promise {
  finally<T>(this: Promise<T>, onFinally?: any): Promise<T>;
}
```

`finally` returns the result of calling `this.then`. The standard `then` uses `@@species` to choose the result constructor.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/promise-finally
core-js(-pure)/es|stable|actual|full/promise/finally
```

## Examples
```js
Promise.resolve(42).finally(() => console.log('You will see it anyway'));

Promise.reject(42)
  .finally(() => console.log('You will see it anyway'))
  .catch(console.log); // -> 42
```
