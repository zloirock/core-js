# setImmediate
[Specification](https://w3c.github.io/setImmediate/)

## Modules
[`web.immediate`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/web.immediate.js).

## Built-ins signatures
```ts
function setImmediate(callback: any, ...args: Array<mixed>): number | Object;
function clearImmediate(id: number | Object): void;
```

In modern versions of Node.js, `setImmediate` returns an `Immediate` object. In browsers, it returns a numeric identifier.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js(-pure)/stable|actual|full/set-immediate
core-js(-pure)/stable|actual|full/clear-immediate
```

## Examples
```js
setImmediate((arg1, arg2) => {
  console.log(arg1, arg2); // -> Message will be displayed with minimum delay
}, 'Message will be displayed', 'with minimum delay');

clearImmediate(setImmediate(() => {
  console.log('Message will not be displayed');
}));
```
