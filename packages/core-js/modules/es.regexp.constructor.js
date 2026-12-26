'use strict';
var DESCRIPTORS = require('../internals/descriptors');
var globalThis = require('../internals/global-this');
var call = require('../internals/function-call');
var uncurryThis = require('../internals/function-uncurry-this');
var isForced = require('../internals/is-forced');
var inheritIfRequired = require('../internals/inherit-if-required');
var create = require('../internals/object-create');
var getOwnPropertyNames = require('../internals/object-get-own-property-names').f;
var getOwnPropertyDescriptor = require('../internals/object-get-own-property-descriptor').f;
var defineProperty = require('../internals/object-define-property').f;
var isPrototypeOf = require('../internals/object-is-prototype-of');
var isCallable = require('../internals/is-callable');
var isObject = require('../internals/is-object');
var classof = require('../internals/classof-raw');
var hasRegExpMatcher = require('../internals/regexp-has-matcher');
var isRegExp = require('../internals/is-regexp');
var toPrimitive = require('../internals/to-primitive');
var toString = require('../internals/to-string');
var getRegExpFlags = require('../internals/regexp-get-flags');
var getRegExpSource = require('../internals/regexp-get-source');
var getNativeSource = require('../internals/regexp-native-source');
var escapeRegExpPattern = require('../internals/regexp-escape-pattern');
var stickyHelpers = require('../internals/regexp-sticky-helpers');
var proxyAccessor = require('../internals/proxy-accessor');
var defineBuiltIn = require('../internals/define-built-in');
var defineBuiltInAccessor = require('../internals/define-built-in-accessor');
var fails = require('../internals/fails');
var hasOwn = require('../internals/has-own-property');
var InternalStateModule = require('../internals/internal-state');
var setSpecies = require('../internals/set-species');
var wellKnownSymbol = require('../internals/well-known-symbol');
var UNSUPPORTED_DOT_ALL = require('../internals/regexp-unsupported-dot-all');
var UNSUPPORTED_NCG = require('../internals/regexp-unsupported-ncg');
var UNSUPPORTED_SOURCE = require('../internals/regexp-unsupported-source');

