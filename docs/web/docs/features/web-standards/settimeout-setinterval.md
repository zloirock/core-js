# `setTimeout` and `setInterval`
[Specification](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers)

Additional arguments fix for IE9-.

## Modules
[`web.timers`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/web.timers.js).

## Built-ins signatures
```ts
function setTimeout(callback: any, time?: any, ...args: Array<mixed>): number | Object;
function setInterval(callback: any, time?: any, ...args: Array<mixed>): number | Object;
```

In modern versions of Node.js, both functions return a `Timeout` object.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js(-pure)/stable|actual|full/set-timeout
core-js(-pure)/stable|actual|full/set-interval
```

## Examples
```js
// Before:
setTimeout(console.log.bind(null, 42), 1000);
// After:
setTimeout(console.log, 1000, 42);
```
