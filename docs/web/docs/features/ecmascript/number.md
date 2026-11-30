# ECMAScript: Number
The `Number` constructor supports binary and octal literals.

## Modules
[`es.number.constructor`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.constructor.js), [`es.number.epsilon`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.epsilon.js), [`es.number.is-finite`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.is-finite.js), [`es.number.is-integer`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.is-integer.js), [`es.number.is-nan`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.is-nan.js), [`es.number.is-safe-integer`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.is-safe-integer.js), [`es.number.max-safe-integer`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.max-safe-integer.js), [`es.number.min-safe-integer`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.min-safe-integer.js), [`es.number.parse-float`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.parse-float.js), [`es.number.parse-int`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.parse-int.js), [`es.number.to-exponential`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.to-exponential.js), [`es.number.to-fixed`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.to-fixed.js), [`es.number.to-precision`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.number.to-precision.js), [`es.parse-int`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.parse-int.js), [`es.parse-float`](https://github.com/zloirock/core-js/blob/v4/packages/core-js/modules/es.parse-float.js).

## Built-ins signatures
```ts
function Number(value?: any): number;

class Number {
  constructor(value?: any): Number;
  toExponential(digits?: number): string;
  toFixed(digits?: number): string;
  toPrecision(precision?: number): string;
  static isFinite(number: any): boolean;
  static isNaN(number: any): boolean;
  static isInteger(number: any): boolean;
  static isSafeInteger(number: any): boolean;
  static parseFloat(string: string): number;
  static parseInt(string: string, radix?: number): number;
  static EPSILON: number;
  static MAX_SAFE_INTEGER: number;
  static MIN_SAFE_INTEGER: number;
}

function parseFloat(string: string): number;
function parseInt(string: string, radix?: number): number;
```

## [Entry points]({docs-version}/docs/usage#h-entry-points)
```plaintext
{ core-js, @core-js/pure }/es|stable|actual|full/number
{ core-js, @core-js/pure }/es|stable|actual|full/number/constructor
{ core-js, @core-js/pure }/es|stable|actual|full/number/is-finite
{ core-js, @core-js/pure }/es|stable|actual|full/number/is-nan
{ core-js, @core-js/pure }/es|stable|actual|full/number/is-integer
{ core-js, @core-js/pure }/es|stable|actual|full/number/is-safe-integer
{ core-js, @core-js/pure }/es|stable|actual|full/number/parse-float
{ core-js, @core-js/pure }/es|stable|actual|full/number/parse-int
{ core-js, @core-js/pure }/es|stable|actual|full/number/epsilon
{ core-js, @core-js/pure }/es|stable|actual|full/number/max-safe-integer
{ core-js, @core-js/pure }/es|stable|actual|full/number/min-safe-integer
{ core-js, @core-js/pure }/es|stable|actual|full/number(/prototype)/to-exponential
{ core-js, @core-js/pure }/es|stable|actual|full/number(/prototype)/to-fixed
{ core-js, @core-js/pure }/es|stable|actual|full/number(/prototype)/to-precision
{ core-js, @core-js/pure }/es|stable|actual|full/parse-float
{ core-js, @core-js/pure }/es|stable|actual|full/parse-int
```

## Examples
```js
Number('0b1010101'); // => 85
Number('0o7654321'); // => 2054353
```
