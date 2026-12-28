# `compositeKey` and `compositeSymbol`
[Proposal repo](https://github.com/tc39/proposal-richer-keys/tree/master/compositeKey)

## Modules
[`esnext.composite-key`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/esnext.composite-key.js) and [`esnext.composite-symbol`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/esnext.composite-symbol.js).

## Built-ins signatures
```ts
function compositeKey(...args: Array<mixed>): object; // throws if no argument is an object
function compositeSymbol(...args: Array<mixed>): symbol;
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js/proposals/keys-composition
core-js(-pure)/full/composite-key
core-js(-pure)/full/composite-symbol
```

## Examples
<!-- eslint-disable no-self-compare -- repeated calls with the same arguments return the same symbol -->
```js
// returns a symbol
const symbol = compositeSymbol({});
typeof symbol; // => 'symbol' in the playground or with native symbols, 'object' with the Symbol polyfill without transpilation

// returns an object without a prototype
const key = compositeKey({});
typeof key; // => 'object'
({}).toString.call(key); // => '[object Object]'
Object.getPrototypeOf(key); // => null
Object.isFrozen(key); // => true if the engine supports freezing objects

const a = ['a'];
const b = ['b'];
const c = ['c'];

compositeSymbol(a) === compositeSymbol(a); // => true
compositeSymbol(a) !== compositeSymbol(['a']); // => true
compositeSymbol(a, 1) === compositeSymbol(a, 1); // => true
compositeSymbol(a, b) !== compositeSymbol(b, a); // => true
compositeSymbol(a, b, c) === compositeSymbol(a, b, c); // => true
compositeSymbol(1, a) === compositeSymbol(1, a); // => true
compositeSymbol(1, a, 2, b) === compositeSymbol(1, a, 2, b); // => true
compositeSymbol(a, a) === compositeSymbol(a, a); // => true
```
