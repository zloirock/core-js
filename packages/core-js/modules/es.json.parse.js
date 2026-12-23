'use strict';
var $ = require('../internals/export');
var DESCRIPTORS = require('../internals/descriptors');
var globalThis = require('../internals/global-this');
var getBuiltIn = require('../internals/get-built-in');
var uncurryThis = require('../internals/function-uncurry-this');
var call = require('../internals/function-call');
var isCallable = require('../internals/is-callable');
var isObject = require('../internals/is-object');
var isArray = require('../internals/is-array');
var hasOwn = require('../internals/has-own-property');
var sameValue = require('../internals/same-value');
var toString = require('../internals/to-string');
var lengthOfArrayLike = require('../internals/length-of-array-like');
var createProperty = require('../internals/create-property');
var createPropertyDescriptor = require('../internals/create-property-descriptor');
var deleteProperty = require('../internals/delete-property-or-throw').deleteProperty;
var fails = require('../internals/fails');
var parseJSONString = require('../internals/parse-json-string');
var V8_VERSION = require('../internals/environment-v8-version');

// In Chrome < 25 and NodeJS 0.10, only the descriptor exposes an own `__proto__` value.
// Chrome 25-27 does not allow redefining this property.
var V8_PROTO_READ_BUG = DESCRIPTORS && V8_VERSION && V8_VERSION < 25;
// Safari <= 5.1 reports `__proto__` as own even before the first definition and ignores redefinitions.
var SPECIAL_OWN_PROTO = DESCRIPTORS && hasOwn({}, '__proto__');

var JSON = globalThis.JSON;
var Reflect = globalThis.Reflect;
var Number = globalThis.Number;
var $String = String;
var SyntaxError = globalThis.SyntaxError;
var process = globalThis.process;
var versions = process && process.versions;

// NodeJS 26.0.0 - 26.15.0 and 27.0.0-alpha.0.0.0 - 27.0.0-alpha.0.3.0 corrupt memory after an error in nested JSON,
// it can't be probed safely, https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability
// Deno and Electron also report a version of NodeJS, but not its build of V8, and Bun reports both
var UNSAFE_NATIVE_PARSE = versions && !versions.bun && /-node\./.test(versions.v8)
  && /^(?:26\.(?:(?:\d|1[0-4])\.|15\.0)|27\.0\.0-alpha\.0\.[0-3]\.)/.test(versions.node);

var nativeParse = !UNSAFE_NATIVE_PARSE && JSON && JSON.parse;
var reflectDefineProperty = Reflect && Reflect.defineProperty;
var reflectDeleteProperty = Reflect && Reflect.deleteProperty;
// TODO: Remove the fallback in `core-js@4`
// eslint-disable-next-line es/no-object-create -- safe
var create = Object.create || Object;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-isextensible -- safe
var isExtensible = Object.isExtensible;
var at = uncurryThis(''.charAt);
var indexOf = uncurryThis(''.indexOf);
var slice = uncurryThis(''.slice);
var exec = uncurryThis(/./.exec);
var push = uncurryThis([].push);
var replace = uncurryThis(''.replace);

