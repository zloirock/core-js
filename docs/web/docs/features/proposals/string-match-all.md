# `String.prototype.matchAll`
[Proposal repo](https://github.com/tc39/proposal-string-matchall)

## Modules
[`es.string.match-all`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.string.match-all.js).

## Built-ins signatures
```ts
class String {
  matchAll<T>(matcher: { @@matchAll(input: any): T }): T;
  matchAll(pattern?: string | RegExp): Iterator;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/string-match-all
core-js(-pure)/es|stable|actual|full/string(/virtual)/match-all
```

## Examples
```js
for (let [match] of '1111a2b3cccc'.matchAll(/\d\D/g)) {
  console.log(match); // -> 1a, 2b, 3c
}
```