var enforceInternalState = InternalStateModule.enforce;
var getInternalState = InternalStateModule.get;
var hasInternalState = InternalStateModule.has;
var MATCH = wellKnownSymbol('match');
var SPECIES = wellKnownSymbol('species');
var TO_PRIMITIVE = wellKnownSymbol('toPrimitive');
var NativeRegExp = globalThis.RegExp;
var RegExpPrototype = NativeRegExp.prototype;
var SyntaxError = globalThis.SyntaxError;
var TypeError = globalThis.TypeError;
var exec = uncurryThis(RegExpPrototype.exec);
var charAt = uncurryThis(''.charAt);
var replace = uncurryThis(''.replace);
var stringIndexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);
var fromCharCode = String.fromCharCode;
var $parseInt = parseInt;
// group name characters and escapes: `$`, `\w`, `\`, `{`, `}` and non-ASCII except whitespace
var IS_NCG = /^\?<(?!\d)([^\s\0-\u0023\u0025-\u002F\u003A-\u0040[\]^`|~\u007F]+)>/;
// TODO: check non-ASCII code points by ID_Start / ID_Continue
var GROUP_NAME = /^(?!\d)(?:[\w$]|[^\s\0-\u007F\uD800-\uDFFF]|[\uD800-\uDBFF][\uDC00-\uDFFF])+$/;
// sources of global regexes created for each use: `exec` may run user code that constructs another regex
var UNICODE_ESCAPE = '\\\\u(?:([Dd][89ABab][\\dA-Fa-f]{2})\\\\u([Dd][C-Fc-f][\\dA-Fa-f]{2})|([\\dA-Fa-f]{4})|\\{([\\dA-Fa-f]+)\\})';
var BACKREFERENCE = '\\\\k<([^<>]*)>';
// a dot of the dotAll polyfill; under `u`, ChakraCore matches `[\s\S]` with one code unit of an astral symbol,
// so astral code points are listed explicitly
var DOT_ALL = '[\\s\\S]';
var DOT_ALL_UNICODE = '[\\s\\S\\u{10000}-\\u{10FFFF}]';
var re1 = /a/g;
var re2 = /a/g;

// "new" should create a new object, old webkit bug
var CORRECT_NEW = new NativeRegExp(re1) !== re1;

var MISSED_STICKY = stickyHelpers.MISSED_STICKY;
var UNSUPPORTED_Y = stickyHelpers.UNSUPPORTED_Y;
var sourceDescriptor = DESCRIPTORS && getOwnPropertyDescriptor(RegExpPrototype, 'source');
var nativeSource = sourceDescriptor && sourceDescriptor.get;
var FIX_SOURCE = UNSUPPORTED_NCG || UNSUPPORTED_SOURCE;
var PATCH_SOURCE = FIX_SOURCE && nativeSource && sourceDescriptor.configurable;
// Without a prototype getter, regexp-native-source already checks whether Rhino accepts an own getter.
var USE_OWN_SOURCE = FIX_SOURCE && !PATCH_SOURCE && getNativeSource && (!nativeSource || !fails(function () {
  var re = new NativeRegExp();
  defineBuiltInAccessor(re, 'source', { configurable: true, get: function () { return 'a'; } });
  return re.source !== 'a';
}));

var BASE_FORCED = DESCRIPTORS && (!CORRECT_NEW || MISSED_STICKY || UNSUPPORTED_DOT_ALL || FIX_SOURCE || fails(function () {
  re2[MATCH] = false;
  // RegExp constructor can alter flags and IsRegExp works correct with @@match
  // eslint-disable-next-line sonarjs/inconsistent-function-call -- required for testing
  return NativeRegExp(re1) !== re1 || NativeRegExp(re2) === re2 || String(NativeRegExp(re1, 'i')) !== '/a/i';
}));

// https://tc39.es/ecma262/#prod-RegExpIdentifierName
var decodeGroupName = function (name) {
  if (stringIndexOf(name, '\\') === -1) return name;
  var escapes = new NativeRegExp(UNICODE_ESCAPE, 'g');
  var decoded = '';
  var start = 0;
  var escape, code, chars;
  while (escape = exec(escapes, name)) {
    if (escape[1]) chars = fromCharCode($parseInt(escape[1], 16), $parseInt(escape[2], 16));
    else {
      code = $parseInt(escape[3] || escape[4], 16);
      // an escaped surrogate is valid only as a part of an escaped pair
      if (code > 0x10FFFF || code >= 0xD800 && code < 0xE000) throw new SyntaxError('Invalid capture group name');
      chars = code < 0x10000 ? fromCharCode(code) : fromCharCode(((code -= 0x10000) >> 10) + 0xD800, code % 0x400 + 0xDC00);
    }
    decoded += stringSlice(name, start, escape.index) + chars;
    start = escapes.lastIndex;
  }
  return decoded + stringSlice(name, start);
};

var handleNCG = function (string) {
  var length = string.length;
  var index = 0;
  var result = '';
  var converted = '';
  var start = 0;
  var named = [];
  // Prefix group names since even on `create(null)` Safari <= 5.1 reports `__proto__` as own
  // and Chrome < 28 and NodeJS 0.10 do not store the group index on assignment.
  var names = create(null);
  var brackets = false;
  var groupid = 0;
  var references = 0;
  var classReference = false;
  var chr, next, end, ncg, name, nameKey, backreferences, backreference;
  for (; index < length; index++) {
    chr = charAt(string, index);
    if (chr === '\\') {
      chr += charAt(string, ++index);
      // use `\x5c` for escaped backslash to avoid corruption by `\k<name>` to `\N` replacement below
      if (charAt(chr, 1) === '\\') {
        result += '\\x5c';
        continue;
      }
      // with named groups, `\k` is a backreference: not allowed in a class, checked by names after the scan
      if (charAt(chr, 1) === 'k') {
        if (brackets) classReference = true;
        else references++;
      }
    } else if (chr === ']') {
      brackets = false;
    } else if (!brackets) switch (true) {
      case chr === '[':
        brackets = true;
        break;
      case chr === '(':
        result += chr;
        if (charAt(string, index + 1) !== '?') {
          groupid++;
        } else if (charAt(string, index + 2) === '<' && (next = charAt(string, index + 3)) !== '=' && next !== '!') {
          // slice up to the next `>`, empty without it: a slice of the whole tail is copied in Rhino 1.7.x
          end = stringIndexOf(string, '>', index + 3);
          ncg = exec(IS_NCG, stringSlice(string, index + 1, end + 1));
          // `(?<` without a valid name is a syntax error: leave it to the engine
          if (!ncg) return [string, []];
          name = decodeGroupName(ncg[1]);
          nameKey = '$' + name;
          if (!exec(GROUP_NAME, name) || hasOwn(names, nameKey)) throw new SyntaxError('Invalid capture group name');
          index = end;
          names[nameKey] = ++groupid;
          named[named.length] = [name, groupid];
        }
        continue;
    }
    result += chr;
  }
  if (!named.length) return [string, named];
  if (classReference) throw new SyntaxError('Invalid named reference');
  if (!references) return [result, named];
  // convert `\k<name>` backreferences to numbered ones; `replace` with a regex would call `@@replace` and be slow
  backreferences = new NativeRegExp(BACKREFERENCE, 'g');
  while (backreference = exec(backreferences, result)) {
    name = decodeGroupName(backreference[1]);
    nameKey = '$' + name;
    // not only `names[nameKey]`: in Rhino 1.7.x - 1.8.x, `Object` in `hasOwn` gives the dictionary `Object.prototype`
    if (!hasOwn(names, nameKey)) throw new SyntaxError('Invalid named capture referenced');
    references--;
    // the group separates the number from a following digit
    converted += stringSlice(result, start, backreference.index) + '(?:\\' + names[nameKey] + ')';
    start = backreferences.lastIndex;
  }
  // `\k` without `<name>`
  if (references) throw new SyntaxError('Invalid named reference');
  return [converted + stringSlice(result, start), named];
};

// https://tc39.es/ecma262/#sec-get-regexp.prototype.source
var sourceAccessor = { configurable: true, get: function source() {
  return escapeRegExpPattern(getInternalState(this).rawSource || getNativeSource(this));
} };

var setSource = function (re, state, pattern) {
  state.rawSource = pattern;
  if (!USE_OWN_SOURCE) return;
  var own = getOwnPropertyDescriptor(re, 'source');
  if (!pattern) {
    // Rhino keeps the own getter after compile, even when it is configurable.
    if (nativeSource && own && own.configurable && own.get === sourceAccessor.get) delete re.source;
  } else if (!own || !nativeSource && !own.configurable && own.writable === false) try {
    defineBuiltInAccessor(re, 'source', sourceAccessor);
  } catch (error) { /* non-extensible RegExp */ }
};

var JavaObject;
if ('Continuation' in globalThis) try {
  var candidate = globalThis.java.lang.Object;
  if (isCallable(candidate)) JavaObject = candidate;
} catch (error) { /* Java classes may be unavailable in embedded Rhino */ }

var toRegExpString = function (value) {
  // In Rhino, Java's toString can return another Java object. Let the engine unwrap it.
  if (JavaObject && value instanceof JavaObject && !(TO_PRIMITIVE in value)) return toString(value);
  return value === undefined ? '' : toString(toPrimitive(value, 'string'));
};

var removeFlag = function (flags, flag) {
  var rest = replace(flags, flag, '');
  if (stringIndexOf(rest, flag) !== -1) throw new SyntaxError('Duplicate RegExp flag');
  return rest;
};

// `RegExp` constructor
// https://tc39.es/ecma262/#sec-regexp-constructor
if (isForced('RegExp', BASE_FORCED)) {
  var nativeCompile = isCallable(RegExpPrototype.compile) && RegExpPrototype.compile;
  // An earlier core-js may have replaced exec without saving the native method.
  var hasMatcher = hasRegExpMatcher || function (it) {
    return isObject(it) && it !== RegExpPrototype && hasOwn(it, 'lastIndex') && classof(it) === 'RegExp';
  };

  var cloneMatcher = function (pattern) {
    if (!nativeCompile) return new NativeRegExp(pattern);
    var copy = new NativeRegExp();
    call(nativeCompile, copy, pattern);
    // Rhino 1.7.x copies lastIndex from a RegExp argument.
    copy.lastIndex = 0;
    return copy;
  };

  var copyState = function (target, source) {
    var from = getInternalState(source);
    var state = enforceInternalState(target);
    setSource(target, state, from.rawSource);
    state.groups = from.groups;
    state.dotAll = from.dotAll;
    state.sticky = from.sticky;
    state.raw = from.raw && cloneRegExp(from.raw);
  };

  var cloneRegExp = function (pattern) {
    var copy = cloneMatcher(pattern);
    if (hasInternalState(pattern) && !hasInternalState(copy)) copyState(copy, pattern);
    return copy;
  };

  var RegExpWrapper = function RegExp(pattern, flags) {
    var thisIsRegExp = isPrototypeOf(RegExpPrototype, this);
    var patternIsRegExp = isRegExp(pattern);
    var flagsAreUndefined = flags === undefined;
    var groups = [];
    var rawPattern = pattern;
    var rawFlags, dotAll, dot, sticky, handled, result, state, keepSource;

    if (!thisIsRegExp && patternIsRegExp && flagsAreUndefined && pattern.constructor === RegExpWrapper) {
      return pattern;
    }

    if (hasMatcher(pattern)) {
      if (flagsAreUndefined) {
        return inheritIfRequired(cloneRegExp(pattern), thisIsRegExp ? this : RegExpPrototype, RegExpWrapper);
      }
      pattern = getRegExpSource(pattern);
    } else if (patternIsRegExp) {
      pattern = pattern.source;
      if (flagsAreUndefined) flags = getRegExpFlags(rawPattern);
    }

    pattern = toRegExpString(pattern);
    flags = toRegExpString(flags);
    rawPattern = pattern;

    if (UNSUPPORTED_DOT_ALL && 'dotAll' in re1) {
      dotAll = !!flags && stringIndexOf(flags, 's') > -1;
      if (dotAll) flags = removeFlag(flags, 's');
    }

    rawFlags = flags;

    if (MISSED_STICKY && (!UNSUPPORTED_Y || 'sticky' in re1)) {
      sticky = !!flags && stringIndexOf(flags, 'y') > -1;
      if (sticky && UNSUPPORTED_Y) flags = removeFlag(flags, 'y');
    }

    if (UNSUPPORTED_NCG && stringIndexOf(pattern, '(?<') !== -1) {
      handled = handleNCG(pattern);
      pattern = handled[0];
      groups = handled[1];
    }

    result = inheritIfRequired(NativeRegExp(pattern, flags), thisIsRegExp ? this : RegExpPrototype, RegExpWrapper);

    // avoid a native RegExp exec here so ordinary patterns preserve legacy static properties like `RegExp.$1`
    keepSource = groups.length || UNSUPPORTED_SOURCE && (
      stringIndexOf(rawPattern, '/') !== -1 ||
      stringIndexOf(rawPattern, '\n') !== -1 ||
      stringIndexOf(rawPattern, '\r') !== -1 ||
      stringIndexOf(rawPattern, '\u2028') !== -1 ||
      stringIndexOf(rawPattern, '\u2029') !== -1
    ) && escapeRegExpPattern(rawPattern) !== getRegExpSource(result);
    if (dotAll || sticky || keepSource) {
      state = enforceInternalState(result);
      if (dotAll) {
        state.dotAll = true;
        dot = stringIndexOf(rawFlags, 'u') === -1 ? DOT_ALL : DOT_ALL_UNICODE;
        state.raw = new RegExpWrapper(escapeRegExpPattern(pattern, dot), rawFlags);
      }
      if (sticky) state.sticky = true;
      if (groups.length) state.groups = groups;
      if (keepSource) setSource(result, state, rawPattern);
    }

    return result;
  };

  // the `@@species` getter returns its receiver, so it is copied - proxied, it would return the replaced constructor
  var speciesDescriptor = getOwnPropertyDescriptor(NativeRegExp, SPECIES);
  if (speciesDescriptor) defineProperty(RegExpWrapper, SPECIES, speciesDescriptor);

  for (var keys = getOwnPropertyNames(NativeRegExp), index = 0; keys.length > index;) {
    var key = keys[index++];
    var descriptor = getOwnPropertyDescriptor(NativeRegExp, key);
    // live legacy statics like `RegExp.$1` can be data properties, but never methods like `RegExp.escape`
    if (!isCallable(descriptor.value)) proxyAccessor(RegExpWrapper, NativeRegExp, key);
    else if (!(key in RegExpWrapper)) defineProperty(RegExpWrapper, key, descriptor);
  }

  RegExpPrototype.constructor = RegExpWrapper;
  RegExpWrapper.prototype = RegExpPrototype;
  defineBuiltIn(globalThis, 'RegExp', RegExpWrapper, { constructor: true });

  var PATCH_COMPILE = nativeCompile && (FIX_SOURCE || UNSUPPORTED_DOT_ALL || MISSED_STICKY);

  // https://tc39.es/ecma262/#sec-regexp.prototype.compile
  if (PATCH_COMPILE) defineBuiltIn(RegExpPrototype, 'compile', function compile(pattern, flags) {
    if (!hasMatcher(this)) throw new TypeError('RegExp expected');
    var compiled;
    if (hasMatcher(pattern)) {
      if (flags !== undefined) throw new TypeError('RegExp flags cannot be specified');
      compiled = cloneMatcher(pattern);
    } else {
      pattern = compiled = new RegExpWrapper(toRegExpString(pattern), flags);
    }
    // Coercion can recompile this RegExp. Resetting lastIndex can still throw after its matcher changes.
    if (hasInternalState(pattern) || hasInternalState(this)) {
      copyState(this, pattern);
    }
    call(nativeCompile, this, compiled);
    return this;
  });
}

if (PATCH_SOURCE) defineBuiltInAccessor(RegExpPrototype, 'source', sourceAccessor);

// https://tc39.es/ecma262/#sec-get-regexp-%symbol.species%
setSpecies('RegExp');
