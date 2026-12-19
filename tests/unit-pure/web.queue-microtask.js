import { HAS_FALSY_CALLABLE } from '../helpers/constants.js';
import { timeLimitedPromise } from '../helpers/helpers.js';

import queueMicrotask from '@core-js/pure/full/queue-microtask';

QUnit.test('queueMicrotask', assert => {
  assert.isFunction(queueMicrotask);
  assert.arity(queueMicrotask, 1);
  assert.name(queueMicrotask, 'queueMicrotask');

  return timeLimitedPromise(3e3, resolve => {
    let called = false;
    if (HAS_FALSY_CALLABLE) queueMicrotask(document.all);
    queueMicrotask(() => {
      called = true;
      resolve();
    });
    assert.false(called, 'async');
  }).then(() => {
    assert.required('works');
  });
});
