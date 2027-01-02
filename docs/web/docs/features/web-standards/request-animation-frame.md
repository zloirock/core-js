# requestAnimationFrame
[Specification](https://html.spec.whatwg.org/multipage/imagebitmap-and-animations.html#animation-frames)

## Modules
- [`web.cancel-animation-frame`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/web.cancel-animation-frame.js)
- [`web.request-animation-frame`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/web.request-animation-frame.js)

## Built-ins signatures
```ts
function requestAnimationFrame(callback: (time: number) => any): number;
function cancelAnimationFrame(handle: number): void;
```

Old versions of Chrome, Firefox and Safari have a prefixed `requestAnimationFrame`, and the polyfill uses it to schedule frames. Elsewhere, for example in IE9 and NodeJS, the polyfill uses a timer and runs about 60 frames per second. In both cases, all callbacks requested before a frame run together and get the same `time`.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js(-pure)/stable|actual|full/cancel-animation-frame
core-js(-pure)/stable|actual|full/request-animation-frame
```

## Examples
```js
requestAnimationFrame(time => {
  console.log(typeof time); // -> number
});

cancelAnimationFrame(requestAnimationFrame(() => {
  console.log('Message will not be displayed');
}));
```