var IS_DIGIT = /^\d$/;
var IS_NON_ZERO_DIGIT = /^[1-9]$/;
var IS_NUMBER_START = /^[\d-]$/;
var IS_WHITESPACE = /^[\t\n\r ]$/;
// eslint-disable-next-line regexp/no-control-character -- these characters must be escaped in JSON strings
var MUST_ESCAPE = /[\u0000-\u001F"\\]/;

// old Edge throws instead of returning false
if (reflectDefineProperty && fails(function () {
  reflectDefineProperty([], 'length', { configurable: true });
})) reflectDefineProperty = undefined;

var $parse = function (source, reviver) {
  var context = new Context(source);
  var root = context.parse();
  var value = root.value;
  var endIndex = context.skip(IS_WHITESPACE, root.end);
  if (endIndex < source.length) {
    throw new SyntaxError('Unexpected extra character: "' + at(source, endIndex) + '" after the parsed data at: ' + endIndex);
  }
  return isCallable(reviver) ? internalize({ '': value }, '', reviver, root) : value;
};

var internalize = function (holder, name, reviver, node) {
  var descriptor = V8_PROTO_READ_BUG && name === '__proto__' && getOwnPropertyDescriptor(holder, name);
  var val;
  if (!descriptor) val = holder[name];
  else if (hasOwn(descriptor, 'value')) val = descriptor.value;
  else if (descriptor.get) val = call(descriptor.get, holder);
  var unmodified = node && sameValue(val, node.value);
  var context = unmodified && typeof node.source == 'string' ? { source: node.source } : {};
  var elementRecordsLen, keys, len, i, P;
  if (isObject(val)) {
    var nodes = unmodified && node.nodes;
    if (isArray(val)) {
      elementRecordsLen = nodes ? nodes.length : 0;
      len = lengthOfArrayLike(val);
      for (i = 0; i < len; i++) {
        // Rhino needs a flat string for descriptor operations in the reviver.
        P = $String(i);
        internalizeProperty(val, P, internalize(val, P, reviver, i < elementRecordsLen ? nodes[i] : undefined), unmodified);
      }
    } else {
      keys = getBuiltIn('Object', 'keys')(val);
      len = lengthOfArrayLike(keys);
      for (i = 0; i < len; i++) {
        P = keys[i];
        var child;
        if (!nodes) child = undefined;
        else if (V8_PROTO_READ_BUG && P === '__proto__') {
          var entry = getOwnPropertyDescriptor(nodes, P);
          child = entry && entry.value;
        } else child = hasOwn(nodes, P) ? nodes[P] : undefined;
        internalizeProperty(val, P, internalize(val, P, reviver, child), unmodified);
      }
    }
  }
  return call(reviver, holder, name, val, context);
};

var setProperty = function (object, key, value, update) {
  if (key === '__proto__') {
    if (SPECIAL_OWN_PROTO) {
      // Deleting and recreating the key in Safari <= 5.1 moves it to the end even if the value is unchanged.
      var descriptor = getOwnPropertyDescriptor(object, key);
      if (descriptor) {
        if (update && sameValue(descriptor.value, value)) return;
        if (isExtensible && !isExtensible(object)) return;
        delete object[key];
      }
      update = false;
    } else if (V8_PROTO_READ_BUG) update = false; // Assignment bypasses the own property in Chrome < 25 and NodeJS 0.10.
  }
  // Old WebKit moves an existing data property to the end when defineProperty changes its value.
  if (update) object[key] = value;
  else createProperty(object, key, value);
};

var internalizeProperty = function (object, key, value, original) {
  // objects created by the parser cannot be proxies
  var method = !original && (value === undefined ? reflectDeleteProperty : reflectDefineProperty);
  // In Safari <= 5.1 the Reflect.defineProperty polyfill also ignores redefinitions of `__proto__`.
  if (method && (!SPECIAL_OWN_PROTO || key !== '__proto__' || value === undefined)) {
    if (value === undefined) method(object, key);
    else method(object, key, createPropertyDescriptor(0, value));
    return;
  }
  var update;
  // exact Proxy semantics require correct Reflect operations
  if (DESCRIPTORS) {
    var descriptor = getOwnPropertyDescriptor(object, key);
    if (descriptor) {
      if (!descriptor.configurable) return;
      update = original && descriptor.enumerable && hasOwn(descriptor, 'writable') && descriptor.writable;
    } else if (value !== undefined) {
      if (isExtensible && !isExtensible(object)) return;
      if (isArray(object) && key >= object.length && !getOwnPropertyDescriptor(object, 'length').writable) return;
    }
  }
  if (value === undefined) deleteProperty(object, key);
  else setProperty(object, key, value, update);
};

var Node = function (value, end, source, nodes) {
  this.value = value;
  this.end = end;
  this.source = source;
  this.nodes = nodes;
};

var Context = function (source) {
  this.source = source;
};

// https://www.json.org/json-en.html
Context.prototype = {
  parse: function () {
    var source = this.source;
    var i = this.skip(IS_WHITESPACE, 0);
    var frame, node, chr, array, key;
    // Each frame holds an open container. Closing it produces a node for its parent.
    while (true) {
      if (node) {
        if (!frame) return node;
        if (frame.close === ']') {
          push(frame.nodes, node);
          push(frame.value, node.value);
        } else {
          // In Safari <= 5.1 redefining `__proto__` directly would keep the first occurrence's value and source.
          setProperty(frame.nodes, frame.key, node, false);
          setProperty(frame.value, frame.key, node.value, hasOwn(frame.value, frame.key));
        }
        i = this.until([',', frame.close], node.end);
      } else {
        chr = at(source, i);
        if (chr !== '{' && chr !== '[') {
          node = this.primitive(chr, i);
          continue;
        }
        array = chr === '[';
        frame = { parent: frame, close: array ? ']' : '}', value: array ? [] : {}, nodes: array ? [] : create(null), key: '' };
        i = this.skip(IS_WHITESPACE, i + 1);
      }
      if (at(source, i) === frame.close) {
        node = new Node(frame.value, i + 1, null, frame.nodes);
        frame = frame.parent;
        continue;
      }
      // A completed child is followed by a comma here. Require another key or element.
      if (node) {
        i = this.skip(IS_WHITESPACE, i + 1);
        node = undefined;
      }
      if (i === source.length) throw new SyntaxError('Unterminated ' + (frame.close === ']' ? 'array' : 'object') + ' at: ' + i);
      if (frame.close === '}') {
        key = this.string(this.until(['"'], i));
        frame.key = key.value;
        i = this.skip(IS_WHITESPACE, this.until([':'], key.end) + 1);
      }
    }
  },
  primitive: function (chr, i) {
    if (exec(IS_NUMBER_START, chr)) return this.number(i);
    switch (chr) {
      case '"':
        return this.string(i);
      case 't':
        return this.keyword(true, i);
      case 'f':
        return this.keyword(false, i);
      case 'n':
        return this.keyword(null, i);
    } throw new SyntaxError('Unexpected character: "' + chr + '" at: ' + i);
  },
  node: function (value, start, end) {
    return new Node(value, end, slice(this.source, start, end));
  },
  string: function (index) {
    var parsed = parseJSONString(this.source, index + 1);
    return this.node(parsed.value, index, parsed.end);
  },
  number: function (startIndex) {
    var source = this.source;
    var i = startIndex;
    if (at(source, i) === '-') i++;
    if (at(source, i) === '0') i++;
    else if (exec(IS_NON_ZERO_DIGIT, at(source, i))) i = this.skip(IS_DIGIT, i + 1);
    else throw new SyntaxError('Failed to parse number at: ' + i);
    if (at(source, i) === '.') {
      var fractionStartIndex = i + 1;
      i = this.skip(IS_DIGIT, fractionStartIndex);
      if (fractionStartIndex === i) throw new SyntaxError("Failed to parse number's fraction at: " + i);
    }
    if (at(source, i) === 'e' || at(source, i) === 'E') {
      i++;
      if (at(source, i) === '+' || at(source, i) === '-') i++;
      var exponentStartIndex = i;
      i = this.skip(IS_DIGIT, i);
      if (exponentStartIndex === i) throw new SyntaxError("Failed to parse number's exponent value at: " + i);
    }
    return this.node(Number(slice(source, startIndex, i)), startIndex, i);
  },
  keyword: function (value, index) {
    var keyword = '' + value;
    var endIndex = index + keyword.length;
    if (slice(this.source, index, endIndex) !== keyword) throw new SyntaxError('Failed to parse value at: ' + index);
    return this.node(value, index, endIndex);
  },
  skip: function (regex, i) {
    var source = this.source;
    for (; i < source.length; i++) if (!exec(regex, at(source, i))) break;
    return i;
  },
  until: function (array, i) {
    i = this.skip(IS_WHITESPACE, i);
    var chr = at(this.source, i);
    for (var j = 0; j < array.length; j++) if (array[j] === chr) return i;
    throw new SyntaxError('Unexpected character: "' + chr + '" at: ' + i);
  }
};

var NO_SOURCE_SUPPORT = fails(function () {
  var unsafeInt = '9007199254740993';
  var source;
  nativeParse(unsafeInt, function (key, value, context) {
    source = context.source;
  });
  return source !== unsafeInt;
});

// V8 ~ Chrome 114-130 can keep the source of a number replaced by the reviver, depending on the state of the engine,
// https://issues.chromium.org/issues/367752279
var STALE_NUMBER_SOURCE = V8_VERSION >= 114 && V8_VERSION < 131;

var dropStaleNumberSource = function (reviver) {
  return function (key, value, context) {
    if (typeof value == 'number' && hasOwn(context, 'source') && !sameValue(Number(context.source), value)) context = {};
    return call(reviver, this, key, value, context);
  };
};

var PROPER_BASE_PARSE = !fails(function () {
  // Safari 9 and old Rhino lose the sign of -0
  return 1 / nativeParse('-0 \t') !== -Infinity;
}) && fails(function () {
  // IE accepts numbers with leading zeros
  nativeParse('01');
});

// native parsers of Hermes and ChakraCore accept some malformed numbers, like `1.`, `-01` or `- 1`
var STRICT_NUMBERS = fails(function () {
  nativeParse('1.');
}) && fails(function () {
  nativeParse('- 1');
});

var STRINGS = /"[^"\\]*(?:\\[\S\s][^"\\]*)*"?/g;
// the left boundary keeps a failed match from being retried at every digit of a long number
var VALID_NUMBERS = /(^|[\s,:[])-?(?:0|[1-9]\d*)(?:\.\d+)?(?:e[+-]?\d+)?(?=[\s,\]}]|$)/gi;
var NUMBER_PART = /[\d+\-.]/;

// a text without strings and well-formed numbers has no characters of numbers left
var hasMalformedNumber = function (source) {
  try {
    return exec(NUMBER_PART, replace(replace(source, STRINGS, ''), VALID_NUMBERS, '$1'));
  } catch (error) { return true; } // a regular expression can overflow the stack on a huge string
};

// V8 ~ Chrome 128-155, NodeJS 23.0-24.22.0 and 25.0-26.12.0 can take the name of an escaped key
// from an earlier object with the same preceding keys, https://issues.chromium.org/issues/521080746
var SAFE_ESCAPED_KEYS = !fails(function () {
  // the nested object is built first, and its rare first key keeps the shared shape free of other continuations
  return !nativeParse('{"`":0,"\\t":{"`":0,"\\\\":0}}')['\t'];
});

var closingQuote = function (source, index) {
  var start;
  do {
    index = indexOf(source, '"', index + 1);
    if (index === -1) return -1;
    start = index;
    while (at(source, start - 1) === '\\') start--;
  } while ((index - start) % 2);
  return index;
};

var normalizeKeys = function (source) {
  var backslash = indexOf(source, '\\');
  if (backslash === -1 || indexOf(source, ':', backslash) === -1) return source;
  var result = '';
  var copied = 0;
  var start, end, i, key;
  do {
    end = closingQuote(source, backslash);
    if (end === -1) return;
    i = end + 1;
    while (exec(IS_WHITESPACE, at(source, i))) i++;
    if (at(source, i) === ':') {
      // Locate the opening quote before rewriting. A backslash outside a string must stay invalid.
      i = copied;
      do {
        start = indexOf(source, '"', i);
        if (start === -1 || start > backslash) return;
        i = closingQuote(source, start) + 1;
      } while (i <= backslash);
      // V8 can decode the key as a standalone string. Only insert it if it can be written literally.
      key = nativeParse(slice(source, start, end + 1));
      if (exec(MUST_ESCAPE, key)) return;
      result += slice(source, copied, start + 1) + key + '"';
      copied = end + 1;
    }
    backslash = indexOf(source, '\\', end + 1);
  } while (backslash !== -1);
  return copied ? result + slice(source, copied) : source;
};

// `JSON.parse` method
// https://tc39.es/ecma262/#sec-json.parse
// https://github.com/tc39/proposal-json-parse-with-source
var FORCED = NO_SOURCE_SUPPORT || STALE_NUMBER_SOURCE || !PROPER_BASE_PARSE || !STRICT_NUMBERS || !SAFE_ESCAPED_KEYS;

$({ target: 'JSON', stat: true, forced: FORCED }, {
  parse: function parse(text, reviver) {
    text = toString(text);
    if (PROPER_BASE_PARSE && (!NO_SOURCE_SUPPORT || !isCallable(reviver))) {
      var source = SAFE_ESCAPED_KEYS ? text : normalizeKeys(text);
      if (source !== undefined && (STRICT_NUMBERS || !hasMalformedNumber(source))) {
        return nativeParse(source, STALE_NUMBER_SOURCE && isCallable(reviver) ? dropStaleNumberSource(reviver) : reviver);
      }
    }
    return $parse(text, reviver);
  }
});
