# `RegExp` `s` (`dotAll`) flag
[Specification](https://tc39.es/proposal-regexp-dotall-flag/)\
[Proposal repo](https://github.com/tc39/proposal-regexp-dotall-flag)

## Modules
[`es.regexp.constructor`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.regexp.constructor.js), [`es.regexp.dot-all`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.regexp.dot-all.js), [`es.regexp.exec`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.regexp.exec.js) and [`es.regexp.flags`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.regexp.flags.js).

## Built-ins signatures
```ts
// patched to support the `RegExp` dotAll (`s`) flag:
class RegExp {
  // The constructor polyfill requires property descriptors.
  constructor(pattern?: RegExp | string, flags?: string): RegExp;
  exec(string: string): Array<string | undefined> | null;
  readonly attribute dotAll: boolean; // IE9+
  readonly attribute flags: string; // IE9+
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/regexp-dotall-flag
core-js/es|stable|actual|full/regexp/constructor
core-js/es|stable|actual|full/regexp/dot-all
core-js(-pure)/es|stable|actual|full/regexp/flags
```

## Examples
```js
RegExp('.', 's').test('\n'); // => true
RegExp('.', 's').dotAll;     // => true
```
