import { GLOBAL } from '../helpers/constants.js';

QUnit.test('forEach method on iterable DOM collections', assert => {
  let absent = true;
  const collections = [
    'NodeList',
    'DOMTokenList',
  ];

  for (const name of collections) {
    const Collection = GLOBAL[name];
    if (Collection) {
      absent = false;
      assert.isFunction(Collection.prototype.forEach, `${ name }::forEach is a function`);
      assert.same(Collection.prototype.forEach, Array.prototype.forEach, `${ name }::forEach is equal of Array::forEach`);
    }
  }

  // in old WebKit versions, `element.classList` is not an instance of global `DOMTokenList`
  const classList = GLOBAL.document && document.createElement('span').classList;
  if (classList) assert.same(classList.forEach, Array.prototype.forEach, 'element.classList.forEach is equal of Array::forEach');

  if (absent) {
    assert.required('DOM collections are absent');
  }
});
