'use strict';
var globalThis = require('../internals/global-this');
var setToStringTag = require('../internals/set-to-string-tag');

// Pure instance entries recognize these collections by their tag.
setToStringTag(globalThis.DOMTokenList, 'DOMTokenList');
setToStringTag(globalThis.NodeList, 'NodeList');
