# ECMAScript: Date
## Modules
[`es.date.to-string`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.to-string.js) and [`es.date.to-primitive`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.to-primitive.js).

ES5 features with fixes:

[`es.date.now`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.now.js), [`es.date.to-iso-string`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.to-iso-string.js) and [`es.date.to-json`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.to-json.js).

Annex B methods:

[`es.date.get-year`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.get-year.js), [`es.date.set-year`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.set-year.js) and [`es.date.to-gmt-string`](https://github.com/zloirock/core-js/blob/master/packages/core-js/modules/es.date.to-gmt-string.js).

## Built-ins signatures
```ts
class Date {
  getYear(): number;
  setYear(year: int): number;
  toGMTString(): string;
  toISOString(): string;
  toJSON(): string | null;
  toString(): string;
  @@toPrimitive(hint: 'default' | 'number' | 'string'): string | number;
  static now(): number;
}
```

When `toJSON` calls `toISOString`, it returns the result unchanged. With a custom `valueOf` or `toString`, `@@toPrimitive` can return any primitive.

## [Entry points]({docs-version}/docs/usage#entry-points)
```plaintext
core-js(-pure)/es|stable|actual|full/date
core-js/es|stable|actual|full/date/to-string
core-js(-pure)/es|stable|actual|full/date/now
core-js(-pure)/es|stable|actual|full/date/get-year
core-js(-pure)/es|stable|actual|full/date/set-year
core-js(-pure)/es|stable|actual|full/date/to-gmt-string
core-js(-pure)/es|stable|actual|full/date/to-iso-string
core-js(-pure)/es|stable|actual|full/date/to-json
core-js(-pure)/es|stable|actual|full/date/to-primitive
```

In `core-js-pure`, the `date` entry exports an object with methods you can call as `dates.now()` or `dates.toJSON(date)`.

## Examples
```js
new Date(NaN).toString(); // => 'Invalid Date'
```
