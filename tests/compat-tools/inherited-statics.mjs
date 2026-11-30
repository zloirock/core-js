import { deepEqual, equal, ok } from 'node:assert/strict';
import definitions from '@core-js/compat/built-in-definitions' with { type: 'json' };
import returnTypes from '@core-js/compat/known-built-in-return-types' with { type: 'json' };

const { statics } = definitions;
for (const name of ['Error', 'AggregateError', 'EvalError', 'RangeError', 'ReferenceError', 'SuppressedError', 'SyntaxError', 'TypeError', 'URIError']) {
  equal(statics[name].isError.namespace, name === 'Error' ? undefined : 'Error', `${ name }.isError namespace`);
  deepEqual(returnTypes.staticMethods[name].isError, { type: 'boolean', inert: true }, `${ name }.isError return hint`);
  deepEqual(returnTypes.staticTypeGuards[name].isError, { type: 'Error' }, `${ name }.isError guard`);
}
for (const definition of [statics.Map.groupBy, statics.Object.groupBy, statics.Int8Array.from]) {
  ok(!Object.hasOwn(definition, 'namespace'));
}
