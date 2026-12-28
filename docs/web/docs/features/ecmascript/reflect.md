# ECMAScript: Reflect

## Modules
[`es.reflect.namespace`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.namespace.js), [`es.reflect.apply`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.apply.js), [`es.reflect.construct`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.construct.js), [`es.reflect.define-property`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.define-property.js), [`es.reflect.delete-property`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.delete-property.js), [`es.reflect.get`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.get.js), [`es.reflect.get-own-property-descriptor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.get-own-property-descriptor.js), [`es.reflect.get-prototype-of`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.get-prototype-of.js), [`es.reflect.has`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.has.js), [`es.reflect.is-extensible`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.is-extensible.js), [`es.reflect.own-keys`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.own-keys.js), [`es.reflect.prevent-extensions`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.prevent-extensions.js), [`es.reflect.set`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.set.js), [`es.reflect.set-prototype-of`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.set-prototype-of.js), [`es.reflect.to-string-tag`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.reflect.to-string-tag.js).

## Built-ins signatures
```ts
namespace Reflect {
  apply(target: Function, thisArgument: any, argumentsList: object & ArrayLike<mixed>): any;
  construct(target: Function, argumentsList: object & ArrayLike<mixed>, newTarget?: Function): Object;
  defineProperty(target: Object, propertyKey: PropertyKey, attributes: PropertyDescriptor): boolean;
  deleteProperty(target: Object, propertyKey: PropertyKey): boolean;
  get(target: Object, propertyKey: PropertyKey, receiver?: any): any;
  getOwnPropertyDescriptor(target: Object, propertyKey: PropertyKey): PropertyDescriptor | void;
  getPrototypeOf(target: Object): Object | null;
  has(target: Object, propertyKey: PropertyKey): boolean;
  isExtensible(target: Object): boolean;
  ownKeys(target: Object): Array<string | symbol>;
  preventExtensions(target: Object): boolean;
  set(target: Object, propertyKey: PropertyKey, V: any, receiver?: any): boolean;
  setPrototypeOf(target: Object, proto: Object | null): boolean;
  @@toStringTag: 'Reflect';
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/reflect
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/namespace
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/apply
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/construct
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/define-property
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/delete-property
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/get
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/get-own-property-descriptor
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/get-prototype-of
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/has
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/is-extensible
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/own-keys
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/prevent-extensions
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/set
{ core-js, @core-js/pure }/es|stable|actual|full/reflect/set-prototype-of
```

## Examples
```js
let object = { a: 1 };
Object.defineProperty(object, 'b', { value: 2 });
object[Symbol('c')] = 3;
Reflect.ownKeys(object); // => ['a', 'b', Symbol(c)]

function C(a, b) {
  this.c = a + b;
}

let instance = Reflect.construct(C, [20, 22]);
instance.c; // => 42
```
