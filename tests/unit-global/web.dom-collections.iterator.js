import { GLOBAL } from '../helpers/constants.js';

const Symbol = GLOBAL.Symbol || {};

QUnit.test('Iterable DOM collections', assert => {
  let absent = true;
  let collections = [
    'AudioTrackList',
    'CSSRuleList',
    'CSSStyleDeclaration',
    'CSSValueList',
    'ClientRectList',
    'DOMRectList',
    'DOMStringList',
    'DOMTokenList',
    'DataTransferItemList',
    'FileList',
    'HTMLAllCollection',
    'HTMLCollection',
    'HTMLFormElement',
    'HTMLSelectElement',
    'MediaList',
    'MimeTypeArray',
    'NamedNodeMap',
    'NodeList',
    'PaintRequestList',
    'Plugin',
    'PluginArray',
    'SVGLengthList',
    'SVGNumberList',
    'SVGPathSegList',
    'SVGPointList',
    'SVGStringList',
    'SVGTransformList',
    'SourceBufferList',
    'StyleSheetList',
    'TextTrackCueList',
    'TextTrackList',
    'TouchList',
    'VideoTrackList',
  ];

  for (const name of collections) {
    const Collection = GLOBAL[name];
    if (Collection) {
      // assert.same(Collection.prototype[Symbol.toStringTag], name, `${ name }::@@toStringTag is '${ name }'`);
      assert.nonWritable(Collection.prototype, Symbol.toStringTag, `${ name }::@@toStringTag is non-writable`);
      assert.same(Collection.prototype[Symbol.iterator], Array.prototype.values, `${ name }::@@iterator is equal of Array::values`);
      absent = false;
    }
  }

  if (GLOBAL.NodeList && GLOBAL.document && document.querySelectorAll && document.querySelectorAll('div') instanceof NodeList) {
    assert.isFunction(document.querySelectorAll('div')[Symbol.iterator], 'works with document.querySelectorAll');
  }

  collections = [
    'NodeList',
    'DOMTokenList',
  ];

  for (const name of collections) {
    const Collection = GLOBAL[name];
    if (Collection) {
      assert.isFunction(Collection.prototype.values, `${ name }::values is function`);
      assert.same(Collection.prototype.values, Array.prototype.values, `${ name }::values is equal of Array::values`);
      assert.isFunction(Collection.prototype.keys, `${ name }::keys is function`);
      assert.same(Collection.prototype.keys, Array.prototype.keys, `${ name }::keys is equal of Array::keys`);
      assert.isFunction(Collection.prototype.entries, `${ name }::entries is function`);
      assert.same(Collection.prototype.entries, Array.prototype.entries, `${ name }::entries is equal of Array::entries`);
    }
  }

  // in old WebKit versions, `element.classList` is not an instance of global `DOMTokenList`
  const classList = GLOBAL.document && document.createElement('span').classList;
  if (classList) {
    for (const key of ['values', 'keys', 'entries']) {
      assert.same(classList[key], Array.prototype[key], `element.classList.${ key } is equal of Array::${ key }`);
    }
    assert.same(classList[Symbol.iterator], Array.prototype.values, 'element.classList[@@iterator] is equal of Array::values');
  }

  if (absent) {
    assert.required('DOM collections are absent');
  }
});
