# ECMAScript: Date

## Modules
[`es.date.to-json`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.date.to-json.js) and [`es.date.to-primitive`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.date.to-primitive.js).

## Built-ins signatures
```ts
class Date {
  toJSON(): string | null;
  @@toPrimitive(hint: 'default' | 'number' | 'string'): string | number;
}
```

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/date
{ core-js, @core-js/pure }/es|stable|actual|full/date(/prototype)/to-json
```

In `@core-js/pure`, the `date` entry exports an object with a method you can call as `dates.toJSON(date)`.

## Examples
```js
new Date(NaN).toJSON(); // => null
```
