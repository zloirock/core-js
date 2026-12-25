import $Error from '@core-js/pure/es/error';
import $EvalError from '@core-js/pure/es/eval-error';
import $RangeError from '@core-js/pure/es/range-error';
import $ReferenceError from '@core-js/pure/es/reference-error';
import $SyntaxError from '@core-js/pure/es/syntax-error';
import $TypeError from '@core-js/pure/es/type-error';
import $URIError from '@core-js/pure/es/uri-error';
import $AggregateError from '@core-js/pure/es/aggregate-error';
import $SuppressedError from '@core-js/pure/es/suppressed-error';
import $isError from '@core-js/pure/full/error/is-error';
import $RangeErrorConstructor from '@core-js/pure/es/range-error/constructor';

const e = new Error();
const ne = { foo: 1 };

const errorCheck: typeof $isError = $Error.isError;
const evalErrorCheck: typeof $isError = $EvalError.isError;
const rangeErrorCheck: typeof $isError = $RangeError.isError;
const referenceErrorCheck: typeof $isError = $ReferenceError.isError;
const syntaxErrorCheck: typeof $isError = $SyntaxError.isError;
const typeErrorCheck: typeof $isError = $TypeError.isError;
const uriErrorCheck: typeof $isError = $URIError.isError;

const re1: boolean = $isError(e);
const re2: boolean = $AggregateError.isError(new $AggregateError([]));
const re3: boolean = $SuppressedError.isError(new $SuppressedError(1, 2));
$isError(ne);
$isError(undefined);
$isError('str');

declare const smth: unknown;
if ($isError(smth)) {
  const message: string = smth.message;
}
if ($AggregateError.isError(smth)) {
  const message: string = smth.message;
}
if ($SuppressedError.isError(smth)) {
  const message: string = smth.message;
}

// @ts-expect-error
$isError();
// @ts-expect-error
$AggregateError.isError();
// @ts-expect-error
$SuppressedError.isError();
// @ts-expect-error -- the constructor entry does not load the static
$RangeErrorConstructor.isError(e);
