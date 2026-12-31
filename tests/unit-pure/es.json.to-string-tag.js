import { GLOBAL } from '../helpers/constants.js';
import Symbol from '@core-js/pure/es/symbol';
import JSON from '@core-js/pure/actual/json';

QUnit.test('JSON[@@toStringTag]', assert => {
  // no `Object.prototype.toString` brand assertion: pure does not patch it, so whether the
  // native `toString` respects the (possibly polyfilled) symbol is the engine's business
  assert.same(JSON[Symbol.toStringTag], 'JSON', 'JSON[@@toStringTag] is `JSON`');
  assert.notSame(JSON, GLOBAL.JSON, 'own namespace object, not the native one');
  assert.same(JSON.parse('1.0', (key, value, context) => context?.source), '1.0', 'JSON.parse preserves the source text');
  assert.same(JSON.stringify(JSON.rawJSON('9007199254740993')), '9007199254740993', 'JSON.stringify preserves raw JSON');
});
