# `self`
[Specification](https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-self)

## Modules
[`web.self`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/web.self.js).

## Built-ins signatures
```ts
getter self: GlobalThisValue;
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/stable|actual|full/self
```

## [TypeScript type definitions]({docs-version}/docs/typescript-type-definitions)
[`@core-js/types/web/self`](https://github.com/zloirock/core-js/blob/v4/packages/core-js-types/src/base/web/self.d.ts)

## Examples
<!-- eslint-disable no-restricted-globals, unicorn/prefer-global-this -- demonstrate self -->
```js
self.Array === Array; // => true
```
