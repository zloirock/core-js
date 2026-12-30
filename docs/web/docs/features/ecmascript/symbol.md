# ECMAScript: Symbol
## Modules
[`es.symbol`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.js), [`es.symbol.async-dispose`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.async-dispose.js), [`es.symbol.async-iterator`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.async-iterator.js), [`es.symbol.description`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.description.js), [`es.symbol.dispose`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.dispose.js), [`es.symbol.has-instance`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.has-instance.js), [`es.symbol.is-concat-spreadable`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.is-concat-spreadable.js), [`es.symbol.iterator`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.iterator.js), [`es.symbol.match`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.match.js), [`es.symbol.match-all`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.match-all.js), [`es.symbol.replace`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.replace.js), [`es.symbol.search`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.search.js), [`es.symbol.species`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.species.js), [`es.symbol.split`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.split.js), [`es.symbol.to-primitive`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.to-primitive.js), [`es.symbol.to-string-tag`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.to-string-tag.js), [`es.symbol.unscopables`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.symbol.unscopables.js).

## Built-ins signatures
```ts
const Symbol: {
  (description?): symbol;
  prototype: {
    readonly attribute description: string | void;
    @@toPrimitive(hint: any): symbol; // ignores the hint passed by ToPrimitive ('default', 'number' or 'string')
    @@toStringTag: 'Symbol';
  };
  asyncDispose: @@asyncDispose;
  asyncIterator: @@asyncIterator;
  dispose: @@dispose;
  hasInstance: @@hasInstance;
  isConcatSpreadable: @@isConcatSpreadable;
  iterator: @@iterator;
  match: @@match;
  matchAll: @@matchAll;
  replace: @@replace;
  search: @@search;
  species: @@species;
  split: @@split;
  toPrimitive: @@toPrimitive;
  toStringTag: @@toStringTag;
  unscopables: @@unscopables;
  for(key: string): symbol;
  keyFor(sym: symbol): string | void;
  useSimple(): void;
  useSetter(): void;
};

class Object {
  static getOwnPropertySymbols(object: any): Array<symbol>;
}
```
Some methods are also wrapped to work correctly with the `Symbol` polyfill.
```ts
class Object {
  static create(prototype: Object | null, properties?: { [property: PropertyKey]: PropertyDescriptor }): Object;
  static defineProperties(object: Object, properties: { [property: PropertyKey]: PropertyDescriptor }): Object;
  static defineProperty(object: Object, property: PropertyKey, attributes: PropertyDescriptor): Object;
  static getOwnPropertyDescriptor(object: any, property: PropertyKey): PropertyDescriptor | void;
  static getOwnPropertyNames(object: any): Array<string>;
  propertyIsEnumerable(key: PropertyKey): boolean;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js(-pure)/es|stable|actual|full/symbol
core-js(-pure)/es|stable|actual|full/symbol/async-dispose
core-js(-pure)/es|stable|actual|full/symbol/async-iterator
core-js/es|stable|actual|full/symbol/description
core-js(-pure)/es|stable|actual|full/symbol/dispose
core-js(-pure)/es|stable|actual|full/symbol/has-instance
core-js(-pure)/es|stable|actual|full/symbol/is-concat-spreadable
core-js(-pure)/es|stable|actual|full/symbol/iterator
core-js(-pure)/es|stable|actual|full/symbol/match
core-js(-pure)/es|stable|actual|full/symbol/match-all
core-js(-pure)/es|stable|actual|full/symbol/replace
core-js(-pure)/es|stable|actual|full/symbol/search
core-js(-pure)/es|stable|actual|full/symbol/species
core-js(-pure)/es|stable|actual|full/symbol/split
core-js(-pure)/es|stable|actual|full/symbol/to-primitive
core-js(-pure)/es|stable|actual|full/symbol/to-string-tag
core-js(-pure)/es|stable|actual|full/symbol/unscopables
core-js(-pure)/es|stable|actual|full/symbol/for
core-js(-pure)/es|stable|actual|full/symbol/key-for
core-js(-pure)/es|stable|actual|full/object/get-own-property-symbols
```

## Basic examples
```js
let Person = (() => {
  let NAME = Symbol('name');
  return class {
    constructor(name) {
      this[NAME] = name;
    }
    getName() {
      return this[NAME];
    }
  };
})();

let person = new Person('Vasya');
person.getName();                         // => 'Vasya'
person.name;                              // => undefined
person[Symbol('name')];                   // => undefined, symbols are unique
for (let key in person) console.log(key); // -> nothing with native symbols or polyfill setters
```

## `Symbol.for` & `Symbol.keyFor` examples
```js
let symbol = Symbol.for('key');
symbol === Symbol.for('key'); // => true
Symbol.keyFor(symbol);        // => 'key'
```

## Examples with methods for getting own object keys
```js
let object = { a: 1 };
Object.defineProperty(object, 'b', { value: 2 });
object[Symbol('c')] = 3;
Object.keys(object);                  // => ['a']
Object.getOwnPropertyNames(object);   // => ['a', 'b']
Object.getOwnPropertySymbols(object); // => [Symbol(c)]
Reflect.ownKeys(object);              // => ['a', 'b', Symbol(c)]
```

## `Symbol.prototype.description` getter examples
<!-- eslint-disable symbol-description -- demonstrate a symbol without a description -->
```js
Symbol('foo').description; // => 'foo'
Symbol().description;      // => undefined
```

## Caveats when using `Symbol` polyfill

- We can't add a new primitive type, `Symbol` returns an object.
- `Symbol.for` and `Symbol.keyFor` can't be polyfilled cross-realm.
- To hide symbol keys from `for...in`, the polyfill can define setters on `Object.prototype`. This requires property descriptors and is enabled by default except in Qt Script (`QObject.prototype.findChild`). With setters enabled, `Symbol() in {}` returns `true`.
- The polyfill retains every symbol it creates, even after `Symbol.useSimple()`. Creating many symbols can cause a memory leak in either mode.

You can switch modes for newly created symbols. Without property descriptors, `Symbol.useSetter()` cannot hide keys.
```ts
Symbol.useSimple();
let object1 = {};
object1[Symbol('symbol1')] = true;
for (let key in object1) console.log(key); // -> 'Symbol(symbol1)_t.qamkg9f3q', without native `Symbol`

Symbol.useSetter();
let object2 = {};
object2[Symbol('symbol2')] = true;
for (let key in object2) console.log(key); // -> nothing with property descriptors
```
- Currently, `core-js` does not add setters to `Object.prototype` for well-known symbols, so that something like `Symbol.iterator in foo` works correctly. It can cause problems with their enumerability.
- Some problems are possible with environment exotic objects (for example, IE `localStorage`).
