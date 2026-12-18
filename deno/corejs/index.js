/**
 * core-js 3.52.0
 * © 2013–2025 Denis Pushkarev (zloirock.ru), 2025–2026 CoreJS Company (core-js.io). All rights reserved.
 * license: https://github.com/zloirock/core-js/blob/v3.52.0/LICENSE
 * source: https://github.com/zloirock/core-js
 */
!function (undefined) { 'use strict'; /******/ (function(modules) { // webpackBootstrap
/******/ 	// The module cache
/******/ 	var installedModules = {};
/******/
/******/ 	// The require function
/******/ 	var __webpack_require__ = function (moduleId) {
/******/
/******/ 		// Check if module is in cache
/******/ 		if(installedModules[moduleId]) {
/******/ 			return installedModules[moduleId].exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = installedModules[moduleId] = {
/******/ 			i: moduleId,
/******/ 			l: false,
/******/ 			exports: {}
/******/ 		};
/******/
/******/ 		// Execute the module function
/******/ 		modules[moduleId].call(module.exports, module, module.exports, __webpack_require__);
/******/
/******/ 		// Flag the module as loaded
/******/ 		module.l = true;
/******/
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/
/******/
/******/ 	// expose the modules object (__webpack_modules__)
/******/ 	__webpack_require__.m = modules;
/******/
/******/ 	// expose the module cache
/******/ 	__webpack_require__.c = installedModules;
/******/
/******/ 	// define getter function for harmony exports
/******/ 	__webpack_require__.d = function(exports, name, getter) {
/******/ 		if(!__webpack_require__.o(exports, name)) {
/******/ 			Object.defineProperty(exports, name, { enumerable: true, get: getter });
/******/ 		}
/******/ 	};
/******/
/******/ 	// define __esModule on exports
/******/ 	__webpack_require__.r = function(exports) {
/******/ 		if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 			Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 		}
/******/ 		Object.defineProperty(exports, '__esModule', { value: true });
/******/ 	};
/******/
/******/ 	// create a fake namespace object
/******/ 	// mode & 1: value is a module id, require it
/******/ 	// mode & 2: merge all properties of value into the ns
/******/ 	// mode & 4: return value when already ns object
/******/ 	// mode & 8|1: behave like require
/******/ 	__webpack_require__.t = function(value, mode) {
/******/ 		if(mode & 1) value = __webpack_require__(value);
/******/ 		if(mode & 8) return value;
/******/ 		if((mode & 4) && typeof value === 'object' && value && value.__esModule) return value;
/******/ 		var ns = Object.create(null);
/******/ 		__webpack_require__.r(ns);
/******/ 		Object.defineProperty(ns, 'default', { enumerable: true, value: value });
/******/ 		if(mode & 2 && typeof value != 'string') for(var key in value) __webpack_require__.d(ns, key, function(key) { return value[key]; }.bind(null, key));
/******/ 		return ns;
/******/ 	};
/******/
/******/ 	// getDefaultExport function for compatibility with non-harmony modules
/******/ 	__webpack_require__.n = function(module) {
/******/ 		var getter = module && module.__esModule ?
/******/ 			function getDefault() { return module['default']; } :
/******/ 			function getModuleExports() { return module; };
/******/ 		__webpack_require__.d(getter, 'a', getter);
/******/ 		return getter;
/******/ 	};
/******/
/******/ 	// Object.prototype.hasOwnProperty.call
/******/ 	__webpack_require__.o = function(object, property) { return Object.prototype.hasOwnProperty.call(object, property); };
/******/
/******/ 	// __webpack_public_path__
/******/ 	__webpack_require__.p = "";
/******/
/******/
/******/ 	// Load entry module and return exports
/******/ 	return __webpack_require__(__webpack_require__.s = 0);
/******/ })
/************************************************************************/
/******/ ([
/* 0 */
/***/ (function(module, exports, __webpack_require__) {

__webpack_require__(1);
__webpack_require__(48);
__webpack_require__(49);
__webpack_require__(89);
__webpack_require__(92);
__webpack_require__(108);
__webpack_require__(109);
__webpack_require__(110);
__webpack_require__(112);
__webpack_require__(114);
__webpack_require__(115);
__webpack_require__(119);
__webpack_require__(130);
__webpack_require__(131);
__webpack_require__(133);
__webpack_require__(134);
__webpack_require__(135);
__webpack_require__(136);
__webpack_require__(141);
__webpack_require__(150);
__webpack_require__(156);
__webpack_require__(157);
__webpack_require__(161);
__webpack_require__(163);
__webpack_require__(172);
__webpack_require__(174);
__webpack_require__(175);
__webpack_require__(180);
__webpack_require__(181);
__webpack_require__(183);
__webpack_require__(184);
__webpack_require__(186);
__webpack_require__(187);
__webpack_require__(188);
__webpack_require__(190);
__webpack_require__(191);
__webpack_require__(192);
__webpack_require__(193);
__webpack_require__(194);
__webpack_require__(195);
__webpack_require__(196);
__webpack_require__(199);
__webpack_require__(204);
__webpack_require__(205);
__webpack_require__(208);
__webpack_require__(211);
__webpack_require__(213);
__webpack_require__(215);
__webpack_require__(217);
__webpack_require__(218);
__webpack_require__(219);
__webpack_require__(222);
__webpack_require__(223);
__webpack_require__(230);
__webpack_require__(231);
__webpack_require__(232);
__webpack_require__(233);
__webpack_require__(234);
__webpack_require__(235);
__webpack_require__(241);
__webpack_require__(243);
__webpack_require__(244);
__webpack_require__(251);
__webpack_require__(252);
__webpack_require__(253);
__webpack_require__(254);
__webpack_require__(259);
__webpack_require__(262);
__webpack_require__(272);
__webpack_require__(274);
__webpack_require__(276);
__webpack_require__(278);
__webpack_require__(280);
__webpack_require__(283);
__webpack_require__(285);
__webpack_require__(286);
__webpack_require__(287);
__webpack_require__(291);
__webpack_require__(292);
__webpack_require__(295);
__webpack_require__(296);
__webpack_require__(297);
__webpack_require__(299);
__webpack_require__(304);
__webpack_require__(305);
__webpack_require__(307);
__webpack_require__(309);
__webpack_require__(314);
__webpack_require__(317);
__webpack_require__(319);
__webpack_require__(320);
__webpack_require__(321);
__webpack_require__(322);
__webpack_require__(324);
__webpack_require__(327);
__webpack_require__(329);
__webpack_require__(331);
__webpack_require__(333);
__webpack_require__(335);
__webpack_require__(336);
__webpack_require__(337);
__webpack_require__(338);
__webpack_require__(339);
__webpack_require__(342);
__webpack_require__(343);
__webpack_require__(347);
__webpack_require__(348);
__webpack_require__(349);
__webpack_require__(350);
__webpack_require__(351);
__webpack_require__(353);
__webpack_require__(354);
__webpack_require__(356);
__webpack_require__(357);
__webpack_require__(358);
__webpack_require__(359);
__webpack_require__(360);
__webpack_require__(361);
__webpack_require__(362);
__webpack_require__(365);
__webpack_require__(376);
__webpack_require__(377);
__webpack_require__(378);
__webpack_require__(380);
__webpack_require__(382);
__webpack_require__(383);
__webpack_require__(384);
__webpack_require__(385);
__webpack_require__(386);
__webpack_require__(388);
__webpack_require__(389);
__webpack_require__(390);
__webpack_require__(391);
__webpack_require__(392);
__webpack_require__(394);
__webpack_require__(395);
__webpack_require__(396);
__webpack_require__(397);
__webpack_require__(398);
__webpack_require__(399);
__webpack_require__(401);
__webpack_require__(402);
__webpack_require__(403);
__webpack_require__(404);
__webpack_require__(405);
__webpack_require__(406);
__webpack_require__(407);
__webpack_require__(409);
__webpack_require__(410);
__webpack_require__(411);
__webpack_require__(412);
__webpack_require__(415);
__webpack_require__(416);
__webpack_require__(417);
__webpack_require__(420);
__webpack_require__(421);
__webpack_require__(422);
__webpack_require__(423);
__webpack_require__(424);
__webpack_require__(425);
__webpack_require__(426);
__webpack_require__(427);
__webpack_require__(432);
__webpack_require__(433);
__webpack_require__(434);
__webpack_require__(436);
__webpack_require__(437);
__webpack_require__(438);
__webpack_require__(439);
__webpack_require__(440);
__webpack_require__(441);
__webpack_require__(442);
__webpack_require__(443);
__webpack_require__(444);
__webpack_require__(445);
__webpack_require__(446);
__webpack_require__(449);
__webpack_require__(450);
__webpack_require__(451);
__webpack_require__(452);
__webpack_require__(453);
__webpack_require__(454);
__webpack_require__(455);
__webpack_require__(456);
__webpack_require__(457);
__webpack_require__(458);
__webpack_require__(459);
__webpack_require__(460);
__webpack_require__(461);
__webpack_require__(462);
__webpack_require__(463);
__webpack_require__(464);
__webpack_require__(466);
__webpack_require__(468);
__webpack_require__(470);
__webpack_require__(471);
__webpack_require__(473);
__webpack_require__(474);
__webpack_require__(476);
__webpack_require__(477);
__webpack_require__(478);
__webpack_require__(479);
__webpack_require__(480);
__webpack_require__(481);
__webpack_require__(483);
__webpack_require__(485);
__webpack_require__(486);
__webpack_require__(487);
__webpack_require__(488);
__webpack_require__(489);
__webpack_require__(490);
__webpack_require__(491);
__webpack_require__(492);
__webpack_require__(495);
__webpack_require__(496);
__webpack_require__(497);
__webpack_require__(498);
__webpack_require__(500);
__webpack_require__(501);
__webpack_require__(504);
__webpack_require__(505);
__webpack_require__(506);
__webpack_require__(512);
__webpack_require__(517);
__webpack_require__(518);
__webpack_require__(521);
__webpack_require__(538);
__webpack_require__(539);
__webpack_require__(540);
__webpack_require__(541);
__webpack_require__(542);
__webpack_require__(543);
module.exports = __webpack_require__(544);


/***/ }),
/* 1 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var defineWellKnownSymbol = __webpack_require__(3);
var defineProperty = __webpack_require__(24).f;
var getOwnPropertyDescriptor = __webpack_require__(42).f;

var Symbol = globalThis.Symbol;

// `Symbol.asyncDispose` well-known symbol
// https://tc39.es/ecma262/#sec-symbol.asyncdispose
defineWellKnownSymbol('asyncDispose');

if (Symbol) {
  var descriptor = getOwnPropertyDescriptor(Symbol, 'asyncDispose');
  // workaround of NodeJS 20.4 bug
  // https://github.com/nodejs/node/issues/48699
  // and incorrect descriptor from some transpilers and userland helpers
  if (descriptor.configurable) {
    defineProperty(Symbol, 'asyncDispose', { value: descriptor.value, enumerable: false, configurable: false, writable: false });
  }
}


/***/ }),
/* 2 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var check = function (it) {
  return it && it.Math === Math && it;
};

// https://github.com/zloirock/core-js/issues/86#issuecomment-115759028
module.exports =
  // eslint-disable-next-line es/no-global-this -- safe
  check(typeof globalThis == 'object' && globalThis) ||
  check(typeof window == 'object' && window) ||
  // eslint-disable-next-line no-restricted-globals -- safe
  check(typeof self == 'object' && self) ||
  check(typeof global == 'object' && global) ||
  check(typeof this == 'object' && this) ||
  // eslint-disable-next-line no-new-func -- fallback
  (function () { return this; })() || Function('return this')();


/***/ }),
/* 3 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var path = __webpack_require__(4);
var hasOwn = __webpack_require__(5);
var wrappedWellKnownSymbolModule = __webpack_require__(11);
var defineProperty = __webpack_require__(24).f;

module.exports = function (NAME) {
  var Symbol = path.Symbol || (path.Symbol = {});
  if (!hasOwn(Symbol, NAME)) defineProperty(Symbol, NAME, {
    value: wrappedWellKnownSymbolModule.f(NAME)
  });
};


/***/ }),
/* 4 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);

module.exports = globalThis;


/***/ }),
/* 5 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var requireObjectCoercible = __webpack_require__(9);

// Rhino 1.7.15-1.9.3 `Object.hasOwn` rejects primitives.
// Use `hasOwnProperty` to avoid feature detection in this widely used helper.
var hasOwnProperty = uncurryThis({}.hasOwnProperty);

// `HasOwnProperty` abstract operation
// https://tc39.es/ecma262/#sec-hasownproperty
module.exports = function hasOwn(it, key) {
  // `hasOwnProperty` boxes primitives but can convert the key before checking `this`.
  return hasOwnProperty(requireObjectCoercible(it), key);
};


/***/ }),
/* 6 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var NATIVE_BIND = __webpack_require__(7);

var FunctionPrototype = Function.prototype;
var call = FunctionPrototype.call;
// eslint-disable-next-line es/no-function-prototype-bind -- safe
var uncurryThisWithBind = NATIVE_BIND && FunctionPrototype.bind.bind(call);

module.exports = NATIVE_BIND ? uncurryThisWithBind : function (fn) {
  return function () {
    return call.apply(fn, arguments);
  };
};


/***/ }),
/* 7 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);

module.exports = !fails(function () {
  // eslint-disable-next-line es/no-function-prototype-bind -- safe
  var test = function () { /* empty */ }.bind();
  // eslint-disable-next-line no-prototype-builtins -- safe
  return typeof test != 'function' || test.hasOwnProperty('prototype');
});


/***/ }),
/* 8 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = function (exec) {
  try {
    return !!exec();
  } catch (error) {
    return true;
  }
};


/***/ }),
/* 9 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isNullOrUndefined = __webpack_require__(10);

var $TypeError = TypeError;

// `RequireObjectCoercible` abstract operation
// https://tc39.es/ecma262/#sec-requireobjectcoercible
module.exports = function (it) {
  // Rhino 1.7.13 throws a Java exception when coercing an undefined receiver to a string
  if (isNullOrUndefined(it)) throw new $TypeError("Can't call method on " + (it === null ? 'null' : 'undefined'));
  return it;
};


/***/ }),
/* 10 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// we can't use just `it == null` since of `document.all` special case
// https://tc39.es/ecma262/#sec-islooselyequal
module.exports = function (it) {
  return it === null || it === undefined;
};


/***/ }),
/* 11 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var wellKnownSymbol = __webpack_require__(12);

exports.f = wellKnownSymbol;


/***/ }),
/* 12 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var shared = __webpack_require__(13);
var hasOwn = __webpack_require__(5);
var uid = __webpack_require__(17);
var NATIVE_SYMBOL = __webpack_require__(18);
var USE_SYMBOL_AS_UID = __webpack_require__(23);

var Symbol = globalThis.Symbol;
var WellKnownSymbolsStore = shared('wks');
var createWellKnownSymbol = USE_SYMBOL_AS_UID ? Symbol['for'] || Symbol : Symbol && Symbol.withoutSetter || uid;

module.exports = function (name) {
  if (!hasOwn(WellKnownSymbolsStore, name)) {
    WellKnownSymbolsStore[name] = NATIVE_SYMBOL && hasOwn(Symbol, name)
      ? Symbol[name]
      : createWellKnownSymbol('Symbol.' + name);
  } return WellKnownSymbolsStore[name];
};


/***/ }),
/* 13 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var store = __webpack_require__(14);
// eslint-disable-next-line es/no-object-create -- safe
var create = Object.create || Object;

module.exports = function (key, value) {
  return store[key] || (store[key] = value || create(null));
};


/***/ }),
/* 14 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var IS_PURE = __webpack_require__(15);
var globalThis = __webpack_require__(2);
var defineGlobalProperty = __webpack_require__(16);

var SHARED = '__core-js_shared__';
var store = module.exports = globalThis[SHARED] || defineGlobalProperty(SHARED, {});

(store.versions || (store.versions = [])).push({
  version: '3.52.0',
  mode: IS_PURE ? 'pure' : 'global',
  // eslint-disable-next-line no-restricted-syntax -- the copyright stays readable in the sources
  copyright: '© 2013–2025 Denis Pushkarev (zloirock.ru), 2025–2026 CoreJS Company (core-js.io). All rights reserved.',
  license: 'https://github.com/zloirock/core-js/blob/v3.52.0/LICENSE',
  source: 'https://github.com/zloirock/core-js'
});


/***/ }),
/* 15 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = false;


/***/ }),
/* 16 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);

// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;

module.exports = function (key, value) {
  try {
    defineProperty(globalThis, key, { value: value, configurable: true, writable: true });
  } catch (error) {
    globalThis[key] = value;
  } return value;
};


/***/ }),
/* 17 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

var id = 0;
var postfix = Math.random();
var toString = uncurryThis(1.1.toString);

module.exports = function (key) {
  return 'Symbol(' + (key === undefined ? '' : key) + ')_' + toString(++id + postfix, 36);
};


/***/ }),
/* 18 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-symbol -- required for testing */
var V8_VERSION = __webpack_require__(19);
var fails = __webpack_require__(8);
var globalThis = __webpack_require__(2);

var $String = globalThis.String;

// eslint-disable-next-line es/no-object-getownpropertysymbols -- required for testing
module.exports = !!Object.getOwnPropertySymbols && !fails(function () {
  var symbol = Symbol('symbol detection');
  // Chrome 38 Symbol has incorrect toString conversion
  // `get-own-property-symbols` polyfill symbols converted to object are not Symbol instances
  // nb: Do not call `String` directly to avoid this being optimized out to `symbol+''` which will,
  // of course, fail.
  return !$String(symbol) || !(Object(symbol) instanceof Symbol) ||
    // Chrome 38-40 symbols are not inherited from DOM collections prototypes to instances
    !Symbol.sham && V8_VERSION && V8_VERSION < 41;
});


/***/ }),
/* 19 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var userAgent = __webpack_require__(20);
var ENVIRONMENT = __webpack_require__(21);

var process = globalThis.process;
var Deno = globalThis.Deno;
var versions = process && process.versions || Deno && Deno.version;
// Bun is based on JavaScriptCore, but reports a V8 version for compatibility with NodeJS
var v8 = versions && ENVIRONMENT !== 'BUN' && versions.v8;
var match, version;

if (v8) {
  match = v8.split('.');
  // in old Chrome, versions of V8 isn't V8 = Chrome / 10
  // but their correct versions are not interesting for us
  version = match[0] > 0 && match[0] < 4 ? 1 : +(match[0] + match[1]);
}

// BrowserFS NodeJS `process` polyfill incorrectly set `.v8` to `0.0`
// so check `userAgent` even if `.v8` exists, but 0
if (!version && userAgent && !/Ladybird\//.test(userAgent)) {
  match = userAgent.match(/Edge\/(\d+)/);
  if (!match || match[1] >= 74) {
    match = userAgent.match(/Chrome\/(\d+)/);
    if (match) version = +match[1];
  }
}

module.exports = version;


/***/ }),
/* 20 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);

var navigator = globalThis.navigator;
var userAgent = navigator && navigator.userAgent;

module.exports = userAgent ? String(userAgent) : '';


/***/ }),
/* 21 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* global Bun, Deno -- detection */
var globalThis = __webpack_require__(2);
var userAgent = __webpack_require__(20);
var classof = __webpack_require__(22);

var userAgentStartsWith = function (string) {
  return userAgent.slice(0, string.length) === string;
};

module.exports = (function () {
  if (userAgentStartsWith('Bun/')) return 'BUN';
  if (userAgentStartsWith('Cloudflare-Workers')) return 'CLOUDFLARE';
  if (userAgentStartsWith('Deno/')) return 'DENO';
  if (userAgentStartsWith('Node.js/')) return 'NODE';
  if (globalThis.Bun && typeof Bun.version == 'string') return 'BUN';
  if (globalThis.Deno && typeof Deno.version == 'object') return 'DENO';
  if (classof(globalThis.process) === 'process') return 'NODE';
  if (globalThis.window && globalThis.document) return 'BROWSER';
  if ('ScriptApp' in globalThis && 'Utilities' in globalThis) return 'GAS';
  return 'REST';
})();


/***/ }),
/* 22 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

var toString = uncurryThis({}.toString);
var stringSlice = uncurryThis(''.slice);

module.exports = function (it) {
  return stringSlice(toString(it), 8, -1);
};


/***/ }),
/* 23 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-symbol -- required for testing */
var NATIVE_SYMBOL = __webpack_require__(18);

// eslint-disable-next-line unicorn/consistent-function-style -- Babel reads the typeof directive on declarations
function canUseSymbol() {
  '@babel/helpers - typeof';
  return !Symbol.sham && typeof Symbol.iterator == 'symbol';
}

module.exports = NATIVE_SYMBOL && canUseSymbol();


/***/ }),
/* 24 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var IE8_DOM_DEFINE = __webpack_require__(26);
var V8_PROTOTYPE_DEFINE_BUG = __webpack_require__(30);
var anObject = __webpack_require__(31);
var toPropertyKey = __webpack_require__(32);

var $TypeError = TypeError;
// eslint-disable-next-line es/no-object-defineproperty -- safe
var $defineProperty = Object.defineProperty;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var ENUMERABLE = 'enumerable';
var CONFIGURABLE = 'configurable';
var WRITABLE = 'writable';

// `Object.defineProperty` method
// https://tc39.es/ecma262/#sec-object.defineproperty
exports.f = DESCRIPTORS ? V8_PROTOTYPE_DEFINE_BUG ? function defineProperty(O, P, Attributes) {
  anObject(O);
  P = toPropertyKey(P);
  anObject(Attributes);
  if (typeof O === 'function' && P === 'prototype' && 'value' in Attributes && WRITABLE in Attributes && !Attributes[WRITABLE]) {
    var current = $getOwnPropertyDescriptor(O, P);
    if (current && current[WRITABLE]) {
      O[P] = Attributes.value;
      Attributes = {
        configurable: CONFIGURABLE in Attributes ? Attributes[CONFIGURABLE] : current[CONFIGURABLE],
        enumerable: ENUMERABLE in Attributes ? Attributes[ENUMERABLE] : current[ENUMERABLE],
        writable: false
      };
    }
  } return $defineProperty(O, P, Attributes);
} : $defineProperty : function defineProperty(O, P, Attributes) {
  anObject(O);
  P = toPropertyKey(P);
  anObject(Attributes);
  if (IE8_DOM_DEFINE) try {
    return $defineProperty(O, P, Attributes);
  } catch (error) { /* empty */ }
  if ('get' in Attributes || 'set' in Attributes) throw new $TypeError('Accessors not supported');
  if ('value' in Attributes) O[P] = Attributes.value;
  return O;
};


/***/ }),
/* 25 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);

// Detect IE8's incomplete defineProperty implementation
module.exports = !fails(function () {
  // eslint-disable-next-line es/no-object-defineproperty -- required for testing
  return Object.defineProperty({}, 1, { get: function () { return 7; } })[1] !== 7;
});


/***/ }),
/* 26 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);
var createElement = __webpack_require__(27);

// Thanks to IE8 for its funny defineProperty
module.exports = !DESCRIPTORS && !fails(function () {
  // eslint-disable-next-line es/no-object-defineproperty -- required for testing
  return Object.defineProperty(createElement('div'), 'a', {
    get: function () { return 7; }
  }).a !== 7;
});


/***/ }),
/* 27 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var isObject = __webpack_require__(28);

var document = globalThis.document;
// typeof document.createElement is 'object' in old IE
var EXISTS = isObject(document) && isObject(document.createElement);

module.exports = function (it) {
  return EXISTS ? document.createElement(it) : {};
};


/***/ }),
/* 28 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isCallable = __webpack_require__(29);

// eslint-disable-next-line unicorn/consistent-function-style -- Babel reads the typeof directive on declarations
function isObject(it) {
  '@babel/helpers - typeof';
  return typeof it == 'object' ? it !== null : isCallable(it);
}

module.exports = isObject;


/***/ }),
/* 29 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://tc39.es/ecma262/#sec-IsHTMLDDA-internal-slot
var documentAll = typeof document == 'object' && document.all;

// `IsCallable` abstract operation
// https://tc39.es/ecma262/#sec-iscallable
// eslint-disable-next-line unicorn/no-typeof-undefined -- required for testing
module.exports = typeof documentAll == 'undefined' && documentAll !== undefined ? function (argument) {
  return typeof argument == 'function' || argument === documentAll;
} : function (argument) {
  return typeof argument == 'function';
};


/***/ }),
/* 30 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);

// V8 ~ Chrome 36-
// https://issues.chromium.org/issues/41480541
module.exports = DESCRIPTORS && fails(function () {
  // eslint-disable-next-line es/no-object-defineproperty -- required for testing
  return Object.defineProperty(function () { /* empty */ }, 'prototype', {
    value: 42,
    writable: false
  }).prototype !== 42;
});


/***/ }),
/* 31 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isObject = __webpack_require__(28);

var $String = String;
var $TypeError = TypeError;

// `Assert: Type(argument) is Object`
module.exports = function (argument) {
  if (isObject(argument)) return argument;
  throw new $TypeError($String(argument) + ' is not an object');
};


/***/ }),
/* 32 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toPrimitive = __webpack_require__(33);
var isSymbol = __webpack_require__(35);

var $String = String;

// `ToPropertyKey` abstract operation
// https://tc39.es/ecma262/#sec-topropertykey
module.exports = function (argument) {
  var key = toPrimitive(argument, 'string');
  // Rhino 1.7.14 - 1.9.2 can treat a concatenated array index as a named property in Object.defineProperty.
  // https://github.com/mozilla/rhino/issues/2600
  return isSymbol(key) ? key : $String(key);
};


/***/ }),
/* 33 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var isObject = __webpack_require__(28);
var isSymbol = __webpack_require__(35);
var getMethod = __webpack_require__(38);
var ordinaryToPrimitive = __webpack_require__(41);
var wellKnownSymbol = __webpack_require__(12);

var $TypeError = TypeError;
var TO_PRIMITIVE = wellKnownSymbol('toPrimitive');

// `ToPrimitive` abstract operation
// https://tc39.es/ecma262/#sec-toprimitive
module.exports = function (input, pref) {
  if (!isObject(input) || isSymbol(input)) return input;
  var exoticToPrim = getMethod(input, TO_PRIMITIVE);
  var result;
  if (exoticToPrim !== undefined) {
    if (pref === undefined) pref = 'default';
    result = call(exoticToPrim, input, pref);
    if (!isObject(result) || isSymbol(result)) return result;
    throw new $TypeError("Can't convert object to primitive value");
  }
  if (pref === undefined) pref = 'number';
  return ordinaryToPrimitive(input, pref);
};


/***/ }),
/* 34 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var NATIVE_BIND = __webpack_require__(7);

var call = Function.prototype.call;
// eslint-disable-next-line es/no-function-prototype-bind -- safe
module.exports = NATIVE_BIND ? call.bind(call) : function () {
  return call.apply(call, arguments);
};


/***/ }),
/* 35 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var hasOwn = __webpack_require__(5);
var isObject = __webpack_require__(28);
var isPrototypeOf = __webpack_require__(37);
var shared = __webpack_require__(14);
var NATIVE_SYMBOL = __webpack_require__(18);
var USE_SYMBOL_AS_UID = __webpack_require__(23);

// eslint-disable-next-line unicorn/consistent-function-style -- Babel reads the typeof directive on declarations
function isNativeSymbol(it) {
  '@babel/helpers - typeof';
  return typeof it == 'symbol';
}

module.exports = USE_SYMBOL_AS_UID ? isNativeSymbol : function (it) {
  // Standalone well-known symbol entries can expose their string keys before Symbol is installed.
  if (typeof it === 'string') {
    var wks = shared.wks;
    for (var name in wks) {
      if (hasOwn(wks, name) && wks[name] === it) return true;
    }
    return false;
  }
  if (!isObject(it)) return false;
  if (shared.symbols) {
    // Requiring internal-state here would introduce a cycle through to-property-key.
    var state = shared.state && shared.state.get(it);
    var key = shared.keys && shared.keys.state;
    if (!state && key && hasOwn(it, key)) state = it[key];
    return !!state && state.type === 'Symbol' && state.facade === it;
  }
  // An external Symbol shim can have its own objects and no core-js registry.
  var $Symbol = NATIVE_SYMBOL && getBuiltIn('Symbol');
  return !!$Symbol && isPrototypeOf($Symbol.prototype, it);
};


/***/ }),
/* 36 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var isCallable = __webpack_require__(29);

var aFunction = function (argument) {
  return isCallable(argument) ? argument : undefined;
};

module.exports = function (namespace, method) {
  return arguments.length < 2 ? aFunction(globalThis[namespace]) : globalThis[namespace] && globalThis[namespace][method];
};


/***/ }),
/* 37 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

module.exports = uncurryThis({}.isPrototypeOf);


/***/ }),
/* 38 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aCallable = __webpack_require__(39);
var isNullOrUndefined = __webpack_require__(10);

// `GetMethod` abstract operation
// https://tc39.es/ecma262/#sec-getmethod
module.exports = function (V, P) {
  var func = V[P];
  return isNullOrUndefined(func) ? undefined : aCallable(func);
};


/***/ }),
/* 39 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isCallable = __webpack_require__(29);
var tryToString = __webpack_require__(40);

var $TypeError = TypeError;

// `Assert: IsCallable(argument) is true`
module.exports = function (argument) {
  if (isCallable(argument)) return argument;
  throw new $TypeError(tryToString(argument) + ' is not a function');
};


/***/ }),
/* 40 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $String = String;

module.exports = function (argument) {
  try {
    return $String(argument);
  } catch (error) {
    return 'Object';
  }
};


/***/ }),
/* 41 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);

var $TypeError = TypeError;

// `OrdinaryToPrimitive` abstract operation
// https://tc39.es/ecma262/#sec-ordinarytoprimitive
module.exports = function (input, pref) {
  var fn, val;
  if (pref === 'string' && isCallable(fn = input.toString) && !isObject(val = call(fn, input))) return val;
  if (isCallable(fn = input.valueOf) && !isObject(val = call(fn, input))) return val;
  if (pref !== 'string' && isCallable(fn = input.toString) && !isObject(val = call(fn, input))) return val;
  throw new $TypeError("Can't convert object to primitive value");
};


/***/ }),
/* 42 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var call = __webpack_require__(34);
var propertyIsEnumerableModule = __webpack_require__(43);
var createPropertyDescriptor = __webpack_require__(44);
var toIndexedObject = __webpack_require__(45);
var toPropertyKey = __webpack_require__(32);
var hasOwn = __webpack_require__(5);
var IE8_DOM_DEFINE = __webpack_require__(26);

// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

// `Object.getOwnPropertyDescriptor` method
// https://tc39.es/ecma262/#sec-object.getownpropertydescriptor
exports.f = DESCRIPTORS ? $getOwnPropertyDescriptor : function getOwnPropertyDescriptor(O, P) {
  O = toIndexedObject(O);
  P = toPropertyKey(P);
  if (IE8_DOM_DEFINE) try {
    return $getOwnPropertyDescriptor(O, P);
  } catch (error) { /* empty */ }
  if (hasOwn(O, P)) return createPropertyDescriptor(!call(propertyIsEnumerableModule.f, O, P), O[P]);
};


/***/ }),
/* 43 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $propertyIsEnumerable = {}.propertyIsEnumerable;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

// Nashorn ~ JDK8 bug
var NASHORN_BUG = getOwnPropertyDescriptor && !$propertyIsEnumerable.call({ 1: 2 }, 1);

// `Object.prototype.propertyIsEnumerable` method implementation
// https://tc39.es/ecma262/#sec-object.prototype.propertyisenumerable
exports.f = NASHORN_BUG ? function propertyIsEnumerable(V) {
  var descriptor = getOwnPropertyDescriptor(this, V);
  return !!descriptor && descriptor.enumerable;
} : $propertyIsEnumerable;


/***/ }),
/* 44 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = function (bitmap, value) {
  return {
    enumerable: !(bitmap & 1),
    configurable: !(bitmap & 2),
    writable: !(bitmap & 4),
    value: value
  };
};


/***/ }),
/* 45 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toObject = __webpack_require__(46);
var IndexedObject = __webpack_require__(47);
var requireObjectCoercible = __webpack_require__(9);

// Reuse ToObject unless string indices need the legacy fallback.
// IndexedObject itself must still accept nullish sources in Object.assign.
module.exports = IndexedObject === Object ? toObject : function (it) {
  return IndexedObject(requireObjectCoercible(it));
};


/***/ }),
/* 46 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isObject = __webpack_require__(28);
var requireObjectCoercible = __webpack_require__(9);

var $Object = Object;

// `ToObject` abstract operation
// https://tc39.es/ecma262/#sec-toobject
module.exports = function (argument) {
  // Rhino can report `typeof this === 'object'` even when `this === undefined`.
  requireObjectCoercible(argument);
  // In Rhino < 1.9, `Object(x)` replaces a null prototype with `Object.prototype`.
  return isObject(argument) ? argument : $Object(argument);
};


/***/ }),
/* 47 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var fails = __webpack_require__(8);
var classof = __webpack_require__(22);

var $Object = Object;
var split = uncurryThis(''.split);

// fallback for non-array-like ES3 and non-enumerable old V8 strings
module.exports = fails(function () {
  // throws an error in rhino, see https://github.com/mozilla/rhino/issues/346
  // eslint-disable-next-line no-prototype-builtins -- safe
  return !$Object('z').propertyIsEnumerable(0);
}) ? function (it) {
  return classof(it) === 'String' ? split(it, '') : $Object(it);
} : $Object;


/***/ }),
/* 48 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var defineWellKnownSymbol = __webpack_require__(3);
var defineProperty = __webpack_require__(24).f;
var getOwnPropertyDescriptor = __webpack_require__(42).f;

var Symbol = globalThis.Symbol;

// `Symbol.dispose` well-known symbol
// https://tc39.es/ecma262/#sec-symbol.dispose
defineWellKnownSymbol('dispose');

if (Symbol) {
  var descriptor = getOwnPropertyDescriptor(Symbol, 'dispose');
  // workaround of NodeJS 20.4 bug
  // https://github.com/nodejs/node/issues/48699
  // and incorrect descriptor from some transpilers and userland helpers
  if (descriptor.configurable) {
    defineProperty(Symbol, 'dispose', { value: descriptor.value, enumerable: false, configurable: false, writable: false });
  }
}


/***/ }),
/* 49 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable no-unused-vars -- required for functions `.length` */
var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var apply = __webpack_require__(75);
var wrapErrorConstructorWithCause = __webpack_require__(76);

var WEB_ASSEMBLY = 'WebAssembly';
var WebAssembly = globalThis[WEB_ASSEMBLY];

// eslint-disable-next-line es/no-error-cause -- feature detection
var FORCED = new Error('e', { cause: 7 }).cause !== 7;

var exportGlobalErrorCauseWrapper = function (ERROR_NAME, wrapper) {
  var O = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  O[ERROR_NAME] = wrapErrorConstructorWithCause(ERROR_NAME, wrapper, FORCED);
  $({ global: true, constructor: true, arity: 1, forced: FORCED }, O);
};

var exportWebAssemblyErrorCauseWrapper = function (ERROR_NAME, wrapper) {
  if (WebAssembly && WebAssembly[ERROR_NAME]) {
    var O = {};
    // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
    O[ERROR_NAME] = wrapErrorConstructorWithCause(WEB_ASSEMBLY + '.' + ERROR_NAME, wrapper, FORCED);
    $({ target: WEB_ASSEMBLY, stat: true, constructor: true, arity: 1, forced: FORCED }, O);
  }
};

// https://tc39.es/ecma262/#sec-nativeerror
exportGlobalErrorCauseWrapper('Error', function (init) {
  return function Error(message) { return apply(init, this, arguments); };
});
exportGlobalErrorCauseWrapper('EvalError', function (init) {
  return function EvalError(message) { return apply(init, this, arguments); };
});
exportGlobalErrorCauseWrapper('RangeError', function (init) {
  return function RangeError(message) { return apply(init, this, arguments); };
});
exportGlobalErrorCauseWrapper('ReferenceError', function (init) {
  return function ReferenceError(message) { return apply(init, this, arguments); };
});
exportGlobalErrorCauseWrapper('SyntaxError', function (init) {
  return function SyntaxError(message) { return apply(init, this, arguments); };
});
exportGlobalErrorCauseWrapper('TypeError', function (init) {
  return function TypeError(message) { return apply(init, this, arguments); };
});
exportGlobalErrorCauseWrapper('URIError', function (init) {
  return function URIError(message) { return apply(init, this, arguments); };
});
exportWebAssemblyErrorCauseWrapper('CompileError', function (init) {
  return function CompileError(message) { return apply(init, this, arguments); };
});
exportWebAssemblyErrorCauseWrapper('LinkError', function (init) {
  return function LinkError(message) { return apply(init, this, arguments); };
});
exportWebAssemblyErrorCauseWrapper('RuntimeError', function (init) {
  return function RuntimeError(message) { return apply(init, this, arguments); };
});


/***/ }),
/* 50 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var createNonEnumerableProperty = __webpack_require__(51);
var defineBuiltIn = __webpack_require__(52);
var defineGlobalProperty = __webpack_require__(16);
var copyConstructorProperties = __webpack_require__(60);
var isForced = __webpack_require__(74);
var isObject = __webpack_require__(28);

/*
  options.target          - name of the target object
  options.global          - target is the global object
  options.stat            - export as static methods of target
  options.proto           - export as prototype methods of target
  options.real            - real prototype method for the `pure` version
  options.forced          - export even if the native feature is available
  options.bind            - bind methods to the target, required for the `pure` version
  options.wrap            - wrap constructors to preventing global pollution, required for the `pure` version
  options.constructor     - the export is a constructor with a non-writable .prototype, otherwise .prototype is set to undefined
  options.unsafe          - use the simple assignment of property instead of defineProperty
  options.sham            - add a flag to not completely full polyfills
  options.enumerable      - export as enumerable property
  options.nonConfigurable - export as non-configurable property
  options.nonWritable     - export as non-writable property
  options.dontCallGetSet  - prevent calling a getter on target
  options.name            - the .name of the function if it does not match the key
  options.arity           - the .length of the function if it does not match its parameters
*/
module.exports = function (options, source) {
  var TARGET = options.target;
  var GLOBAL = options.global;
  var STATIC = options.stat;
  var FORCED, target, key, targetProperty, sourceProperty, descriptor;
  if (GLOBAL) {
    target = globalThis;
  } else if (STATIC) {
    target = globalThis[TARGET] || defineGlobalProperty(TARGET, {});
  } else {
    target = globalThis[TARGET] && globalThis[TARGET].prototype;
  }
  if (target) for (key in source) {
    sourceProperty = source[key];
    if (options.dontCallGetSet) {
      descriptor = getOwnPropertyDescriptor(target, key);
      targetProperty = descriptor && descriptor.value;
    } else targetProperty = target[key];
    FORCED = isForced(GLOBAL ? key : TARGET + (STATIC ? '.' : '#') + key, options.forced);
    // contained in target
    if (!FORCED && targetProperty !== undefined) {
      if (typeof sourceProperty == typeof targetProperty) continue;
      if (isObject(sourceProperty) && isObject(targetProperty)) copyConstructorProperties(sourceProperty, targetProperty);
    }
    // add a flag to not completely full polyfills
    if (options.sham || (targetProperty && targetProperty.sham)) {
      createNonEnumerableProperty(sourceProperty, 'sham', true);
    }
    defineBuiltIn(target, key, sourceProperty, options);
  }
};


/***/ }),
/* 51 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var definePropertyModule = __webpack_require__(24);
var createPropertyDescriptor = __webpack_require__(44);

module.exports = DESCRIPTORS ? function (object, key, value) {
  return definePropertyModule.f(object, key, createPropertyDescriptor(1, value));
} : function (object, key, value) {
  object[key] = value;
  return object;
};


/***/ }),
/* 52 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isCallable = __webpack_require__(29);
var definePropertyModule = __webpack_require__(24);
var makeBuiltIn = __webpack_require__(53);
var defineGlobalProperty = __webpack_require__(16);

module.exports = function (O, key, value, options) {
  if (!options) options = {};
  var simple = options.enumerable;
  var name = options.name !== undefined ? options.name : key;
  if (isCallable(value)) makeBuiltIn(value, name, options);
  if (options.global) {
    if (simple) O[key] = value;
    else defineGlobalProperty(key, value);
  } else {
    try {
      if (options.unsafe) {
        if (O[key]) simple = true;
      // In IE8- assigning to an existing built-in preserves its non-enumerability.
      // In V8 `delete` switches built-ins to the slow dictionary mode.
      } else if (simple) delete O[key];
    } catch (error) { /* empty */ }
    if (simple) O[key] = value;
    else definePropertyModule.f(O, key, {
      value: value,
      enumerable: false,
      configurable: !options.nonConfigurable,
      writable: !options.nonWritable
    });
  } return O;
};


/***/ }),
/* 53 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var fails = __webpack_require__(8);
var isCallable = __webpack_require__(29);
var hasOwn = __webpack_require__(5);
var DESCRIPTORS = __webpack_require__(25);
var CONFIGURABLE_FUNCTION_NAME = __webpack_require__(54).CONFIGURABLE;
var inspectSource = __webpack_require__(55);
var InternalStateModule = __webpack_require__(56);

var enforceInternalState = InternalStateModule.enforce;
var getInternalState = InternalStateModule.get;
var $String = String;
// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;
var stringSlice = uncurryThis(''.slice);
var replace = uncurryThis(''.replace);
var join = uncurryThis([].join);

var CONFIGURABLE_LENGTH = DESCRIPTORS && !fails(function () {
  return defineProperty(function () { /* empty */ }, 'length', { value: 8 }).length !== 8;
});

var TEMPLATE = String(String).split('String');

var makeBuiltIn = module.exports = function (value, name, options) {
  if (stringSlice($String(name), 0, 7) === 'Symbol(') {
    name = '[' + replace($String(name), /^Symbol\(([^)]*)\).*$/, '$1') + ']';
  }
  if (options && options.getter) name = 'get ' + name;
  if (options && options.setter) name = 'set ' + name;
  if (!hasOwn(value, 'name') || (CONFIGURABLE_FUNCTION_NAME && value.name !== name)) {
    if (DESCRIPTORS) defineProperty(value, 'name', { value: name, configurable: true });
    else value.name = name;
  }
  if (CONFIGURABLE_LENGTH && options && hasOwn(options, 'arity') && value.length !== options.arity) {
    defineProperty(value, 'length', { value: options.arity });
  }
  try {
    if (options && hasOwn(options, 'constructor') && options.constructor) {
      if (DESCRIPTORS) defineProperty(value, 'prototype', { writable: false });
    // in V8 ~ Chrome 53, prototypes of some methods, like `Array.prototype.values`, are non-writable
    } else if (value.prototype) value.prototype = undefined;
  } catch (error) { /* empty */ }
  var state = enforceInternalState(value);
  if (!hasOwn(state, 'source')) {
    state.source = join(TEMPLATE, typeof name == 'string' ? name : '');
  } return value;
};

// add fake Function#toString for correct work wrapped methods / constructors with methods like LoDash isNative
// eslint-disable-next-line no-extend-native -- required
Function.prototype.toString = makeBuiltIn(function toString() {
  return isCallable(this) && getInternalState(this).source || inspectSource(this);
}, 'toString');


/***/ }),
/* 54 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var hasOwn = __webpack_require__(5);

var FunctionPrototype = Function.prototype;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getDescriptor = DESCRIPTORS && Object.getOwnPropertyDescriptor;

var EXISTS = hasOwn(FunctionPrototype, 'name');
// additional protection from minified / mangled / dropped function names
var PROPER = EXISTS && function something() { /* empty */ }.name === 'something';
var CONFIGURABLE = EXISTS && (!DESCRIPTORS || (DESCRIPTORS && getDescriptor(FunctionPrototype, 'name').configurable));

module.exports = {
  EXISTS: EXISTS,
  PROPER: PROPER,
  CONFIGURABLE: CONFIGURABLE
};


/***/ }),
/* 55 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var isCallable = __webpack_require__(29);
var store = __webpack_require__(14);

var functionToString = uncurryThis(Function.toString);

// this helper broken in `core-js@3.4.1-3.4.4`, so we can't use `shared` helper
if (!isCallable(store.inspectSource)) {
  store.inspectSource = function (it) {
    return functionToString(it);
  };
}

module.exports = store.inspectSource;


/***/ }),
/* 56 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var NATIVE_WEAK_MAP = __webpack_require__(57);
var globalThis = __webpack_require__(2);
var isObject = __webpack_require__(28);
var createNonEnumerableProperty = __webpack_require__(51);
var hasOwn = __webpack_require__(5);
var shared = __webpack_require__(14);
var sharedKey = __webpack_require__(58);
var hiddenKeys = __webpack_require__(59);

var OBJECT_ALREADY_INITIALIZED = 'Object already initialized';
var TypeError = globalThis.TypeError;
var WeakMap = globalThis.WeakMap;
var set, get, has;

var enforce = function (it) {
  return has(it) ? get(it) : set(it, {});
};

var getterFor = function (TYPE) {
  return function (it) {
    var state;
    if (!isObject(it) || (state = get(it)).type !== TYPE) {
      throw new TypeError('Incompatible receiver, ' + TYPE + ' required');
    } return state;
  };
};

if (NATIVE_WEAK_MAP || shared.state) {
  var store = shared.state || (shared.state = new WeakMap());
  /* eslint-disable no-self-assign -- prototype methods protection */
  store.get = store.get;
  store.has = store.has;
  store.set = store.set;
  /* eslint-enable no-self-assign -- prototype methods protection */
  set = function (it, metadata) {
    if (store.has(it)) throw new TypeError(OBJECT_ALREADY_INITIALIZED);
    metadata.facade = it;
    store.set(it, metadata);
    return metadata;
  };
  get = function (it) {
    return store.get(it) || {};
  };
  has = function (it) {
    return store.has(it);
  };
} else {
  var STATE = sharedKey('state');
  hiddenKeys[STATE] = true;
  set = function (it, metadata) {
    if (hasOwn(it, STATE)) throw new TypeError(OBJECT_ALREADY_INITIALIZED);
    metadata.facade = it;
    createNonEnumerableProperty(it, STATE, metadata);
    return metadata;
  };
  get = function (it) {
    return hasOwn(it, STATE) ? it[STATE] : {};
  };
  has = function (it) {
    return hasOwn(it, STATE);
  };
}

module.exports = {
  set: set,
  get: get,
  has: has,
  enforce: enforce,
  getterFor: getterFor
};


/***/ }),
/* 57 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var isCallable = __webpack_require__(29);

var WeakMap = globalThis.WeakMap;

module.exports = isCallable(WeakMap) && /native code/.test(String(WeakMap));


/***/ }),
/* 58 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var shared = __webpack_require__(13);
var uid = __webpack_require__(17);

var keys = shared('keys');

module.exports = function (key) {
  return keys[key] || (keys[key] = uid(key));
};


/***/ }),
/* 59 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove the fallback in `core-js@4`
module.exports = Object.create ? Object.create(null) : {};


/***/ }),
/* 60 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var hasOwn = __webpack_require__(5);
var ownKeys = __webpack_require__(61);
var getOwnPropertyDescriptorModule = __webpack_require__(42);
var definePropertyModule = __webpack_require__(24);

module.exports = function (target, source, exceptions) {
  var keys = ownKeys(source);
  var defineProperty = definePropertyModule.f;
  var getOwnPropertyDescriptor = getOwnPropertyDescriptorModule.f;
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    if (!hasOwn(target, key) && !(exceptions && hasOwn(exceptions, key))) {
      defineProperty(target, key, getOwnPropertyDescriptor(source, key));
    }
  }
};


/***/ }),
/* 61 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var V8_NAMES_ORDER_BUG = __webpack_require__(62);
var getOwnPropertyNamesModule = __webpack_require__(63);
var getOwnPropertySymbolsModule = __webpack_require__(73);
var anObject = __webpack_require__(31);

var result = globalThis.Reflect && globalThis.Reflect.ownKeys;

if (!result) {
  var $String = String;
  var concat = uncurryThis([].concat);
  // eslint-disable-next-line es/no-object-keys -- safe
  var nativeObjectKeys = Object.keys;
  // eslint-disable-next-line es/no-object-create -- safe
  var nativeObjectCreate = Object.create;

  // True when `names` already matches `Object.keys` order (or has <= 1 non-index key) without migrating `it`.
  var hasOrderedNames = function (it, names) {
    var length = names.length;
    if (length < 2) return true;
    var key = names[length - 2];
    var number = key >>> 0;
    if ($String(number) === key && number !== 0xFFFFFFFF) return true;
    var keys = nativeObjectKeys(it);
    if (keys.length !== length) return false;
    for (var index = 0; index < length; index++) {
      if (names[index] !== keys[index]) return false;
    }
    return true;
  };

  // all object keys, includes non-enumerable and symbols
  result = function ownKeys(it) {
    anObject(it);
    var names = getOwnPropertyNamesModule.f(it);
    var getOwnPropertySymbols = getOwnPropertySymbolsModule.f;
    var symbols = getOwnPropertySymbols ? getOwnPropertySymbols(it) : null;
    if (V8_NAMES_ORDER_BUG && it !== globalThis) {
      var namesOrdered = hasOrderedNames(it, names);
      var symbolsUnordered = symbols && symbols.length > 1;
      if (!namesOrdered || symbolsUnordered) {
        // Using `it` as a prototype triggers V8 `MigrateSlowToFast`, restoring exact creation order
        // for strings, non-enumerables, and symbols up to V8's fast-property limit (~1022 properties).
        nativeObjectCreate(it);
        if (!namesOrdered) names = getOwnPropertyNamesModule.f(it);
        if (symbolsUnordered) symbols = getOwnPropertySymbols(it);
      }
    }
    return symbols && symbols.length ? concat(names, symbols) : names;
  };
}

module.exports = result;


/***/ }),
/* 62 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);

// `Object.getOwnPropertyNames` in V8 < 4.9 (Chrome < 49, Node < 6) returns dictionary keys in hash table order.
module.exports = DESCRIPTORS && fails(function () {
  var object = { _: 0 };
  var keys = 'qwertyuiopasdfghjklz';
  var index = 0;
  while (index < keys.length) object[keys.charAt(index)] = index++;
  delete object._;
  // eslint-disable-next-line es/no-object-getownpropertynames -- required for testing
  return Object.getOwnPropertyNames(object).join('') !== keys;
});


/***/ }),
/* 63 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var getBuiltIn = __webpack_require__(36);
var toIndexedObject = __webpack_require__(45);
var internalObjectKeys = __webpack_require__(64);
var enumBugKeys = __webpack_require__(72);

// eslint-disable-next-line es/no-object-getownpropertynames -- safe
var nativeGetOwnPropertyNames = Object.getOwnPropertyNames;
var ownKeys = getBuiltIn('Reflect', 'ownKeys');
var Proxy = getBuiltIn('Proxy');
var iterator = Proxy && getBuiltIn('Symbol', 'iterator');
var hiddenKeys = enumBugKeys.concat('length', 'prototype');

// Rhino throws if a proxy's ownKeys trap reports a symbol.
var PROXY_SYMBOL_BUG = ownKeys && typeof iterator == 'symbol' && !fails(function () {
  var proxy = new Proxy({}, { ownKeys: function () { return [iterator]; } });
  return !fails(function () { return nativeGetOwnPropertyNames(proxy).length; }) || ownKeys(proxy)[0] !== iterator;
});

// `Object.getOwnPropertyNames` method
// https://tc39.es/ecma262/#sec-object.getownpropertynames
exports.f = PROXY_SYMBOL_BUG ? function getOwnPropertyNames(O) {
  var keys = ownKeys(toIndexedObject(O));
  var length = 0;
  for (var i = 0; i < keys.length; i++) {
    if (typeof keys[i] == 'string') keys[length++] = keys[i];
  }
  keys.length = length;
  return keys;
} : nativeGetOwnPropertyNames || function getOwnPropertyNames(O) {
  return internalObjectKeys(O, hiddenKeys);
};


/***/ }),
/* 64 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var hasOwn = __webpack_require__(5);
var toIndexedObject = __webpack_require__(45);
var indexOf = __webpack_require__(65).indexOf;
var hiddenKeys = __webpack_require__(59);

var push = uncurryThis([].push);

module.exports = function (object, names) {
  var O = toIndexedObject(object);
  var i = 0;
  var result = [];
  var key;
  for (key in O) !hasOwn(hiddenKeys, key) && hasOwn(O, key) && push(result, key);
  // Don't enum bug & hidden keys
  while (names.length > i) if (hasOwn(O, key = names[i++])) {
    ~indexOf(result, key) || push(result, key);
  }
  return result;
};


/***/ }),
/* 65 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var hasIndex = __webpack_require__(66);
var toIndexedObject = __webpack_require__(45);
var toAbsoluteIndex = __webpack_require__(67);
var lengthOfArrayLike = __webpack_require__(70);

// `Array.prototype.{ indexOf, includes }` methods implementation
var createMethod = function (IS_INCLUDES) {
  return function ($this, el, fromIndex) {
    var O = toIndexedObject($this);
    var length = lengthOfArrayLike(O);
    if (length === 0) return !IS_INCLUDES && -1;
    var index = toAbsoluteIndex(fromIndex, length);
    var value;
    // Array#includes uses SameValueZero equality algorithm
    // eslint-disable-next-line no-self-compare -- NaN check
    if (IS_INCLUDES && el !== el) while (length > index) {
      value = O[index++];
      // eslint-disable-next-line no-self-compare -- NaN check
      if (value !== value) return true;
    // Array#indexOf ignores holes, Array#includes - not
    } else for (;length > index; index++) {
      if ((IS_INCLUDES || hasIndex(O, index)) && O[index] === el) return IS_INCLUDES || index || 0;
    } return !IS_INCLUDES && -1;
  };
};

module.exports = {
  // `Array.prototype.includes` method
  // https://tc39.es/ecma262/#sec-array.prototype.includes
  includes: createMethod(true),
  // `Array.prototype.indexOf` method
  // https://tc39.es/ecma262/#sec-array.prototype.indexof
  indexOf: createMethod(false)
};


/***/ }),
/* 66 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $String = String;

// V8 3.31 - 4.6 (Chrome 41-46, io.js 1-3, Node 4-5) skips inherited indices
// beyond the length of a packed array when the key is a number.
// Introduced by the splice optimization in https://issues.chromium.org/42207024#comment5
// Removed from `in` in V8 4.7 by https://github.com/v8/v8/commit/3dc9b122fa9f7d551e05f5b9d7415bcfdcac92db
// V8 fixed the same check in its array methods separately in https://github.com/v8/v8/commit/01d228f3cd0125250bb94f1330f9c697568a4768
var NEEDS_STRING = true;
try {
  var array = [];
  var prototype = { 0: 1 };
  // eslint-disable-next-line es/no-object-setprototypeof -- detection
  var setPrototypeOf = Object.setPrototypeOf;
  if (setPrototypeOf) setPrototypeOf(array, prototype);
  // eslint-disable-next-line no-proto -- fallback for engines without Object.setPrototypeOf
  else array.__proto__ = prototype;
  // With both setters missing, the literal still inherits in V8. IE <= 10 treats __proto__ as an own key.
  NEEDS_STRING = '0' in array ? !(0 in array) : '0' in { __proto__: prototype };
} catch (error) { /* empty */ }

module.exports = function (object, index) {
  return (NEEDS_STRING ? $String(index) : index) in object;
};


/***/ }),
/* 67 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toIntegerOrInfinity = __webpack_require__(68);

var max = Math.max;
var min = Math.min;

// Helper for a popular repeating case of the spec:
// Let integer be ? ToInteger(index).
// If integer < 0, let result be max((length + integer), 0); else let result be min(integer, length).
module.exports = function (index, length) {
  var integer = toIntegerOrInfinity(index);
  return integer < 0 ? max(integer + length, 0) : min(integer, length);
};


/***/ }),
/* 68 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var trunc = __webpack_require__(69);

// `ToIntegerOrInfinity` abstract operation
// https://tc39.es/ecma262/#sec-tointegerorinfinity
module.exports = function (argument) {
  var number = +argument;
  // eslint-disable-next-line no-self-compare -- NaN check
  return number !== number || number === 0 ? 0 : trunc(number);
};


/***/ }),
/* 69 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ceil = Math.ceil;
var floor = Math.floor;

// `Math.trunc` method
// https://tc39.es/ecma262/#sec-math.trunc
// eslint-disable-next-line es/no-math-trunc -- safe
module.exports = Math.trunc || function trunc(x) {
  var n = +x;
  return (n > 0 ? floor : ceil)(n);
};


/***/ }),
/* 70 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toLength = __webpack_require__(71);

// `LengthOfArrayLike` abstract operation
// https://tc39.es/ecma262/#sec-lengthofarraylike
module.exports = function (obj) {
  return toLength(obj.length);
};


/***/ }),
/* 71 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toIntegerOrInfinity = __webpack_require__(68);

var min = Math.min;

// `ToLength` abstract operation
// https://tc39.es/ecma262/#sec-tolength
module.exports = function (argument) {
  var len = toIntegerOrInfinity(argument);
  return len > 0 ? min(len, 0x1FFFFFFFFFFFFF) : 0; // 2 ** 53 - 1 == 9007199254740991
};


/***/ }),
/* 72 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// IE8- don't enum bug keys
module.exports = [
  'constructor',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
  'toString',
  'valueOf'
];


/***/ }),
/* 73 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
exports.f = Object.getOwnPropertySymbols;


/***/ }),
/* 74 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var isCallable = __webpack_require__(29);

var replacement = /#|\.prototype\./;

var isForced = function (feature, detection) {
  var value = data[normalize(feature)];
  return value === POLYFILL ? true
    : value === NATIVE ? false
    : isCallable(detection) ? fails(detection)
    : !!detection;
};

var normalize = isForced.normalize = function (string) {
  return String(string).replace(replacement, '.').toLowerCase();
};

var data = isForced.data = {};
var NATIVE = isForced.NATIVE = 'N';
var POLYFILL = isForced.POLYFILL = 'P';

module.exports = isForced;


/***/ }),
/* 75 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var NATIVE_BIND = __webpack_require__(7);

var FunctionPrototype = Function.prototype;
var apply = FunctionPrototype.apply;
var call = FunctionPrototype.call;

// eslint-disable-next-line es/no-function-prototype-bind, es/no-reflect -- safe
module.exports = typeof Reflect == 'object' && Reflect.apply || (NATIVE_BIND ? call.bind(apply) : function () {
  return call.apply(apply, arguments);
});


/***/ }),
/* 76 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var hasOwn = __webpack_require__(5);
var createNonEnumerableProperty = __webpack_require__(51);
var isPrototypeOf = __webpack_require__(37);
var setPrototypeOf = __webpack_require__(77);
var copyConstructorProperties = __webpack_require__(60);
var proxyAccessor = __webpack_require__(81);
var inheritIfRequired = __webpack_require__(82);
var normalizeStringArgument = __webpack_require__(83);
var installErrorCause = __webpack_require__(85);
var installErrorStack = __webpack_require__(86);
var DESCRIPTORS = __webpack_require__(25);
var IS_PURE = __webpack_require__(15);

module.exports = function (FULL_NAME, wrapper, FORCED, IS_AGGREGATE_ERROR) {
  var STACK_TRACE_LIMIT = 'stackTraceLimit';
  var OPTIONS_POSITION = IS_AGGREGATE_ERROR ? 2 : 1;
  var path = FULL_NAME.split('.');
  var ERROR_NAME = path[path.length - 1];
  var OriginalError = getBuiltIn.apply(null, path);

  if (!OriginalError) return;

  var OriginalErrorPrototype = OriginalError.prototype;

  // V8 9.3- bug https://issues.chromium.org/issues/42201981
  if (!IS_PURE && hasOwn(OriginalErrorPrototype, 'cause')) delete OriginalErrorPrototype.cause;

  if (!FORCED) return OriginalError;

  var BaseError = getBuiltIn('Error');

  var WrappedError = wrapper(function (a, b) {
    var message = normalizeStringArgument(IS_AGGREGATE_ERROR ? b : a, undefined);
    var result = IS_AGGREGATE_ERROR ? new OriginalError(a) : new OriginalError();
    if (message !== undefined) createNonEnumerableProperty(result, 'message', message);
    installErrorStack(result, WrappedError, 2);
    if (this && isPrototypeOf(OriginalErrorPrototype, this)) inheritIfRequired(result, this, WrappedError);
    if (arguments.length > OPTIONS_POSITION) installErrorCause(result, arguments[OPTIONS_POSITION]);
    return result;
  });

  WrappedError.prototype = OriginalErrorPrototype;

  if (ERROR_NAME !== 'Error') {
    if (setPrototypeOf) setPrototypeOf(WrappedError, BaseError);
    else copyConstructorProperties(WrappedError, BaseError, { name: true });
  } else if (DESCRIPTORS && STACK_TRACE_LIMIT in OriginalError) {
    proxyAccessor(WrappedError, OriginalError, STACK_TRACE_LIMIT);
    proxyAccessor(WrappedError, OriginalError, 'prepareStackTrace');
  }

  copyConstructorProperties(WrappedError, OriginalError);

  if (!IS_PURE) try {
    // Safari 13- bug: WebAssembly errors does not have a proper `.name`
    if (OriginalErrorPrototype.name !== ERROR_NAME) {
      createNonEnumerableProperty(OriginalErrorPrototype, 'name', ERROR_NAME);
    }
    OriginalErrorPrototype.constructor = WrappedError;
  } catch (error) { /* empty */ }

  return WrappedError;
};


/***/ }),
/* 77 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable no-proto -- safe */
var uncurryThisAccessor = __webpack_require__(78);
var isObject = __webpack_require__(28);
var requireObjectCoercible = __webpack_require__(9);
var aPossiblePrototype = __webpack_require__(79);

// `Object.setPrototypeOf` method
// https://tc39.es/ecma262/#sec-object.setprototypeof
// Works with __proto__ only. Old v8 can't work with null proto objects.
// eslint-disable-next-line es/no-object-setprototypeof -- safe
module.exports = Object.setPrototypeOf || ('__proto__' in {} ? function () {
  var CORRECT_SETTER = false;
  var test = {};
  var setter;
  try {
    setter = uncurryThisAccessor(Object.prototype, '__proto__', 'set');
    setter(test, []);
    CORRECT_SETTER = test instanceof Array;
  } catch (error) { /* empty */ }
  return function setPrototypeOf(O, proto) {
    requireObjectCoercible(O);
    aPossiblePrototype(proto);
    if (!isObject(O)) return O;
    if (CORRECT_SETTER) setter(O, proto);
    else O.__proto__ = proto;
    return O;
  };
}() : undefined);


/***/ }),
/* 78 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var aCallable = __webpack_require__(39);

module.exports = function (object, key, method) {
  try {
    // eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
    return uncurryThis(aCallable(Object.getOwnPropertyDescriptor(object, key)[method]));
  } catch (error) { /* empty */ }
};


/***/ }),
/* 79 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isPossiblePrototype = __webpack_require__(80);

var $String = String;
var $TypeError = TypeError;

module.exports = function (argument) {
  if (isPossiblePrototype(argument)) return argument;
  throw new $TypeError("Can't set " + $String(argument) + ' as a prototype');
};


/***/ }),
/* 80 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isObject = __webpack_require__(28);

module.exports = function (argument) {
  return isObject(argument) || argument === null;
};


/***/ }),
/* 81 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineProperty = __webpack_require__(24).f;

module.exports = function (Target, Source, key) {
  key in Target || defineProperty(Target, key, {
    configurable: true,
    get: function () { return Source[key]; },
    set: function (it) { Source[key] = it; }
  });
};


/***/ }),
/* 82 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);
var setPrototypeOf = __webpack_require__(77);

// makes subclassing work correct for wrapped built-ins
module.exports = function ($this, dummy, Wrapper) {
  var NewTarget, NewTargetPrototype;
  if (
    // it can work only with native `setPrototypeOf`
    setPrototypeOf &&
    // we haven't completely correct pre-ES6 way for getting `new.target`, so use this
    isCallable(NewTarget = dummy.constructor) &&
    NewTarget !== Wrapper &&
    isObject(NewTargetPrototype = NewTarget.prototype) &&
    NewTargetPrototype !== Wrapper.prototype
  ) setPrototypeOf($this, NewTargetPrototype);
  return $this;
};


/***/ }),
/* 83 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toString = __webpack_require__(84);

module.exports = function (argument, $default) {
  return argument === undefined ? arguments.length < 2 ? '' : $default : toString(argument);
};


/***/ }),
/* 84 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var isObject = __webpack_require__(28);
var isSymbol = __webpack_require__(35);
var toPrimitive = __webpack_require__(33);
var USE_SYMBOL_AS_UID = __webpack_require__(23);

var $Object = Object;
var $String = String;
var $TypeError = TypeError;

// ChakraCore converts `Object(Symbol())` via `String()` without calling `ToPrimitive`
var BROKEN_BOXED_SYMBOL = USE_SYMBOL_AS_UID && !fails(function () {
  // eslint-disable-next-line es/no-symbol -- guarded by USE_SYMBOL_AS_UID
  $String($Object(Symbol('toString detection')));
});

module.exports = function (argument) {
  if (typeof argument == 'string') return argument;
  if (BROKEN_BOXED_SYMBOL && isObject(argument)) argument = toPrimitive(argument, 'string');
  if (isSymbol(argument)) throw new $TypeError('Cannot convert a Symbol value to a string');
  return $String(argument);
};


/***/ }),
/* 85 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isObject = __webpack_require__(28);
var createNonEnumerableProperty = __webpack_require__(51);

// `InstallErrorCause` abstract operation
// https://tc39.es/ecma262/#sec-installerrorcause
module.exports = function (O, options) {
  if (isObject(options) && 'cause' in options) {
    createNonEnumerableProperty(O, 'cause', options.cause);
  }
};


/***/ }),
/* 86 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var createNonEnumerableProperty = __webpack_require__(51);
var clearErrorStack = __webpack_require__(87);
var ERROR_STACK_INSTALLABLE = __webpack_require__(88);

// non-standard V8
// eslint-disable-next-line es/no-nonstandard-error-properties -- safe
var captureStackTrace = Error.captureStackTrace;

module.exports = function (error, C, dropEntries) {
  if (ERROR_STACK_INSTALLABLE) {
    if (captureStackTrace) captureStackTrace(error, C);
    else createNonEnumerableProperty(error, 'stack', clearErrorStack(error.stack, dropEntries));
  }
};


/***/ }),
/* 87 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

var $Error = Error;
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);

var TEST = (function (arg) { return String(new $Error(arg).stack); })('zxcasd');
// eslint-disable-next-line redos/no-vulnerable -- safe
var V8_OR_CHAKRA_STACK_ENTRY = /\n\s*at [^:]*:[^\n]*/;
var IS_V8_OR_CHAKRA_STACK = V8_OR_CHAKRA_STACK_ENTRY.test(TEST);
// Rhino has similar stack frames but no header.
var HAS_STACK_HEADER = indexOf(TEST, 'zxcasd') !== -1;

module.exports = function (stack, dropEntries, header) {
  if (IS_V8_OR_CHAKRA_STACK && typeof stack == 'string' && !$Error.prepareStackTrace) {
    // Lines in the exception name or message can look like stack frames.
    var index = -1;
    var start = 0;
    if (header && HAS_STACK_HEADER) while ((index = indexOf(header, '\n', index + 1)) !== -1) {
      start = indexOf(stack, '\n', start) + 1;
      if (!start) return stack;
    }
    var frames = start ? stringSlice(stack, start) : stack;
    while (dropEntries--) frames = replace(frames, V8_OR_CHAKRA_STACK_ENTRY, '');
    return start ? stringSlice(stack, 0, start) + frames : frames;
  } return stack;
};

// Without captureStackTrace the cause wrapper formats the stack before DOMException can set the name.
module.exports.UnwrappedError = $Error.captureStackTrace ? undefined : $Error;


/***/ }),
/* 88 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var createPropertyDescriptor = __webpack_require__(44);

module.exports = !fails(function () {
  var error = new Error('a');
  if (!('stack' in error)) return true;
  // eslint-disable-next-line es/no-object-defineproperty -- safe
  Object.defineProperty(error, 'stack', createPropertyDescriptor(1, 7));
  return error.stack !== 7;
});


/***/ }),
/* 89 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var isObject = __webpack_require__(28);
var classof = __webpack_require__(90);
var fails = __webpack_require__(8);

var ERROR = 'Error';
var DOM_EXCEPTION = 'DOMException';
// eslint-disable-next-line es/no-object-setprototypeof, no-proto -- safe
var PROTOTYPE_SETTING_AVAILABLE = Object.setPrototypeOf || {}.__proto__;

var DOMException = getBuiltIn(DOM_EXCEPTION);
var $Error = Error;
// eslint-disable-next-line es/no-error-iserror -- safe
var $isError = $Error.isError;

var FORCED = !$isError || !PROTOTYPE_SETTING_AVAILABLE || fails(function () {
  // Bun, isNativeError-based implementations, some buggy structuredClone-based implementations, etc.
  // https://github.com/oven-sh/bun/issues/15821
  return (DOMException && !$isError(new DOMException(DOM_EXCEPTION))) ||
    // structuredClone-based implementations
    // eslint-disable-next-line es/no-error-cause -- detection
    !$isError(new $Error(ERROR, { cause: function () { /* empty */ } })) ||
    // instanceof-based and FF Error#stack-based implementations
    $isError(getBuiltIn('Object', 'create')($Error.prototype));
});

// `Error.isError` method
// https://tc39.es/ecma262/#sec-error.iserror
$({ target: 'Error', stat: true, sham: true, forced: FORCED }, {
  isError: function isError(arg) {
    if (!isObject(arg)) return false;
    var tag = classof(arg);
    return tag === ERROR || tag === DOM_EXCEPTION;
  }
});


/***/ }),
/* 90 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var TO_STRING_TAG_SUPPORT = __webpack_require__(91);
var isCallable = __webpack_require__(29);
var classofRaw = __webpack_require__(22);
var wellKnownSymbol = __webpack_require__(12);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var $Object = Object;

// ES3 wrong here
var CORRECT_ARGUMENTS = classofRaw(function () { return arguments; }()) === 'Arguments';

// fallback for IE11 Script Access Denied error
var tryGet = function (it, key) {
  try {
    return it[key];
  } catch (error) { /* empty */ }
};

// getting tag from ES6+ `Object.prototype.toString`
module.exports = TO_STRING_TAG_SUPPORT ? classofRaw : function (it) {
  var O, tag, result;
  return it === undefined ? 'Undefined' : it === null ? 'Null'
    // @@toStringTag case
    : typeof (tag = tryGet(O = $Object(it), TO_STRING_TAG)) == 'string' ? tag
    // builtinTag case
    : CORRECT_ARGUMENTS ? classofRaw(O)
    // ES3 arguments fallback
    : (result = classofRaw(O)) === 'Object' && isCallable(O.callee) ? 'Arguments' : result;
};


/***/ }),
/* 91 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var wellKnownSymbol = __webpack_require__(12);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var test = {};
// eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
test[TO_STRING_TAG] = 'z';

module.exports = String(test) === '[object z]';


/***/ }),
/* 92 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's replaced to module below
__webpack_require__(93);


/***/ }),
/* 93 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isPrototypeOf = __webpack_require__(37);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var copyConstructorProperties = __webpack_require__(60);
var create = __webpack_require__(96);
var createNonEnumerableProperty = __webpack_require__(51);
var createPropertyDescriptor = __webpack_require__(44);
var installErrorCause = __webpack_require__(85);
var installErrorStack = __webpack_require__(86);
var iterate = __webpack_require__(100);
var normalizeStringArgument = __webpack_require__(83);
var wellKnownSymbol = __webpack_require__(12);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var $Error = Error;
var push = [].push;

var $AggregateError = function AggregateError(errors, message /* , options */) {
  var isInstance = isPrototypeOf(AggregateErrorPrototype, this);
  var that;
  if (setPrototypeOf) {
    that = setPrototypeOf(new $Error(), isInstance ? getPrototypeOf(this) : AggregateErrorPrototype);
  } else {
    that = isInstance ? this : create(AggregateErrorPrototype);
    createNonEnumerableProperty(that, TO_STRING_TAG, 'Error');
  }
  if (message !== undefined) createNonEnumerableProperty(that, 'message', normalizeStringArgument(message));
  installErrorStack(that, $AggregateError, 1);
  if (arguments.length > 2) installErrorCause(that, arguments[2]);
  var errorsArray = [];
  iterate(errors, push, { that: errorsArray });
  createNonEnumerableProperty(that, 'errors', errorsArray);
  return that;
};

if (setPrototypeOf) setPrototypeOf($AggregateError, $Error);
else copyConstructorProperties($AggregateError, $Error, { name: true });

var AggregateErrorPrototype = $AggregateError.prototype = create($Error.prototype, {
  constructor: createPropertyDescriptor(1, $AggregateError),
  message: createPropertyDescriptor(1, ''),
  name: createPropertyDescriptor(1, 'AggregateError')
});

// `AggregateError` constructor
// https://tc39.es/ecma262/#sec-aggregate-error-constructor
$({ global: true, constructor: true, arity: 2 }, {
  AggregateError: $AggregateError
});


/***/ }),
/* 94 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var hasOwn = __webpack_require__(5);
var isCallable = __webpack_require__(29);
var toObject = __webpack_require__(46);
var sharedKey = __webpack_require__(58);
var CORRECT_PROTOTYPE_GETTER = __webpack_require__(95);

var IE_PROTO = sharedKey('IE_PROTO');
var $Object = Object;
var ObjectPrototype = $Object.prototype;

// `Object.getPrototypeOf` method
// https://tc39.es/ecma262/#sec-object.getprototypeof
// eslint-disable-next-line es/no-object-getprototypeof -- safe
module.exports = CORRECT_PROTOTYPE_GETTER ? $Object.getPrototypeOf : function (O) {
  var object = toObject(O);
  if (hasOwn(object, IE_PROTO)) return object[IE_PROTO];
  var constructor = object.constructor;
  if (isCallable(constructor) && object instanceof constructor) {
    return constructor.prototype;
  } return object instanceof $Object ? ObjectPrototype : null;
};


/***/ }),
/* 95 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);

module.exports = !fails(function () {
  var F = function () { /* empty */ };
  F.prototype.constructor = null;
  // eslint-disable-next-line es/no-object-getprototypeof -- required for testing
  return Object.getPrototypeOf(new F()) !== F.prototype;
});


/***/ }),
/* 96 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* global ActiveXObject -- old IE, WSH */
var anObject = __webpack_require__(31);
var definePropertiesModule = __webpack_require__(97);
var enumBugKeys = __webpack_require__(72);
var hiddenKeys = __webpack_require__(59);
var html = __webpack_require__(99);
var documentCreateElement = __webpack_require__(27);
var sharedKey = __webpack_require__(58);

var GT = '>';
var LT = '<';
var PROTOTYPE = 'prototype';
var SCRIPT = 'script';
var IE_PROTO = sharedKey('IE_PROTO');

var EmptyConstructor = function () { /* empty */ };

var scriptTag = function (content) {
  return LT + SCRIPT + GT + content + LT + '/' + SCRIPT + GT;
};

// Create object with fake `null` prototype: use ActiveX Object with cleared prototype
var NullProtoObjectViaActiveX = function (activeXDocument) {
  activeXDocument.write(scriptTag(''));
  activeXDocument.close();
  var temp = activeXDocument.parentWindow.Object;
  // eslint-disable-next-line no-useless-assignment -- avoid memory leak
  activeXDocument = null;
  return temp;
};

// Create object with fake `null` prototype: use iframe Object with cleared prototype
var NullProtoObjectViaIFrame = function () {
  // Thrash, waste and sodomy: IE GC bug
  var iframe = documentCreateElement('iframe');
  var JS = 'java' + SCRIPT + ':';
  var iframeDocument;
  iframe.style.display = 'none';
  html.appendChild(iframe);
  // https://github.com/zloirock/core-js/issues/475
  iframe.src = String(JS);
  iframeDocument = iframe.contentWindow.document;
  iframeDocument.open();
  iframeDocument.write(scriptTag('document.F=Object'));
  iframeDocument.close();
  return iframeDocument.F;
};

// Check for document.domain and active x support
// No need to use active x approach when document.domain is not set
// see https://github.com/es-shims/es5-shim/issues/150
// variation of https://github.com/es-shims/es5-shim/commit/4f738ac066346
// avoid IE GC bug
var activeXDocument;
var NullProtoObject = function () {
  try {
    activeXDocument = new ActiveXObject('htmlfile');
  } catch (error) { /* ignore */ }
  NullProtoObject = typeof document == 'undefined' || document.domain && activeXDocument
    ? NullProtoObjectViaActiveX(activeXDocument) // old IE, WSH
    : NullProtoObjectViaIFrame();
  var length = enumBugKeys.length;
  while (length--) delete NullProtoObject[PROTOTYPE][enumBugKeys[length]];
  return NullProtoObject();
};

hiddenKeys[IE_PROTO] = true;

// `Object.create` method
// https://tc39.es/ecma262/#sec-object.create
// eslint-disable-next-line es/no-object-create -- safe
module.exports = Object.create || function create(O, Properties) {
  var result;
  if (O !== null) {
    EmptyConstructor[PROTOTYPE] = anObject(O);
    result = new EmptyConstructor();
    EmptyConstructor[PROTOTYPE] = null;
    // add "__proto__" for Object.getPrototypeOf polyfill
    result[IE_PROTO] = O;
  } else result = NullProtoObject();
  return Properties === undefined ? result : definePropertiesModule.f(result, Properties);
};


/***/ }),
/* 97 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var V8_PROTOTYPE_DEFINE_BUG = __webpack_require__(30);
var definePropertyModule = __webpack_require__(24);
var anObject = __webpack_require__(31);
var toIndexedObject = __webpack_require__(45);
var objectKeys = __webpack_require__(98);

// `Object.defineProperties` method
// https://tc39.es/ecma262/#sec-object.defineproperties
// eslint-disable-next-line es/no-object-defineproperties -- safe
exports.f = DESCRIPTORS && !V8_PROTOTYPE_DEFINE_BUG ? Object.defineProperties : function defineProperties(O, Properties) {
  anObject(O);
  var props = toIndexedObject(Properties);
  var keys = objectKeys(Properties);
  var length = keys.length;
  var index = 0;
  var key;
  while (length > index) definePropertyModule.f(O, key = keys[index++], props[key]);
  return O;
};


/***/ }),
/* 98 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var internalObjectKeys = __webpack_require__(64);
var enumBugKeys = __webpack_require__(72);

// `Object.keys` method
// https://tc39.es/ecma262/#sec-object.keys
// Without descriptors, hidden metadata keys are enumerable, so do not reuse a pre-existing
// `Object.keys` (for example from another `core-js` copy or a third-party shim) that cannot hide ours.
// eslint-disable-next-line es/no-object-keys -- safe
module.exports = (DESCRIPTORS && Object.keys) || function keys(O) {
  return internalObjectKeys(O, enumBugKeys);
};


/***/ }),
/* 99 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);

module.exports = getBuiltIn('document', 'documentElement');


/***/ }),
/* 100 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var bind = __webpack_require__(101);
var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var tryToString = __webpack_require__(40);
var isArrayIteratorMethod = __webpack_require__(103);
var lengthOfArrayLike = __webpack_require__(70);
var isPrototypeOf = __webpack_require__(37);
var getIterator = __webpack_require__(105);
var getIteratorMethod = __webpack_require__(106);
var iteratorClose = __webpack_require__(107);

var $TypeError = TypeError;

var Result = function (stopped, result) {
  this.stopped = stopped;
  this.result = result;
};

var ResultPrototype = Result.prototype;

module.exports = function (iterable, unboundFunction, options) {
  var that = options && options.that;
  var AS_ENTRIES = !!(options && options.AS_ENTRIES);
  var IS_RECORD = !!(options && options.IS_RECORD);
  var IS_ITERATOR = !!(options && options.IS_ITERATOR);
  var INTERRUPTED = !!(options && options.INTERRUPTED);
  var fn = bind(unboundFunction, that);
  var iterator, iterFn, index, result, next, step;

  var stop = function (condition) {
    var $iterator = iterator;
    iterator = undefined;
    if ($iterator) iteratorClose($iterator, 'normal');
    return new Result(true, condition);
  };

  var callFn = function (value) {
    if (AS_ENTRIES) {
      anObject(value);
      return INTERRUPTED ? fn(value[0], value[1], stop) : fn(value[0], value[1]);
    } return INTERRUPTED ? fn(value, stop) : fn(value);
  };

  if (IS_RECORD) {
    iterator = iterable.iterator;
  } else if (IS_ITERATOR) {
    iterator = iterable;
  } else {
    iterFn = getIteratorMethod(iterable);
    if (iterFn === undefined) throw new $TypeError(tryToString(iterable) + ' is not iterable');
    // optimisation for array iterators
    if (isArrayIteratorMethod(iterFn)) {
      for (index = 0; lengthOfArrayLike(iterable) > index; index++) {
        result = callFn(iterable[index]);
        if (result && isPrototypeOf(ResultPrototype, result)) return result;
      } return new Result(false);
    }
    iterator = getIterator(iterable, iterFn);
  }

  next = IS_RECORD ? iterable.next : iterator.next;
  while (!(step = anObject(call(next, iterator))).done) {
    // `IteratorValue` errors should propagate without closing the iterator
    var value = step.value;
    try {
      result = callFn(value);
    } catch (error) {
      if (iterator) iteratorClose(iterator, 'throw', error);
      else throw error;
    }
    if (typeof result == 'object' && result && isPrototypeOf(ResultPrototype, result)) return result;
  } return new Result(false);
};


/***/ }),
/* 101 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(102);
var aCallable = __webpack_require__(39);
var NATIVE_BIND = __webpack_require__(7);

var bind = uncurryThis(uncurryThis.bind);

// optional / simple context binding
module.exports = function (fn, that) {
  aCallable(fn);
  return that === undefined ? fn : NATIVE_BIND ? bind(fn, that) : function (/* ...args */) {
    return fn.apply(that, arguments);
  };
};


/***/ }),
/* 102 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classofRaw = __webpack_require__(22);
var uncurryThis = __webpack_require__(6);

module.exports = function (fn) {
  // Nashorn bug:
  //   https://github.com/zloirock/core-js/issues/1128
  //   https://github.com/zloirock/core-js/issues/1130
  if (classofRaw(fn) === 'Function') return uncurryThis(fn);
};


/***/ }),
/* 103 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var wellKnownSymbol = __webpack_require__(12);
var Iterators = __webpack_require__(104);

var ITERATOR = wellKnownSymbol('iterator');
var ArrayPrototype = Array.prototype;

// check on default Array iterator
module.exports = function (it) {
  return it !== undefined && (Iterators.Array === it || ArrayPrototype[ITERATOR] === it);
};


/***/ }),
/* 104 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = Object.create ? Object.create(null) : {};


/***/ }),
/* 105 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var isCallable = __webpack_require__(29);
var anObject = __webpack_require__(31);
var tryToString = __webpack_require__(40);
var getIteratorMethod = __webpack_require__(106);

var $TypeError = TypeError;

module.exports = function (argument, usingIterator) {
  var iteratorMethod = arguments.length < 2 ? getIteratorMethod(argument) : usingIterator;
  if (isCallable(iteratorMethod)) return anObject(call(iteratorMethod, argument));
  throw new $TypeError(tryToString(argument) + ' is not iterable');
};


/***/ }),
/* 106 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classof = __webpack_require__(22);
var isNullOrUndefined = __webpack_require__(10);
var getMethod = __webpack_require__(38);
var wellKnownSymbol = __webpack_require__(12);
var USE_SYMBOL_AS_UID = __webpack_require__(23);

var ITERATOR = wellKnownSymbol('iterator');
var ArrayPrototype = Array.prototype;

module.exports = function (it) {
  if (!isNullOrUndefined(it)) {
    var method = getMethod(it, ITERATOR);
    if (method !== undefined) return method;
    // the string key replaces the symbol only in engines without native symbols
    if (!USE_SYMBOL_AS_UID) method = getMethod(it, '@@iterator');
    return method !== undefined ? method : (classof(it) === 'Arguments' ? ArrayPrototype[ITERATOR] : undefined);
  }
};


/***/ }),
/* 107 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getMethod = __webpack_require__(38);

module.exports = function (iterator, kind, value) {
  var innerResult, innerError;
  anObject(iterator);
  try {
    innerResult = getMethod(iterator, 'return');
    if (innerResult === undefined) {
      if (kind === 'throw') throw value;
      return value;
    }
    innerResult = call(innerResult, iterator);
  } catch (error) {
    innerError = true;
    innerResult = error;
  }
  if (kind === 'throw') throw value;
  if (innerError) throw innerResult;
  anObject(innerResult);
  return value;
};


/***/ }),
/* 108 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var apply = __webpack_require__(75);
var fails = __webpack_require__(8);
var wrapErrorConstructorWithCause = __webpack_require__(76);

var AGGREGATE_ERROR = 'AggregateError';
var $AggregateError = getBuiltIn(AGGREGATE_ERROR);

var FORCED = !fails(function () {
  return $AggregateError([1]).errors[0] !== 1;
}) && fails(function () {
  return $AggregateError([1], AGGREGATE_ERROR, { cause: 7 }).cause !== 7;
});

// https://tc39.es/ecma262/#sec-aggregate-error
$({ global: true, constructor: true, arity: 2, forced: FORCED }, {
  AggregateError: wrapErrorConstructorWithCause(AGGREGATE_ERROR, function (init) {
    // eslint-disable-next-line no-unused-vars -- required for functions `.length`
    return function AggregateError(errors, message) { return apply(init, this, arguments); };
  }, FORCED, true)
});


/***/ }),
/* 109 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var isPrototypeOf = __webpack_require__(37);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var copyConstructorProperties = __webpack_require__(60);
var create = __webpack_require__(96);
var createNonEnumerableProperty = __webpack_require__(51);
var createPropertyDescriptor = __webpack_require__(44);
var installErrorStack = __webpack_require__(86);
var normalizeStringArgument = __webpack_require__(83);
var wellKnownSymbol = __webpack_require__(12);
var fails = __webpack_require__(8);
var IS_PURE = __webpack_require__(15);

var NativeSuppressedError = globalThis.SuppressedError;
var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var $Error = Error;

// https://github.com/oven-sh/bun/issues/9282
var WRONG_ARITY = !!NativeSuppressedError && NativeSuppressedError.length !== 3;

// https://github.com/oven-sh/bun/issues/9283
var EXTRA_ARGS_SUPPORT = !!NativeSuppressedError && fails(function () {
  return new NativeSuppressedError(1, 2, 3, { cause: 4 }).cause === 4;
});

var PATCH = WRONG_ARITY || EXTRA_ARGS_SUPPORT;

var $SuppressedError = function SuppressedError(error, suppressed, message) {
  var isInstance = isPrototypeOf(SuppressedErrorPrototype, this);
  var that;
  if (setPrototypeOf) {
    that = PATCH && (!isInstance || getPrototypeOf(this) === SuppressedErrorPrototype)
      ? new NativeSuppressedError()
      : setPrototypeOf(new $Error(), isInstance ? getPrototypeOf(this) : SuppressedErrorPrototype);
  } else {
    that = isInstance ? this : create(SuppressedErrorPrototype);
    createNonEnumerableProperty(that, TO_STRING_TAG, 'Error');
  }
  if (message !== undefined) createNonEnumerableProperty(that, 'message', normalizeStringArgument(message));
  installErrorStack(that, $SuppressedError, 1);
  createNonEnumerableProperty(that, 'error', error);
  createNonEnumerableProperty(that, 'suppressed', suppressed);
  return that;
};

if (setPrototypeOf) setPrototypeOf($SuppressedError, $Error);
else copyConstructorProperties($SuppressedError, $Error, { name: true });

var SuppressedErrorPrototype = $SuppressedError.prototype = PATCH ? NativeSuppressedError.prototype : create($Error.prototype, {
  constructor: createPropertyDescriptor(1, $SuppressedError),
  message: createPropertyDescriptor(1, ''),
  name: createPropertyDescriptor(1, 'SuppressedError')
});

if (PATCH && !IS_PURE) SuppressedErrorPrototype.constructor = $SuppressedError;

// `SuppressedError` constructor
// https://tc39.es/ecma262/#sec-suppressederror-constructor
$({ global: true, constructor: true, arity: 3, forced: PATCH }, {
  SuppressedError: $SuppressedError
});


/***/ }),
/* 110 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var toIntegerOrInfinity = __webpack_require__(68);
var addToUnscopables = __webpack_require__(111);

// `Array.prototype.at` method
// https://tc39.es/ecma262/#sec-array.prototype.at
$({ target: 'Array', proto: true }, {
  at: function at(index) {
    var O = toObject(this);
    var len = lengthOfArrayLike(O);
    var relativeIndex = toIntegerOrInfinity(index);
    var k = relativeIndex >= 0 ? relativeIndex : len + relativeIndex;
    return (k < 0 || k >= len) ? undefined : O[k];
  }
});

addToUnscopables('at');


/***/ }),
/* 111 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var wellKnownSymbol = __webpack_require__(12);
var create = __webpack_require__(96);
var defineProperty = __webpack_require__(24).f;

var UNSCOPABLES = wellKnownSymbol('unscopables');
var ArrayPrototype = Array.prototype;

var UNSCOPABLE = {
  configurable: true,
  enumerable: true,
  writable: true,
  value: true
};

// Array.prototype[@@unscopables]
// https://tc39.es/ecma262/#sec-array.prototype-%symbol.unscopables%
if (ArrayPrototype[UNSCOPABLES] === undefined) {
  defineProperty(ArrayPrototype, UNSCOPABLES, {
    configurable: true,
    value: create(null)
  });
}

// add a key to Array.prototype[@@unscopables]
// defineProperty keeps it in V8 fast properties mode across repeated keyed writes
module.exports = function (key) {
  defineProperty(ArrayPrototype[UNSCOPABLES], key, UNSCOPABLE);
};


/***/ }),
/* 112 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $findLast = __webpack_require__(113).findLast;
var addToUnscopables = __webpack_require__(111);

// `Array.prototype.findLast` method
// https://tc39.es/ecma262/#sec-array.prototype.findlast
$({ target: 'Array', proto: true }, {
  findLast: function findLast(callbackfn /* , that = undefined */) {
    return $findLast(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  }
});

addToUnscopables('findLast');


/***/ }),
/* 113 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var bind = __webpack_require__(101);
var IndexedObject = __webpack_require__(47);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);

// `Array.prototype.{ findLast, findLastIndex }` methods implementation
var createMethod = function (TYPE) {
  var IS_FIND_LAST_INDEX = TYPE === 1;
  return function ($this, callbackfn, that) {
    var O = toObject($this);
    var self = IndexedObject(O);
    var index = lengthOfArrayLike(self);
    var boundFunction = bind(callbackfn, that);
    var value, result;
    while (index-- > 0) {
      value = self[index];
      result = boundFunction(value, index, O);
      if (result) switch (TYPE) {
        case 0: return value; // findLast
        case 1: return index; // findLastIndex
      }
    }
    return IS_FIND_LAST_INDEX ? -1 : undefined;
  };
};

module.exports = {
  // `Array.prototype.findLast` method
  // https://tc39.es/ecma262/#sec-array.prototype.findlast
  findLast: createMethod(0),
  // `Array.prototype.findLastIndex` method
  // https://tc39.es/ecma262/#sec-array.prototype.findlastindex
  findLastIndex: createMethod(1)
};


/***/ }),
/* 114 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $findLastIndex = __webpack_require__(113).findLastIndex;
var addToUnscopables = __webpack_require__(111);

// `Array.prototype.findLastIndex` method
// https://tc39.es/ecma262/#sec-array.prototype.findlastindex
$({ target: 'Array', proto: true }, {
  findLastIndex: function findLastIndex(callbackfn /* , that = undefined */) {
    return $findLastIndex(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  }
});

addToUnscopables('findLastIndex');


/***/ }),
/* 115 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var setArrayLength = __webpack_require__(116);
var doesNotExceedSafeInteger = __webpack_require__(118);
var fails = __webpack_require__(8);

// V8 ~ Chrome < 48, FF < 55, IE and Rhino 1.7.13
var INCORRECT_TO_LENGTH = fails(function () {
  return [].push.call({ length: 0x100000000 }, 1) !== 4294967297;
});

// V8 <= 121, Safari 14.1 - 15.x and Rhino; FF < 23 throws InternalError
// https://issues.chromium.org/issues/42202623
// https://github.com/mozilla/rhino/issues/2591
var properErrorOnNonWritableLength = function () {
  try {
    // eslint-disable-next-line es/no-object-defineproperty -- safe
    Object.defineProperty([], 'length', { writable: false }).push();
  } catch (error) {
    return error instanceof TypeError;
  }
};

var FORCED = INCORRECT_TO_LENGTH || !properErrorOnNonWritableLength();

// `Array.prototype.push` method
// https://tc39.es/ecma262/#sec-array.prototype.push
$({ target: 'Array', proto: true, arity: 1, forced: FORCED }, {
  // eslint-disable-next-line no-unused-vars -- required for `.length`
  push: function push(item) {
    var O = toObject(this);
    var len = lengthOfArrayLike(O);
    var argCount = arguments.length;
    doesNotExceedSafeInteger(len + argCount);
    for (var i = 0; i < argCount; i++) {
      O[len] = arguments[i];
      len++;
    }
    setArrayLength(O, len);
    return len;
  }
});


/***/ }),
/* 116 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var isArray = __webpack_require__(117);

var $TypeError = TypeError;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;

// Safari < 13 does not throw an error in this case
var SILENT_ON_NON_WRITABLE_LENGTH_SET = DESCRIPTORS && !function () {
  // makes no sense without proper strict mode support
  if (this !== undefined) return true;
  try {
    // eslint-disable-next-line es/no-object-defineproperty -- safe
    Object.defineProperty([], 'length', { writable: false }).length = 1;
  } catch (error) {
    return error instanceof TypeError;
  }
}();

module.exports = SILENT_ON_NON_WRITABLE_LENGTH_SET ? function (O, length) {
  if (isArray(O) && !getOwnPropertyDescriptor(O, 'length').writable) {
    throw new $TypeError('Cannot set read only .length');
  } return O.length = length;
} : function (O, length) {
  return O.length = length;
};


/***/ }),
/* 117 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classof = __webpack_require__(22);

// `IsArray` abstract operation
// https://tc39.es/ecma262/#sec-isarray
// eslint-disable-next-line es/no-array-isarray -- safe
module.exports = Array.isArray || function isArray(argument) {
  return classof(argument) === 'Array';
};


/***/ }),
/* 118 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $TypeError = TypeError;
var MAX_SAFE_INTEGER = 0x1FFFFFFFFFFFFF; // 2 ** 53 - 1 == 9007199254740991

module.exports = function (it) {
  if (it > MAX_SAFE_INTEGER) throw new $TypeError('Maximum allowed index exceeded');
  return it;
};


/***/ }),
/* 119 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var apply = __webpack_require__(75);
var hasIndex = __webpack_require__(66);
var hasOwn = __webpack_require__(5);
var isArray = __webpack_require__(117);
var toObject = __webpack_require__(46);
var toAbsoluteIndex = __webpack_require__(67);
var toIntegerOrInfinity = __webpack_require__(68);
var lengthOfArrayLike = __webpack_require__(70);
var getPrototypeOf = __webpack_require__(94);
var setArrayLength = __webpack_require__(116);
var doesNotExceedSafeInteger = __webpack_require__(118);
var arraySpeciesCreate = __webpack_require__(120);
var createProperty = __webpack_require__(123);
var deletePropertyOrThrow = __webpack_require__(124);
var arrayMethodHasSpeciesSupport = __webpack_require__(125);
var arrayMethodSetsPositiveLength = __webpack_require__(127);
var mayTruncateToNegativeZero = __webpack_require__(128);
var createSpliceTestObject = __webpack_require__(129);

var ArrayPrototype = Array.prototype;
var nativeSplice = ArrayPrototype.splice;
var max = Math.max;
var min = Math.min;
var NATIVE_ON_ARRAYS;
var NATIVE_WITH_FEW_ITEMS;
var NEGATIVE_ZERO_COUNT;

var rejectsOverflow = function () {
  var O = createSpliceTestObject(nativeSplice, 1);
  var length = O.length;
  try {
    apply(nativeSplice, O, arguments);
  } catch (error) {
    return error instanceof TypeError && O.length === length && !(length - 1 in O) && !(length in O);
  }
};

// V8 < 6.8, Firefox < 55, Safari < 14, Chakra and Hermes 0.12 - 0.13 miss the length limit.
// V8 7.1+ rounds length + insertCount before subtracting actualDeleteCount.
// https://issues.chromium.org/issues/42210878
// https://issues.chromium.org/issues/42210878#comment18
var FORCED = function () {
  if (typeof nativeSplice != 'function' || !arrayMethodHasSpeciesSupport('splice')) return true;
  var keepsLimit = rejectsOverflow(-1, 1, 0, 0);
  // A deletion count that truncates to -0 is kept as -0: V8 5.1 passes it to the species constructor,
  // V8 5.1 - 7.0 set it as the `length` of the result, V8 7.1 - 8.1 do both while elements follow the start.
  // https://issues.chromium.org/issues/42208335
  // https://github.com/v8/v8/commit/fd334b3216488011b368ec4652819e08c38d0d36
  // https://issues.chromium.org/issues/42200281
  NEGATIVE_ZERO_COUNT = !arrayMethodSetsPositiveLength(nativeSplice, [0, -0]);
  if (keepsLimit && !NEGATIVE_ZERO_COUNT) return false;
  NATIVE_WITH_FEW_ITEMS = keepsLimit || rejectsOverflow(-1, 0, 0);
  NATIVE_ON_ARRAYS = true;
  return true;
};

// `Array.prototype.splice` method
// https://tc39.es/ecma262/#sec-array.prototype.splice
$({ target: 'Array', proto: true, forced: FORCED }, {
  splice: function splice(start, deleteCount /* , ...items */) {
    var argumentsLength = arguments.length;
    // Keep native species lookup on arrays, unless the native keeps -0 from the deletion count on an array with
    // another prototype or an own `constructor` (unless `Array.prototype` or `Array` is changed); the check calls no
    // `constructor` getter, a proxy sees its traps. An array proxy can still report a length above 2^32 - 1.
    if ((NATIVE_WITH_FEW_ITEMS && (argumentsLength < 4 || deleteCount === 0) || NATIVE_ON_ARRAYS && isArray(this))
      && !(NEGATIVE_ZERO_COUNT && mayTruncateToNegativeZero(deleteCount) && isArray(this)
        && (hasOwn(this, 'constructor') || getPrototypeOf(this) !== ArrayPrototype))) {
      return apply(nativeSplice, this, arguments);
    }
    var O = toObject(this);
    var len = lengthOfArrayLike(O);
    var actualStart = toAbsoluteIndex(start, len);
    var insertCount, actualDeleteCount, newLen, A, k, from, to;
    if (argumentsLength === 0) {
      insertCount = actualDeleteCount = 0;
    } else if (argumentsLength === 1) {
      insertCount = 0;
      actualDeleteCount = len - actualStart;
    } else {
      insertCount = argumentsLength - 2;
      actualDeleteCount = min(max(toIntegerOrInfinity(deleteCount), 0), len - actualStart);
    }
    newLen = doesNotExceedSafeInteger(len - actualDeleteCount + insertCount);
    A = arraySpeciesCreate(O, actualDeleteCount);
    for (k = 0; k < actualDeleteCount; k++) {
      from = actualStart + k;
      if (hasIndex(O, from)) createProperty(A, k, O[from]);
    }
    setArrayLength(A, actualDeleteCount);
    if (insertCount < actualDeleteCount) {
      for (k = actualStart; k < len - actualDeleteCount; k++) {
        from = k + actualDeleteCount;
        to = k + insertCount;
        if (hasIndex(O, from)) O[to] = O[from];
        else deletePropertyOrThrow(O, to);
      }
      for (k = len; k > newLen; k--) deletePropertyOrThrow(O, k - 1);
    } else if (insertCount > actualDeleteCount) {
      for (k = len - actualDeleteCount; k > actualStart; k--) {
        from = k + actualDeleteCount - 1;
        to = k + insertCount - 1;
        if (hasIndex(O, from)) O[to] = O[from];
        else deletePropertyOrThrow(O, to);
      }
    }
    for (k = 0; k < insertCount; k++) {
      O[k + actualStart] = arguments[k + 2];
    }
    setArrayLength(O, newLen);
    return A;
  }
});


/***/ }),
/* 120 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var arraySpeciesConstructor = __webpack_require__(121);

// `ArraySpeciesCreate` abstract operation
// https://tc39.es/ecma262/#sec-arrayspeciescreate
module.exports = function (originalArray, length) {
  return new (arraySpeciesConstructor(originalArray))(length);
};


/***/ }),
/* 121 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isArray = __webpack_require__(117);
var isConstructor = __webpack_require__(122);
var isObject = __webpack_require__(28);
var isPrototypeOf = __webpack_require__(37);
var wellKnownSymbol = __webpack_require__(12);

var SPECIES = wellKnownSymbol('species');
var $Array = Array;
var ArrayPrototype = $Array.prototype;

// `%Array%` of another realm: its `.prototype` is an array of that realm with `.constructor` pointing back
var isForeignArrayConstructor = function (C) {
  var prototype = C.prototype;
  return isArray(prototype) && prototype.constructor === C && !isPrototypeOf(ArrayPrototype, prototype);
};

// a part of `ArraySpeciesCreate` abstract operation
// https://tc39.es/ecma262/#sec-arrayspeciescreate
module.exports = function (originalArray) {
  var C;
  if (isArray(originalArray)) {
    C = originalArray.constructor;
    if (C !== $Array && isConstructor(C) && isForeignArrayConstructor(C)) C = undefined;
    else if (isObject(C)) {
      C = C[SPECIES];
      if (C === null) C = undefined;
    }
  } return C === undefined ? $Array : C;
};


/***/ }),
/* 122 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var fails = __webpack_require__(8);
var isCallable = __webpack_require__(29);
var classof = __webpack_require__(90);
var getBuiltIn = __webpack_require__(36);
var inspectSource = __webpack_require__(55);

var noop = function () { /* empty */ };
var constructTarget = noop;
var construct = getBuiltIn('Reflect', 'construct');
var constructorRegExp = /^\s*(?:class|function)\b/;
var exec = uncurryThis(constructorRegExp.exec);
var INCORRECT_TO_STRING = !constructorRegExp.test(noop);

var isConstructorModern = function isConstructor(argument) {
  if (!isCallable(argument)) return false;
  try {
    construct(constructTarget, [], argument);
    return true;
  } catch (error) {
    return false;
  }
};

var isConstructorLegacy = function isConstructor(argument) {
  if (!isCallable(argument)) return false;
  switch (classof(argument)) {
    case 'AsyncFunction':
    case 'GeneratorFunction':
    case 'AsyncGeneratorFunction': return false;
  }
  try {
    // we can't check .prototype since constructors produced by .bind haven't it
    // `Function#toString` throws on some built-it function in some legacy engines
    // (for example, `DOMQuad` and similar in FF41-)
    return INCORRECT_TO_STRING || !!exec(constructorRegExp, inspectSource(argument));
  } catch (error) {
    return true;
  }
};

isConstructorLegacy.sham = true;

// `IsConstructor` abstract operation
// https://tc39.es/ecma262/#sec-isconstructor
module.exports = !construct || fails(function () {
  var called;
  var Proxy = getBuiltIn('Proxy');
  // a construct trap avoids reading the new target's .prototype
  if (Proxy) constructTarget = new Proxy(noop, { construct: function () { return {}; } });
  return isConstructorModern(isConstructorModern.call)
    || !isConstructorModern(Object)
    || !isConstructorModern(function () { called = true; })
    || called;
}) ? isConstructorLegacy : isConstructorModern;


/***/ }),
/* 123 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var definePropertyModule = __webpack_require__(24);
var createPropertyDescriptor = __webpack_require__(44);

module.exports = function (object, key, value) {
  if (DESCRIPTORS) definePropertyModule.f(object, key, createPropertyDescriptor(0, value));
  else object[key] = value;
};


/***/ }),
/* 124 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var tryToString = __webpack_require__(40);

var $TypeError = TypeError;

module.exports = function (O, P) {
  if (!delete O[P]) throw new $TypeError('Cannot delete property ' + tryToString(P) + ' of ' + tryToString(O));
};


/***/ }),
/* 125 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var wellKnownSymbol = __webpack_require__(12);
var IS_CLOUDFLARE_OR_GAS = __webpack_require__(126);
var V8_VERSION = __webpack_require__(19);

var SPECIES = wellKnownSymbol('species');

module.exports = function (METHOD_NAME) {
  // We can't use this feature detection in V8 since it causes
  // deoptimization and serious performance degradation
  // https://github.com/zloirock/core-js/issues/677
  return (V8_VERSION ? V8_VERSION >= 51 : IS_CLOUDFLARE_OR_GAS) || !fails(function () {
    var array = [1];
    var constructor = array.constructor = {};
    constructor[SPECIES] = function (length) {
      // Rhino 1.9.0 - 1.9.2 passes 0 to the species constructor even when slice copies or splice deletes elements.
      // https://github.com/mozilla/rhino/blob/ae05f8160ee90d23e67e38fb5d4005771a2ace3f/rhino/src/main/java/org/mozilla/javascript/NativeArray.java#L1317-L1335
      // https://github.com/mozilla/rhino/blob/ae05f8160ee90d23e67e38fb5d4005771a2ace3f/rhino/src/main/java/org/mozilla/javascript/NativeArray.java#L1560
      // With no arguments, splice also discards the species result.
      // https://github.com/mozilla/rhino/issues/2589
      return { foo: METHOD_NAME === 'slice' || METHOD_NAME === 'splice' ? length : 1 };
    };
    return array[METHOD_NAME](Boolean).foo !== 1;
  });
};


/***/ }),
/* 126 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ENVIRONMENT = __webpack_require__(21);

module.exports = ENVIRONMENT === 'CLOUDFLARE' || ENVIRONMENT === 'GAS';


/***/ }),
/* 127 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var apply = __webpack_require__(75);
var setPrototypeOf = __webpack_require__(77);
var wellKnownSymbol = __webpack_require__(12);

var SPECIES = wellKnownSymbol('species');

// whether a native array method gives the species constructor a count and its result a `length` that are +0 or
// positive, not -0 and not skipped. The receiver has an element: some V8 versions keep -0 only while elements follow
// the start. It gets `constructor` through its prototype when possible: an own one would reset the V8 species
// protector, while IE <= 10 has no `setPrototypeOf`.
module.exports = function (method, args) {
  var count;
  var Constructor = function () { /* empty */ };
  Constructor[SPECIES] = function (length) {
    count = length;
    return {};
  };
  var array = [1];
  if (setPrototypeOf) setPrototypeOf(array, { constructor: Constructor });
  else array.constructor = Constructor;
  var result = apply(method, array, args);
  return 1 / count > 0 && 1 / result.length > 0;
};


/***/ }),
/* 128 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// -0, -0.5 and alike; anything but a number or `undefined` could turn into them only through its conversion
module.exports = function (argument) {
  return typeof argument == 'number' ? argument > -1 && 1 / argument < 0 : argument !== undefined;
};


/***/ }),
/* 129 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var defineProperty = __webpack_require__(24).f;

var stop = function () { throw new Error('Unexpected index access'); };
var guard = { get: stop, set: stop };

module.exports = function (method, start) {
  // Reject shims that copy skipped indices before trying a large length.
  var O = {};
  var length = 2;
  var reads = 0;
  O[1] = O;
  defineProperty(O, 'length', {
    get: function () { reads++; return length; },
    set: function (value) { length = value; }
  });
  defineProperty(O, 0, guard);
  var result = call(method, O, start, 1);
  if (reads !== 1 || length !== 2 - start || result.length !== 1 || result[0] !== O) stop();
  length = 0x1FFFFFFFFFFFFF;
  return defineProperty(O, length - 3, guard);
};


/***/ }),
/* 130 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var lengthOfArrayLike = __webpack_require__(70);
var toIndexedObject = __webpack_require__(45);
var createProperty = __webpack_require__(123);
var addToUnscopables = __webpack_require__(111);

var $Array = Array;

// `Array.prototype.toReversed` method
// https://tc39.es/ecma262/#sec-array.prototype.toreversed
$({ target: 'Array', proto: true }, {
  toReversed: function toReversed() {
    var O = toIndexedObject(this);
    var len = lengthOfArrayLike(O);
    var A = new $Array(len);
    var k = 0;
    for (; k < len; k++) createProperty(A, k, O[len - k - 1]);
    return A;
  }
});

addToUnscopables('toReversed');


/***/ }),
/* 131 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var isArray = __webpack_require__(117);
var isCallable = __webpack_require__(29);
var toIndexedObject = __webpack_require__(45);
var lengthOfArrayLike = __webpack_require__(70);
var createProperty = __webpack_require__(123);
var getBuiltInPrototypeMethod = __webpack_require__(132);
var addToUnscopables = __webpack_require__(111);
var IS_CLOUDFLARE_OR_GAS = __webpack_require__(126);
var V8_VERSION = __webpack_require__(19);

var $Array = Array;
// eslint-disable-next-line es/no-array-prototype-tosorted -- safe
var nativeToSorted = $Array.prototype.toSorted;
var sort = getBuiltInPrototypeMethod('Array', 'sort');
// V8 >= 10.6 uses `SetProperty` instead of `CreateDataPropertyOrThrow` for length 1 (and lengths above `kMaxFastArrayLength`).
// Probing with an indexed accessor on `Array.prototype` or `Object.prototype` invalidates V8's `NoElements` protector.
// https://issues.chromium.org/issues/572892457
var FORCED = (V8_VERSION ? V8_VERSION >= 106 : IS_CLOUDFLARE_OR_GAS) && isCallable(nativeToSorted);

// `Array.prototype.toSorted` method
// https://tc39.es/ecma262/#sec-array.prototype.tosorted
$({ target: 'Array', proto: true, forced: FORCED }, {
  toSorted: function toSorted(compareFn) {
    if (compareFn !== undefined) aCallable(compareFn);
    var O = toIndexedObject(this);
    var length = lengthOfArrayLike(O);
    if (length === 0) return [];
    if (length === 1) return [O[0]];
    if (FORCED && isArray(O)) return call(nativeToSorted, O, compareFn);
    var A = new $Array(length);
    var index = 0;
    for (; index < length; index++) createProperty(A, index, O[index]);
    return call(sort, A, compareFn);
  }
});

addToUnscopables('toSorted');


/***/ }),
/* 132 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);

module.exports = function (CONSTRUCTOR, METHOD) {
  var Constructor = globalThis[CONSTRUCTOR];
  var Prototype = Constructor && Constructor.prototype;
  return Prototype && Prototype[METHOD];
};


/***/ }),
/* 133 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var apply = __webpack_require__(75);
var addToUnscopables = __webpack_require__(111);
var doesNotExceedSafeInteger = __webpack_require__(118);
var hasOwn = __webpack_require__(5);
var isArray = __webpack_require__(117);
var lengthOfArrayLike = __webpack_require__(70);
var toAbsoluteIndex = __webpack_require__(67);
var toIndexedObject = __webpack_require__(45);
var toIntegerOrInfinity = __webpack_require__(68);
var createProperty = __webpack_require__(123);
var createSpliceTestObject = __webpack_require__(129);

var $Array = Array;
var max = Math.max;
var min = Math.min;
var nativeToSpliced;
var NATIVE_WITH_FEW_ITEMS;

var throwsOn = function (O, args, ErrorConstructor) {
  try {
    apply(nativeToSpliced, O, args);
  } catch (error) { return error instanceof ErrorConstructor; }
};

// V8 since Chrome 110 and Hermes < 260318099.0.0 round the new length.
// Safari 16 - 18.6 and Bun < 1.2.12 also round source indices.
// https://issues.chromium.org/issues/587994321
// https://github.com/meta/hermes/commit/b915c736ce7b873c8312f5eb2679e5cf6acf19c1
// https://github.com/WebKit/WebKit/commit/c52c8eeff4dce2712b1420f2b1f6d83a7183aa69
var FORCED = function () {
  // eslint-disable-next-line es/no-array-prototype-tospliced -- feature detection
  var method = [].toSpliced;
  if (typeof method != 'function') return true;
  var O = createSpliceTestObject(method, 0);
  // eslint-disable-next-line no-sparse-arrays -- Hermes 0.13 repeats the preceding element for a hole
  var sparse = [1, , 2];
  // eslint-disable-next-line es/no-object-setprototypeof -- keep an inherited index from masking the hole
  if (1 in sparse) Object.setPrototypeOf(sparse, null);
  var copy = method.call(sparse);
  if (!hasOwn(copy, 1) || copy[1] !== undefined) return true;
  nativeToSpliced = method;
  var from = O.length - 2;
  O[from] = 1;
  O[from + 1] = 2;
  var result = method.call(O, 0, from, 0, 0, 0, 0);
  // At exactly the limit ArrayCreate throws RangeError. Safari < 27.3 and Bun < 1.4.3 throw TypeError.
  // https://bugs.webkit.org/show_bug.cgi?id=320830
  NATIVE_WITH_FEW_ITEMS = result[4] === 1 && result[5] === 2 && throwsOn(O, [], RangeError) && throwsOn(O, [-1, 0, 0], TypeError);
  return !NATIVE_WITH_FEW_ITEMS || result.length !== 6 || !throwsOn(O, [-1, 1, 0, 0], TypeError);
};

// `Array.prototype.toSpliced` method
// https://tc39.es/ecma262/#sec-array.prototype.tospliced
$({ target: 'Array', proto: true, forced: FORCED }, {
  toSpliced: function toSpliced(start, deleteCount /* , ...items */) {
    // An array proxy can still report a length above 2^32 - 1.
    if (NATIVE_WITH_FEW_ITEMS && (arguments.length < 4 || deleteCount === 0) || nativeToSpliced && isArray(this)) {
      return apply(nativeToSpliced, this, arguments);
    }
    var O = toIndexedObject(this);
    var len = lengthOfArrayLike(O);
    var actualStart = toAbsoluteIndex(start, len);
    var argumentsLength = arguments.length;
    var k = 0;
    var insertCount, actualDeleteCount, newLen, A;
    if (argumentsLength === 0) {
      insertCount = actualDeleteCount = 0;
    } else if (argumentsLength === 1) {
      insertCount = 0;
      actualDeleteCount = len - actualStart;
    } else {
      insertCount = argumentsLength - 2;
      actualDeleteCount = min(max(toIntegerOrInfinity(deleteCount), 0), len - actualStart);
    }
    // Subtract first to keep the length and the source indices exact.
    newLen = doesNotExceedSafeInteger(len - actualDeleteCount + insertCount);
    A = $Array(newLen);

    for (; k < actualStart; k++) createProperty(A, k, O[k]);
    for (; k < actualStart + insertCount; k++) createProperty(A, k, arguments[k - actualStart + 2]);
    for (; k < newLen; k++) createProperty(A, k, O[k - insertCount + actualDeleteCount]);

    return A;
  }
});

addToUnscopables('toSpliced');


/***/ }),
/* 134 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var lengthOfArrayLike = __webpack_require__(70);
var toIntegerOrInfinity = __webpack_require__(68);
var toIndexedObject = __webpack_require__(45);
var createProperty = __webpack_require__(123);

var $Array = Array;
var $RangeError = RangeError;

// Firefox bug
var INCORRECT_EXCEPTION_ON_COERCION_FAIL = (function () {
  try {
    // eslint-disable-next-line es/no-array-prototype-with, no-throw-literal, unicorn/no-unused-builtin-method-return -- needed for testing
    []['with']({ valueOf: function () { throw 4; } }, null);
  } catch (error) {
    return error !== 4;
  }
})();

// `Array.prototype.with` method
// https://tc39.es/ecma262/#sec-array.prototype.with
$({ target: 'Array', proto: true, forced: INCORRECT_EXCEPTION_ON_COERCION_FAIL }, {
  'with': function (index, value) {
    var O = toIndexedObject(this);
    var len = lengthOfArrayLike(O);
    var relativeIndex = toIntegerOrInfinity(index);
    var actualIndex = relativeIndex < 0 ? len + relativeIndex : relativeIndex;
    if (actualIndex >= len || actualIndex < 0) throw new $RangeError('Incorrect index');
    var A = new $Array(len);
    var k = 0;
    for (; k < len; k++) createProperty(A, k, k === actualIndex ? value : O[k]);
    return A;
  }
});


/***/ }),
/* 135 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);

var pow = Math.pow;

var EXP_MASK16 = 31; // 2 ** 5 - 1
var SIGNIFICAND_MASK16 = 1023; // 2 ** 10 - 1
var MIN_SUBNORMAL16 = pow(2, -24); // 2 ** -10 * 2 ** -14
var SIGNIFICAND_DENOM16 = 0.0009765625; // 2 ** -10

var unpackFloat16 = function (bytes) {
  var sign = bytes >>> 15;
  var exponent = bytes >>> 10 & EXP_MASK16;
  var significand = bytes & SIGNIFICAND_MASK16;
  if (exponent === EXP_MASK16) return significand === 0 ? sign === 0 ? Infinity : -Infinity : NaN;
  if (exponent === 0) return significand * (sign === 0 ? MIN_SUBNORMAL16 : -MIN_SUBNORMAL16);
  return pow(2, exponent - 15) * (sign === 0 ? 1 + significand * SIGNIFICAND_DENOM16 : -1 - significand * SIGNIFICAND_DENOM16);
};

// eslint-disable-next-line es/no-typed-arrays -- safe
var getUint16 = uncurryThis(DataView.prototype.getUint16);

// `DataView.prototype.getFloat16` method
// https://tc39.es/ecma262/#sec-dataview.prototype.getfloat16
$({ target: 'DataView', proto: true }, {
  getFloat16: function getFloat16(byteOffset /* , littleEndian */) {
    return unpackFloat16(getUint16(this, byteOffset, arguments.length > 1 ? arguments[1] : false));
  }
});


/***/ }),
/* 136 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var aDataView = __webpack_require__(137);
var toIndex = __webpack_require__(138);
// TODO: Replace with module dependency in `core-js@4`
var log2 = __webpack_require__(139);
var roundTiesToEven = __webpack_require__(140);

var floor = Math.floor;
var pow = Math.pow;

var MIN_INFINITY16 = 65520; // (2 - 2 ** -11) * 2 ** 15
var MIN_NORMAL16 = 0.000061005353927612305; // (1 - 2 ** -11) * 2 ** -14
var REC_MIN_SUBNORMAL16 = 16777216; // 2 ** 10 * 2 ** 14
var REC_SIGNIFICAND_DENOM16 = 1024; // 2 ** 10;

var packFloat16 = function (value) {
  // eslint-disable-next-line no-self-compare -- NaN check
  if (value !== value) return 0x7E00; // NaN
  if (value === 0) return (1 / value === -Infinity) << 15; // +0 or -0

  var neg = value < 0;
  if (neg) value = -value;
  if (value >= MIN_INFINITY16) return neg << 15 | 0x7C00; // Infinity
  if (value < MIN_NORMAL16) return neg << 15 | roundTiesToEven(value * REC_MIN_SUBNORMAL16); // subnormal

  // normal
  var exponent = floor(log2(value));
  if (exponent === -15) {
    // we round from a value between 2 ** -15 * (1 + 1022/1024) (the largest subnormal) and 2 ** -14 * (1 + 0/1024) (the smallest normal)
    // to the latter (former impossible because of the subnormal check above)
    return neg << 15 | REC_SIGNIFICAND_DENOM16;
  }
  var significand = roundTiesToEven((value * pow(2, -exponent) - 1) * REC_SIGNIFICAND_DENOM16);
  if (significand === REC_SIGNIFICAND_DENOM16) {
    // we round from a value between 2 ** n * (1 + 1023/1024) and 2 ** (n + 1) * (1 + 0/1024) to the latter
    return neg << 15 | exponent + 16 << 10;
  }
  return neg << 15 | exponent + 15 << 10 | significand;
};

// eslint-disable-next-line es/no-typed-arrays -- safe
var setUint16 = uncurryThis(DataView.prototype.setUint16);

// `DataView.prototype.setFloat16` method
// https://tc39.es/ecma262/#sec-dataview.prototype.setfloat16
$({ target: 'DataView', proto: true }, {
  setFloat16: function setFloat16(byteOffset, value /* , littleEndian */) {
    setUint16(
      aDataView(this),
      toIndex(byteOffset),
      packFloat16(+value),
      arguments.length > 2 ? arguments[2] : false
    );
  }
});


/***/ }),
/* 137 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classof = __webpack_require__(90);

var $TypeError = TypeError;

module.exports = function (argument) {
  if (classof(argument) === 'DataView') return argument;
  throw new $TypeError('Argument is not a DataView');
};


/***/ }),
/* 138 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toIntegerOrInfinity = __webpack_require__(68);
var toLength = __webpack_require__(71);

var $RangeError = RangeError;

// `ToIndex` abstract operation
// https://tc39.es/ecma262/#sec-toindex
module.exports = function (it) {
  if (it === undefined) return 0;
  var number = toIntegerOrInfinity(it);
  var length = toLength(number);
  if (number !== length) throw new $RangeError('Wrong length or index');
  return length;
};


/***/ }),
/* 139 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// eslint-disable-next-line es/no-math-log2 -- safe
var $log2 = Math.log2;
var log = Math.log;
var LN2 = Math.LN2;
var pow = Math.pow;
var round = Math.round;

// `Math.log2` method
// https://tc39.es/ecma262/#sec-math.log2
module.exports = (!$log2
  // V8 ~ Chrome < 41 and Rhino < 1.9.2 bug, inexact on powers of two: https://issues.chromium.org/issues/42206893
  // https://github.com/mozilla/rhino/pull/2522
  || $log2(8) !== 3
  // FF < 48 bug, the same on other powers: https://bugzilla.mozilla.org/show_bug.cgi?id=933257
  || $log2(536870912) !== 29
) ? function log2(x) {
  var n = +x;
  var result = log(n) / LN2;
  var k = round(result);
  // the change of the base is inexact on powers of two too
  return pow(2, k) === n ? k : result;
} : $log2;


/***/ }),
/* 140 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var EPSILON = 2.220446049250313e-16; // Number.EPSILON
var INVERSE_EPSILON = 1 / EPSILON;

module.exports = function (n) {
  return n + INVERSE_EPSILON - INVERSE_EPSILON;
};


/***/ }),
/* 141 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);
var defineBuiltInAccessor = __webpack_require__(142);
var uncurryThisAccessor = __webpack_require__(78);
var arrayBufferByteLength = __webpack_require__(143);
var isDetached = __webpack_require__(145);

var ArrayBufferPrototype = ArrayBuffer.prototype;
var nativeGetter = uncurryThisAccessor(ArrayBufferPrototype, 'detached', 'get');

// `ArrayBuffer.prototype.detached` getter
// https://tc39.es/ecma262/#sec-get-arraybuffer.prototype.detached
if (DESCRIPTORS && (!nativeGetter || !fails(function () {
  // Older full polyfills accepted receivers without ArrayBuffer internal state.
  nativeGetter({});
}))) {
  defineBuiltInAccessor(ArrayBufferPrototype, 'detached', {
    configurable: true,
    get: function detached() {
      return !arrayBufferByteLength(this) && isDetached(this);
    }
  });
}


/***/ }),
/* 142 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var makeBuiltIn = __webpack_require__(53);
var defineProperty = __webpack_require__(24);

module.exports = function (target, name, descriptor) {
  if (descriptor.get) makeBuiltIn(descriptor.get, name, { getter: true });
  if (descriptor.set) makeBuiltIn(descriptor.set, name, { setter: true });
  return defineProperty.f(target, name, descriptor);
};


/***/ }),
/* 143 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var getNativePrototype = __webpack_require__(144);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var uncurryThisAccessor = __webpack_require__(78);
var getInternalState = __webpack_require__(56).get;
var classof = __webpack_require__(22);
var isPrototypeOf = __webpack_require__(37);
var USE_SYMBOL_AS_UID = __webpack_require__(23);

var ArrayBuffer = globalThis.ArrayBuffer;
var DataView = globalThis.DataView;
var TypeError = globalThis.TypeError;
var POLYFILLED_ARRAY_BUFFER = !ArrayBuffer || getInternalState(new ArrayBuffer(0)).type === 'ArrayBuffer';
var byteLength = !POLYFILLED_ARRAY_BUFFER && uncurryThisAccessor(ArrayBuffer.prototype, 'byteLength', 'get');

// Safari 10 supports native @@toStringTag but has no byteLength getter.
// A previous copy of core-js can emulate tags in old NodeJS, where DataView rejects empty buffers.
var CHECK_WITH_VIEW = !POLYFILLED_ARRAY_BUFFER && USE_SYMBOL_AS_UID && DataView && !('byteLength' in ArrayBuffer.prototype);

// Includes
// - Perform ? RequireInternalSlot(O, [[ArrayBufferData]]).
// - If IsSharedArrayBuffer(O) is true, throw a TypeError exception.
module.exports = function (O) {
  // native buffers can outlive a full constructor replacement
  var state = getInternalState(O);
  if (state.type === 'ArrayBuffer') return state.byteLength;
  if (byteLength) return byteLength(O);
  var prototype = POLYFILLED_ARRAY_BUFFER && getNativePrototype(O);
  var getByteLength = prototype && uncurryThisAccessor(prototype, 'byteLength', 'get');
  if (getByteLength) return getByteLength(O);
  // A subclass can override the tag. DataView checks the internal slot but also accepts shared buffers.
  if (!(CHECK_WITH_VIEW && isPrototypeOf(ArrayBuffer.prototype, O)) && classof(O) !== 'ArrayBuffer') {
    throw new TypeError('ArrayBuffer expected');
  }
  if (CHECK_WITH_VIEW) return new DataView(O).byteLength;
  var descriptor = getOwnPropertyDescriptor(O, 'byteLength');
  if (POLYFILLED_ARRAY_BUFFER) {
    // IE10-11 and old Firefox expose byteLength as a non-configurable own data property.
    if (!descriptor || descriptor.configurable || !('value' in descriptor)) throw new TypeError('ArrayBuffer expected');
    return descriptor.value;
  }
  // Rhino 1.7.13-1.7.15.1 allow replacing the non-configurable own `byteLength` with an accessor.
  if (DataView && descriptor && !('value' in descriptor)) return new DataView(O).byteLength;
  return O.byteLength;
};


/***/ }),
/* 144 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getPrototypeOf = __webpack_require__(94);
var classof = __webpack_require__(22);

// The original prototype survives full constructor replacement and subclassing.
module.exports = function (O, allowShared) {
  var result, type;
  while (O = getPrototypeOf(O)) {
    type = classof(O);
    if (type === 'ArrayBuffer' || type === 'ArrayBufferPrototype'
      || allowShared && type === 'SharedArrayBuffer') result = O;
  }
  return result;
};


/***/ }),
/* 145 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);
var arrayBufferByteLength = __webpack_require__(143);
var getNativePrototype = __webpack_require__(144);
var getInternalState = __webpack_require__(56).get;
var isPrototypeOf = __webpack_require__(37);
var classof = __webpack_require__(22);
var fails = __webpack_require__(8);
var postMessage = __webpack_require__(146);
var PROPER_STRUCTURED_CLONE_TRANSFER = __webpack_require__(149);

var Uint8Array = globalThis.Uint8Array;
var ArrayBufferPrototype = globalThis.ArrayBuffer && globalThis.ArrayBuffer.prototype;
var nativeSlice = ArrayBufferPrototype && ArrayBufferPrototype.slice;
var NATIVE_UINT8_ARRAY = Uint8Array && !Uint8Array.sham;
var CHECK_BY_CLONING = PROPER_STRUCTURED_CLONE_TRANSFER ? false : undefined;
var STOP = { valueOf: function () { throw STOP; } };

var throwsOnDetached = function (O, slice) {
  try {
    if (NATIVE_UINT8_ARRAY) {
      // a buffer can be larger than the maximum typed array length
      // eslint-disable-next-line no-new -- thrower
      new Uint8Array(O, 0, 0);
    }
    // Without MessageChannel, old V8 needs slice to recognize detached WebAssembly buffers.
    // https://issues.chromium.org/issues/42209506
    if (slice && (!NATIVE_UINT8_ARRAY || !postMessage)) {
      // Stop slice before species lookup and allocation.
      call(slice, O, STOP);
    }
    return false;
  } catch (error) {
    return error !== STOP;
  }
};

module.exports = function (O) {
  var state = getInternalState(O);
  if (state.detached) return true;
  // a full polyfill never has a detachable backing store
  if (state.type === 'ArrayBuffer') return false;
  if (NATIVE_UINT8_ARRAY && CHECK_BY_CLONING === false) return throwsOnDetached(O);
  var prototype = NATIVE_UINT8_ARRAY && ArrayBufferPrototype && isPrototypeOf(ArrayBufferPrototype, O)
    ? ArrayBufferPrototype
    : getNativePrototype(O, true);
  if (prototype && prototype !== ArrayBufferPrototype && classof(prototype) === 'SharedArrayBuffer') return false;
  // a polyfill of `slice` installed on this prototype later checks the detachment itself
  var slice = NATIVE_UINT8_ARRAY || prototype === ArrayBufferPrototype ? nativeSlice : prototype && prototype.slice;
  if (CHECK_BY_CLONING === undefined && postMessage) {
    // old WebKit accepts detached buffers in both view constructors and slice
    // The probe must actually detach: Deno 1.13 rejects ArrayBuffer transfer.
    CHECK_BY_CLONING = !fails(function () {
      var Constructor = prototype && prototype.constructor;
      var buffer = NATIVE_UINT8_ARRAY ? new Uint8Array(1).buffer : new Constructor(1);
      postMessage(null, [buffer]);
      return arrayBufferByteLength(buffer) !== 0 || throwsOnDetached(buffer, slice);
    });
  }
  return throwsOnDetached(O, slice) || !!CHECK_BY_CLONING && arrayBufferByteLength(O) === 0 && fails(function () {
    postMessage(O);
  });
};


/***/ }),
/* 146 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var getBuiltInNodeModule = __webpack_require__(147);

var $MessageChannel = globalThis.MessageChannel;
var WorkerThreads;

// Node < 15 has it only in `worker_threads`
if (!$MessageChannel) {
  WorkerThreads = getBuiltInNodeModule('worker_threads');
  if (WorkerThreads) $MessageChannel = WorkerThreads.MessageChannel;
}

// a message nobody receives is held with its channel until the ports are closed,
// so each message goes through a fresh channel, closed right after it
module.exports = $MessageChannel && function (message, transfer) {
  var channel = new $MessageChannel();
  try {
    if (transfer) channel.port1.postMessage(message, transfer);
    else channel.port1.postMessage(message);
  } finally {
    channel.port1.close();
    channel.port2.close();
  }
};


/***/ }),
/* 147 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* global __webpack_require__ -- webpack */
var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);
var IS_NODE = __webpack_require__(148);

module.exports = function (name) {
  if (IS_NODE) {
    try {
      return globalThis.process.getBuiltinModule(name);
    } catch (error) { /* empty */ }
    try {
      return globalThis.process.mainModule.require(name);
    } catch (error) { /* empty */ }
    try {
      // a CommonJS module imported from ESM has no `process.mainModule`
      // Referencing module here makes webpack 4 install accessors that IE8- cannot define.
      if (false) {}
    } catch (error) { /* empty */ }
    try {
      // old Node REPL and `node -e` have global `require`, but no `mainModule`
      // eslint-disable-next-line no-new-func -- safe
      return Function('return require("' + name + '")')();
    } catch (error) { /* empty */ }
  }
};


/***/ }),
/* 148 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ENVIRONMENT = __webpack_require__(21);

module.exports = ENVIRONMENT === 'NODE';


/***/ }),
/* 149 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var fails = __webpack_require__(8);
var V8 = __webpack_require__(19);
var ENVIRONMENT = __webpack_require__(21);

var structuredClone = globalThis.structuredClone;

module.exports = !!structuredClone && !fails(function () {
  // prevent V8 ArrayBufferDetaching protector cell invalidation and performance degradation
  // https://github.com/zloirock/core-js/issues/679
  if (!V8 && ENVIRONMENT === 'CLOUDFLARE') return false;
  // Deno 1.13 (V8 9.3) supports MessagePort transfer, but not ArrayBuffer transfer.
  // https://github.com/denoland/deno/pull/11840
  if ((ENVIRONMENT === 'DENO' && V8 > 93) || (ENVIRONMENT === 'NODE' && V8 > 94) || V8 > 97) return false;
  var buffer = new ArrayBuffer(8);
  var clone = structuredClone(buffer, { transfer: [buffer] });
  return buffer.byteLength !== 0 || clone.byteLength !== 8;
});


/***/ }),
/* 150 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $transfer = __webpack_require__(151);
var FORCED = __webpack_require__(155);

// `ArrayBuffer.prototype.transfer` method
// https://tc39.es/ecma262/#sec-arraybuffer.prototype.transfer
if ($transfer) $({ target: 'ArrayBuffer', proto: true, forced: FORCED }, {
  transfer: function transfer() {
    return $transfer(this, arguments.length ? arguments[0] : undefined, true);
  }
});


/***/ }),
/* 151 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var fails = __webpack_require__(8);
var uncurryThis = __webpack_require__(6);
var uncurryThisAccessor = __webpack_require__(78);
var toIndex = __webpack_require__(138);
var notDetached = __webpack_require__(152);
var isDetached = __webpack_require__(145);
var arrayBufferByteLength = __webpack_require__(143);
var copyBytes = __webpack_require__(153);
var detachTransferable = __webpack_require__(154);
var PROPER_STRUCTURED_CLONE_TRANSFER = __webpack_require__(149);

var structuredClone = globalThis.structuredClone;
var ArrayBuffer = globalThis.ArrayBuffer;
var DataView = globalThis.DataView;
var TypeError = globalThis.TypeError;
var RangeError = globalThis.RangeError;
var min = Math.min;
var ArrayBufferPrototype = ArrayBuffer.prototype;
var DataViewPrototype = DataView.prototype;
var isResizable = uncurryThisAccessor(ArrayBufferPrototype, 'resizable', 'get');
var maxByteLength = uncurryThisAccessor(ArrayBufferPrototype, 'maxByteLength', 'get');
var getInt8 = uncurryThis(DataViewPrototype.getInt8);
var setInt8 = uncurryThis(DataViewPrototype.setInt8);

var throwNotDetachable = function (error) {
  if (error.name === 'DataCloneError') throw new TypeError('ArrayBuffer is not detachable');
  throw error;
};

module.exports = detachTransferable && detachTransferable.isSupported() && function (arrayBuffer, newLength, preserveResizability) {
  var byteLength = arrayBufferByteLength(arrayBuffer);
  var newByteLength = newLength === undefined ? byteLength : toIndex(newLength);
  var fixedLength = !isResizable || !isResizable(arrayBuffer);
  var newBuffer;
  notDetached(arrayBuffer);
  // coercing `newLength` can resize the source
  byteLength = arrayBufferByteLength(arrayBuffer);
  if (PROPER_STRUCTURED_CLONE_TRANSFER && byteLength === newByteLength && (preserveResizability || fixedLength)) {
    try {
      newBuffer = structuredClone(arrayBuffer, { transfer: [arrayBuffer] });
    } catch (error) {
      throwNotDetachable(error);
    }
    // modern engines trust any `structuredClone` to transfer, but a non-native one keeps the source attached
    if (isDetached(arrayBuffer)) return newBuffer;
  }
  var options = preserveResizability && !fixedLength && maxByteLength
    ? { maxByteLength: maxByteLength(arrayBuffer) }
    : undefined;
  // allocation must succeed before the source is detached; species is not used
  try {
    newBuffer = new ArrayBuffer(newByteLength, options);
  } catch (error) {
    // IE11 throws a TypeError when the requested allocation is too large.
    if (error instanceof TypeError) throw new RangeError('Wrong length');
    throw error;
  }
  var copyLength = min(newByteLength, byteLength);
  // older V8 allows fixed buffers larger than a single `Uint8Array` view
  // https://issues.chromium.org/issues/41480565
  if (copyLength && fails(function () {
    copyBytes(arrayBuffer, newBuffer, copyLength);
  })) {
    var a = new DataView(arrayBuffer);
    var b = new DataView(newBuffer);
    for (var i = 0; i < copyLength; i++) setInt8(b, i, getInt8(a, i));
  }
  try {
    detachTransferable(arrayBuffer);
  } catch (error) {
    throwNotDetachable(error);
  }
  // some hosts silently copy non-detachable buffers, such as WebAssembly memory
  if (!isDetached(arrayBuffer)) throw new TypeError('ArrayBuffer is not detachable');
  return newBuffer;
};


/***/ }),
/* 152 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isDetached = __webpack_require__(145);

var $TypeError = TypeError;

module.exports = function (it) {
  if (isDetached(it)) throw new $TypeError('ArrayBuffer is detached');
  return it;
};


/***/ }),
/* 153 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);

module.exports = function (source, target, length) {
  // the `Uint8Array` and `set` polyfills can load after `structuredClone` or `transfer`
  var Uint8Array = globalThis.Uint8Array;
  var bytes = new Uint8Array(source, 0, length);
  call(Uint8Array.prototype.set, new Uint8Array(target, 0, length), bytes);
};


/***/ }),
/* 154 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(102);
var arrayBufferByteLength = __webpack_require__(143);
var isDetached = __webpack_require__(145);
var enforceInternalState = __webpack_require__(56).enforce;
var postMessage = __webpack_require__(146);
var PROPER_STRUCTURED_CLONE_TRANSFER = __webpack_require__(149);

var structuredClone = globalThis.structuredClone;
var TypeError = globalThis.TypeError;
var supported, nativeTransfer, markDetached;

var isSupported = function () {
  if (supported !== undefined) return supported;
  var ArrayBuffer = globalThis.ArrayBuffer;
  if (!ArrayBuffer) return PROPER_STRUCTURED_CLONE_TRANSFER;
  supported = PROPER_STRUCTURED_CLONE_TRANSFER;
  try {
    // Capture the fallback before installing the transfer polyfill.
    if (supported) nativeTransfer = !postMessage && uncurryThis(ArrayBuffer.prototype.transfer);
    else {
      var buffer = new ArrayBuffer(2);
      if (buffer.byteLength !== 2) return false;
      postMessage(null, [buffer]);
      if (buffer.byteLength !== 0) return false;
      // Firefox 41-44 accepts detached buffers in view constructors and structured cloning.
      markDetached = !isDetached(buffer);
      supported = true;
    }
  } catch (error) { /* empty */ }
  return supported;
};

var detach = function (transferable) {
  if (!isSupported()) throw new TypeError('ArrayBuffer is not detachable');
  if (PROPER_STRUCTURED_CLONE_TRANSFER) {
    structuredClone(transferable, { transfer: [transferable] });
    // A non-native structuredClone can leave the buffer attached.
    if (isDetached(transferable)) return;
  }
  if (postMessage) {
    postMessage(null, [transferable]);
    if (markDetached && arrayBufferByteLength(transferable) === 0) enforceInternalState(transferable).detached = true;
  } else if (nativeTransfer) try {
    nativeTransfer(transferable);
  } catch (error) { /* empty */ }
};

detach.isSupported = isSupported;
// Defer the probe if ArrayBuffer is not installed yet.
module.exports = (PROPER_STRUCTURED_CLONE_TRANSFER || !!postMessage) && (!globalThis.ArrayBuffer || isSupported()) && detach;


/***/ }),
/* 155 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var ENVIRONMENT = __webpack_require__(21);

// NodeJS 21 and 22.0-22.3 and Deno 1.33-1.43 crash when native transfer cannot allocate the result
// https://github.com/nodejs/node/pull/52910
// The environment can be detected by a user agent in a context without the global of this runtime, like a `vm` context
var process = ENVIRONMENT === 'NODE' && globalThis.process;
var Deno = ENVIRONMENT === 'DENO' && globalThis.Deno;
var nodeVersions = process && process.versions;
var denoVersion = Deno && Deno.version;

module.exports = !!nodeVersions && /^(?:21\.|22\.[0-3]\.)/.test(nodeVersions.node)
  || !!denoVersion && /^1\.(?:3[3-9]|4[0-3])\./.test(denoVersion.deno);


/***/ }),
/* 156 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $transfer = __webpack_require__(151);
var FORCED = __webpack_require__(155);

// `ArrayBuffer.prototype.transferToFixedLength` method
// https://tc39.es/ecma262/#sec-arraybuffer.prototype.transfertofixedlength
if ($transfer) $({ target: 'ArrayBuffer', proto: true, forced: FORCED }, {
  transferToFixedLength: function transferToFixedLength() {
    return $transfer(this, arguments.length ? arguments[0] : undefined, false);
  }
});


/***/ }),
/* 157 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://tc39.es/ecma262/#sec-disposablestack-objects
var $ = __webpack_require__(50);
var DESCRIPTORS = __webpack_require__(25);
var getBuiltIn = __webpack_require__(36);
var aCallable = __webpack_require__(39);
var anInstance = __webpack_require__(158);
var defineBuiltIn = __webpack_require__(52);
var defineBuiltIns = __webpack_require__(159);
var defineBuiltInAccessor = __webpack_require__(142);
var wellKnownSymbol = __webpack_require__(12);
var InternalStateModule = __webpack_require__(56);
var addDisposableResource = __webpack_require__(160);

var SuppressedError = getBuiltIn('SuppressedError');
var $ReferenceError = ReferenceError;

var DISPOSE = wellKnownSymbol('dispose');
var TO_STRING_TAG = wellKnownSymbol('toStringTag');

var DISPOSABLE_STACK = 'DisposableStack';
var setInternalState = InternalStateModule.set;
var getDisposableStackInternalState = InternalStateModule.getterFor(DISPOSABLE_STACK);

var HINT = 'sync-dispose';
var DISPOSED = 'disposed';
var PENDING = 'pending';

var getPendingDisposableStackInternalState = function (stack) {
  var internalState = getDisposableStackInternalState(stack);
  if (internalState.state === DISPOSED) throw new $ReferenceError(DISPOSABLE_STACK + ' already disposed');
  return internalState;
};

var $DisposableStack = function DisposableStack() {
  setInternalState(anInstance(this, DisposableStackPrototype), {
    type: DISPOSABLE_STACK,
    state: PENDING,
    stack: []
  });

  if (!DESCRIPTORS) this.disposed = false;
};

var DisposableStackPrototype = $DisposableStack.prototype;

defineBuiltIns(DisposableStackPrototype, {
  dispose: function dispose() {
    var internalState = getDisposableStackInternalState(this);
    if (internalState.state === DISPOSED) return;
    internalState.state = DISPOSED;
    if (!DESCRIPTORS) this.disposed = true;
    var stack = internalState.stack;
    var i = stack.length;
    var thrown = false;
    var suppressed;
    while (i) {
      var disposeMethod = stack[--i];
      stack[i] = null;
      try {
        disposeMethod();
      } catch (errorResult) {
        if (thrown) {
          suppressed = new SuppressedError(errorResult, suppressed);
        } else {
          thrown = true;
          suppressed = errorResult;
        }
      }
    }
    internalState.stack = null;
    if (thrown) throw suppressed;
  },
  use: function use(value) {
    addDisposableResource(getPendingDisposableStackInternalState(this), value, HINT);
    return value;
  },
  adopt: function adopt(value, onDispose) {
    var internalState = getPendingDisposableStackInternalState(this);
    aCallable(onDispose);
    addDisposableResource(internalState, undefined, HINT, function () {
      onDispose(value);
    });
    return value;
  },
  defer: function defer(onDispose) {
    var internalState = getPendingDisposableStackInternalState(this);
    aCallable(onDispose);
    addDisposableResource(internalState, undefined, HINT, onDispose);
  },
  move: function move() {
    var internalState = getPendingDisposableStackInternalState(this);
    var newDisposableStack = new $DisposableStack();
    getDisposableStackInternalState(newDisposableStack).stack = internalState.stack;
    internalState.stack = [];
    internalState.state = DISPOSED;
    if (!DESCRIPTORS) this.disposed = true;
    return newDisposableStack;
  }
});

if (DESCRIPTORS) defineBuiltInAccessor(DisposableStackPrototype, 'disposed', {
  configurable: true,
  get: function disposed() {
    return getDisposableStackInternalState(this).state === DISPOSED;
  }
});

defineBuiltIn(DisposableStackPrototype, DISPOSE, DisposableStackPrototype.dispose, { name: 'dispose' });
defineBuiltIn(DisposableStackPrototype, TO_STRING_TAG, DISPOSABLE_STACK, { nonWritable: true });

$({ global: true, constructor: true }, {
  DisposableStack: $DisposableStack
});


/***/ }),
/* 158 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isPrototypeOf = __webpack_require__(37);

var $TypeError = TypeError;

module.exports = function (it, Prototype) {
  if (isPrototypeOf(Prototype, it)) return it;
  throw new $TypeError('Incorrect invocation');
};


/***/ }),
/* 159 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineBuiltIn = __webpack_require__(52);

module.exports = function (target, src, options) {
  for (var key in src) defineBuiltIn(target, key, src[key], options);
  return target;
};


/***/ }),
/* 160 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var bind = __webpack_require__(101);
var anObject = __webpack_require__(31);
var aCallable = __webpack_require__(39);
var isNullOrUndefined = __webpack_require__(10);
var getMethod = __webpack_require__(38);
var wellKnownSymbol = __webpack_require__(12);

var ASYNC_DISPOSE = wellKnownSymbol('asyncDispose');
var DISPOSE = wellKnownSymbol('dispose');

var push = uncurryThis([].push);

// `GetDisposeMethod` abstract operation
// https://tc39.es/ecma262/#sec-getdisposemethod
var getDisposeMethod = function (V, hint) {
  if (hint === 'async-dispose') {
    var method = getMethod(V, ASYNC_DISPOSE);
    if (method !== undefined) return method;
    method = getMethod(V, DISPOSE);
    if (method === undefined) return method;
    return function () {
      var O = this;
      var Promise = getBuiltIn('Promise');
      return new Promise(function (resolve) {
        call(method, O);
        resolve(undefined);
      });
    };
  } return getMethod(V, DISPOSE);
};

// `CreateDisposableResource` abstract operation
// https://tc39.es/ecma262/#sec-createdisposableresource
var createDisposableResource = function (V, hint, method) {
  if (arguments.length < 3 && !isNullOrUndefined(V)) {
    method = aCallable(getDisposeMethod(anObject(V), hint));
  }

  return method === undefined ? function () {
    return undefined;
  } : bind(method, V);
};

// `AddDisposableResource` abstract operation
// https://tc39.es/ecma262/#sec-adddisposableresource
module.exports = function (disposable, V, hint, method) {
  var resource;
  if (arguments.length < 4) {
    // When `V` is either `null` or `undefined` and hint is `async-dispose`,
    // we record that the resource was evaluated to ensure we will still perform an `Await` when resources are later disposed.
    if (isNullOrUndefined(V) && hint === 'sync-dispose') return;
    resource = createDisposableResource(V, hint);
  } else {
    resource = createDisposableResource(undefined, hint, method);
  }

  push(disposable.stack, resource);
};


/***/ }),
/* 161 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var anInstance = __webpack_require__(158);
var anObject = __webpack_require__(31);
var isCallable = __webpack_require__(29);
var getPrototypeOf = __webpack_require__(94);
var defineBuiltInAccessor = __webpack_require__(142);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var createProperty = __webpack_require__(123);
var fails = __webpack_require__(8);
var hasOwn = __webpack_require__(5);
var wellKnownSymbol = __webpack_require__(12);
var IteratorPrototype = __webpack_require__(162).IteratorPrototype;
var DESCRIPTORS = __webpack_require__(25);
var IS_PURE = __webpack_require__(15);

var CONSTRUCTOR = 'constructor';
var ITERATOR = 'Iterator';
var TO_STRING_TAG = wellKnownSymbol('toStringTag');

var $TypeError = TypeError;
var NativeIterator = globalThis[ITERATOR];

// FF56- have non-standard global helper `Iterator`
var FORCED = IS_PURE
  || !isCallable(NativeIterator)
  || NativeIterator.prototype !== IteratorPrototype
  // FF44- non-standard `Iterator` passes previous tests
  || !fails(function () { NativeIterator({}); });

var IteratorConstructor = function Iterator() {
  anInstance(this, IteratorPrototype);
  if (getPrototypeOf(this) === IteratorPrototype) throw new $TypeError('Abstract class Iterator not directly constructable');
};

var defineIteratorPrototypeAccessor = function (key, value) {
  if (DESCRIPTORS) {
    defineBuiltInAccessor(IteratorPrototype, key, {
      configurable: true,
      get: function () {
        return value;
      },
      set: function (replacement) {
        anObject(this);
        if (this === IteratorPrototype) throw new $TypeError("You can't redefine this property");
        if (hasOwn(this, key)) this[key] = replacement;
        else createProperty(this, key, replacement);
      }
    });
  } else IteratorPrototype[key] = value;
};

// the first V8 iterator helpers (Chrome 117-118) have data properties instead of the accessors
var HAS_ACCESSORS = (getOwnPropertyDescriptor(IteratorPrototype, TO_STRING_TAG) || {}).get;

if (!HAS_ACCESSORS) defineIteratorPrototypeAccessor(TO_STRING_TAG, ITERATOR);

if (FORCED || !HAS_ACCESSORS || !hasOwn(IteratorPrototype, CONSTRUCTOR) || IteratorPrototype[CONSTRUCTOR] === Object) {
  defineIteratorPrototypeAccessor(CONSTRUCTOR, FORCED ? IteratorConstructor : NativeIterator);
}

IteratorConstructor.prototype = IteratorPrototype;

// `Iterator` constructor
// https://tc39.es/ecma262/#sec-iterator
$({ global: true, constructor: true, forced: FORCED }, {
  Iterator: IteratorConstructor
});


/***/ }),
/* 162 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);
var create = __webpack_require__(96);
var getPrototypeOf = __webpack_require__(94);
var defineBuiltIn = __webpack_require__(52);
var wellKnownSymbol = __webpack_require__(12);
var IS_PURE = __webpack_require__(15);

var ITERATOR = wellKnownSymbol('iterator');
var BUGGY_SAFARI_ITERATORS = false;

// `%IteratorPrototype%` object
// https://tc39.es/ecma262/#sec-%iterator.prototype%-object
var IteratorPrototype, PrototypeOfArrayIteratorPrototype, arrayIterator;

/* eslint-disable es/no-array-prototype-keys -- safe */
if ([].keys) {
  arrayIterator = [].keys();
  // Safari 8 has buggy iterators w/o `next`
  if (!('next' in arrayIterator)) BUGGY_SAFARI_ITERATORS = true;
  else {
    PrototypeOfArrayIteratorPrototype = getPrototypeOf(getPrototypeOf(arrayIterator));
    if (PrototypeOfArrayIteratorPrototype !== Object.prototype) IteratorPrototype = PrototypeOfArrayIteratorPrototype;
  }
}

var NEW_ITERATOR_PROTOTYPE = !isObject(IteratorPrototype) || fails(function () {
  var test = {};
  // FF44- legacy iterators case
  return IteratorPrototype[ITERATOR].call(test) !== test;
});

if (NEW_ITERATOR_PROTOTYPE) IteratorPrototype = {};
else if (IS_PURE) IteratorPrototype = create(IteratorPrototype);

// `%IteratorPrototype%[@@iterator]()` method
// https://tc39.es/ecma262/#sec-iterator.prototype-%symbol.iterator%
if (!isCallable(IteratorPrototype[ITERATOR])) {
  defineBuiltIn(IteratorPrototype, ITERATOR, function () {
    return this;
  });
}

module.exports = {
  IteratorPrototype: IteratorPrototype,
  BUGGY_SAFARI_ITERATORS: BUGGY_SAFARI_ITERATORS
};


/***/ }),
/* 163 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anObject = __webpack_require__(31);
var call = __webpack_require__(34);
var createIteratorProxy = __webpack_require__(164);
var createIterResultObject = __webpack_require__(166);
var getIteratorDirect = __webpack_require__(169);
var chunkSizeValidation = __webpack_require__(170);
var uncurryThis = __webpack_require__(6);
var IS_PURE = __webpack_require__(15);

var push = uncurryThis([].push);

var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var next = this.next;
  var chunkSize = this.chunkSize;
  var buffer = [];
  var result, done;
  while (true) {
    result = anObject(call(next, iterator));
    done = this.done = !!result.done;
    if (done) {
      return buffer.length ? createIterResultObject(buffer, false) : createIterResultObject(undefined, true);
    }
    push(buffer, result.value);
    if (buffer.length === chunkSize) return createIterResultObject(buffer, false);
  }
}, false, true);

// `Iterator.prototype.chunks` method
// https://tc39.es/ecma262/#sec-iterator.prototype.chunks
$({ target: 'Iterator', proto: true, real: true, forced: IS_PURE }, {
  chunks: function chunks(chunkSize) {
    anObject(this);
    chunkSizeValidation(chunkSize, this);
    return new IteratorProxy(getIteratorDirect(this), {
      chunkSize: chunkSize
    });
  }
});


/***/ }),
/* 164 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var create = __webpack_require__(96);
var defineBuiltIns = __webpack_require__(159);
var setToStringTag = __webpack_require__(165);
var InternalStateModule = __webpack_require__(56);
var getMethod = __webpack_require__(38);
var IteratorPrototype = __webpack_require__(162).IteratorPrototype;
var createIterResultObject = __webpack_require__(166);
var iteratorClose = __webpack_require__(107);
var iteratorCloseAll = __webpack_require__(167);
var cleanupState = __webpack_require__(168);

var $TypeError = TypeError;
var ITERATOR_HELPER = 'IteratorHelper';
var WRAP_FOR_VALID_ITERATOR = 'WrapForValidIterator';
var NORMAL = 'normal';
var THROW = 'throw';
var GENERATOR_IS_RUNNING = 'Generator is already running';
var setInternalState = InternalStateModule.set;

var createIteratorProxyPrototype = function (IS_ITERATOR) {
  var getInternalState = InternalStateModule.getterFor(IS_ITERATOR ? WRAP_FOR_VALID_ITERATOR : ITERATOR_HELPER);

  return defineBuiltIns(create(IteratorPrototype), {
    next: function next() {
      var state = getInternalState(this);
      // for simplification:
      //   for `%WrapForValidIteratorPrototype%.next` or with `state.returnHandlerResult` our `nextHandler` returns `IterResultObject`
      //   for `%IteratorHelperPrototype%.next` - just a value
      if (IS_ITERATOR) return state.nextHandler();
      if (state.running) throw new $TypeError(GENERATOR_IS_RUNNING);
      if (state.done) return createIterResultObject(undefined, true);
      state.running = state.started = true;
      try {
        var result = state.nextHandler();
        if (state.done) cleanupState(state);
        return state.returnHandlerResult ? result : createIterResultObject(result, state.done);
      } catch (error) {
        state.done = true;
        cleanupState(state);
        throw error;
      } finally {
        state.running = false;
      }
    },
    'return': function () {
      var state = getInternalState(this);
      if (!IS_ITERATOR && state.running) throw new $TypeError(GENERATOR_IS_RUNNING);
      var iterator = state.iterator;
      var inner = state.inner;
      var openIters = state.openIters;
      var done = state.done;
      state.done = true;
      if (IS_ITERATOR) {
        var returnMethod = getMethod(iterator, 'return');
        return returnMethod !== undefined ? call(returnMethod, iterator) : createIterResultObject(undefined, true);
      }
      cleanupState(state);
      if (done) return createIterResultObject(undefined, true);
      // closing a started helper resumes it, so it can't be re-entered meanwhile
      state.running = !!state.started;
      try {
        if (inner) try {
          iteratorClose(inner.iterator, NORMAL);
        } catch (error) {
          return iteratorClose(iterator, THROW, error);
        }
        if (openIters) try {
          iteratorCloseAll(openIters, NORMAL);
        } catch (error) {
          if (iterator) return iteratorClose(iterator, THROW, error);
          throw error;
        }
        if (iterator) iteratorClose(iterator, NORMAL);
      } finally {
        state.running = false;
      }
      return createIterResultObject(undefined, true);
    }
  });
};

var WrapForValidIteratorPrototype = createIteratorProxyPrototype(true);
var IteratorHelperPrototype = createIteratorProxyPrototype(false);

setToStringTag(IteratorHelperPrototype, 'Iterator Helper', true);

module.exports = function (nextHandler, IS_ITERATOR, RETURN_HANDLER_RESULT) {
  var IteratorProxy = function Iterator(record, state) {
    if (state) {
      state.iterator = record.iterator;
      state.next = record.next;
    } else state = record;
    state.type = IS_ITERATOR ? WRAP_FOR_VALID_ITERATOR : ITERATOR_HELPER;
    state.returnHandlerResult = !!RETURN_HANDLER_RESULT;
    state.nextHandler = nextHandler;
    state.counter = 0;
    state.done = false;
    setInternalState(this, state);
  };

  IteratorProxy.prototype = IS_ITERATOR ? WrapForValidIteratorPrototype : IteratorHelperPrototype;

  return IteratorProxy;
};


/***/ }),
/* 165 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineProperty = __webpack_require__(24).f;
var hasOwn = __webpack_require__(5);
var wellKnownSymbol = __webpack_require__(12);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');

module.exports = function (target, TAG, STATIC) {
  if (target && !STATIC) target = target.prototype;
  if (target && !hasOwn(target, TO_STRING_TAG)) {
    defineProperty(target, TO_STRING_TAG, { configurable: true, value: TAG });
  }
};


/***/ }),
/* 166 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// `CreateIterResultObject` abstract operation
// https://tc39.es/ecma262/#sec-createiterresultobject
module.exports = function (value, done) {
  return { value: value, done: done };
};


/***/ }),
/* 167 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var iteratorClose = __webpack_require__(107);

module.exports = function (iters, kind, value) {
  for (var i = iters.length - 1; i >= 0; i--) {
    if (iters[i] === undefined) continue;
    try {
      value = iteratorClose(iters[i].iterator, kind, value);
    } catch (error) {
      kind = 'throw';
      value = error;
    }
  }
  if (kind === 'throw') throw value;
  return value;
};


/***/ }),
/* 168 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// release references held by exhausted / closed iterator helpers to allow GC of the source chain
module.exports = function (state) {
  state.iterator = state.next = state.nextHandler = state.mapper = state.predicate = state.inner =
    state.iterables = state.iters = state.openIters = state.padding = state.finishResults = state.buffer = null;
};


/***/ }),
/* 169 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// `GetIteratorDirect(obj)` abstract operation
// https://tc39.es/ecma262/#sec-getiteratordirect
module.exports = function (obj) {
  return {
    iterator: obj,
    next: obj.next,
    done: false
  };
};


/***/ }),
/* 170 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isIntegralNumber = __webpack_require__(171);
var iteratorClose = __webpack_require__(107);

var $RangeError = RangeError;
var $TypeError = TypeError;

var CHUNK_SIZE_VALIDATION_ERROR = 'Size must be an integer in [1, 2^32-1]';

module.exports = function (chunkSize, iterator) {
  if (typeof chunkSize != 'number' || !isIntegralNumber(chunkSize)) {
    return iteratorClose(iterator, 'throw', new $TypeError(CHUNK_SIZE_VALIDATION_ERROR));
  }
  if (chunkSize === 0 || chunkSize >>> 0 !== chunkSize) {
    return iteratorClose(iterator, 'throw', new $RangeError(CHUNK_SIZE_VALIDATION_ERROR));
  }
};


/***/ }),
/* 171 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $isFinite = isFinite;
var floor = Math.floor;

// `IsIntegralNumber` abstract operation
// https://tc39.es/ecma262/#integral-number
// eslint-disable-next-line es/no-number-isinteger -- safe
module.exports = Number.isInteger || function isInteger(it) {
  return typeof it == 'number' && $isFinite(it) && floor(it) === it;
};


/***/ }),
/* 172 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorMethod = __webpack_require__(106);
var createIteratorProxy = __webpack_require__(164);
var checkCorrectnessOfIteration = __webpack_require__(173);
var IS_PURE = __webpack_require__(15);

var $Array = Array;

// V8 incorrectly closes the inner iterator on errors from IteratorStepValue.
// https://issues.chromium.org/issues/580293064
var FORCED = IS_PURE || !checkCorrectnessOfIteration(function (iterable) {
  globalThis.Iterator.concat(iterable).next();
}, true);

var IteratorProxy = createIteratorProxy(function () {
  while (true) {
    var iterator = this.iterator;
    if (!iterator) {
      var iterableIndex = this.nextIterableIndex++;
      var iterables = this.iterables;
      if (iterableIndex >= iterables.length) {
        this.done = true;
        return;
      }
      var entry = iterables[iterableIndex];
      this.iterables[iterableIndex] = null;
      iterator = this.iterator = anObject(call(entry.method, entry.iterable));
      this.next = iterator.next;
    }
    var result = anObject(call(this.next, iterator));
    if (result.done) {
      this.iterator = null;
      this.next = null;
      continue;
    }
    return result.value;
  }
});

// `Iterator.concat` method
// https://tc39.es/ecma262/#sec-iterator.concat
$({ target: 'Iterator', stat: true, forced: FORCED }, {
  concat: function concat() {
    var length = arguments.length;
    var iterables = $Array(length);
    for (var index = 0; index < length; index++) {
      var item = anObject(arguments[index]);
      iterables[index] = {
        iterable: item,
        method: aCallable(getIteratorMethod(item))
      };
    }
    return new IteratorProxy({
      iterables: iterables,
      nextIterableIndex: 0,
      iterator: null,
      next: null
    });
  }
});


/***/ }),
/* 173 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineProperty = __webpack_require__(24).f;
var wellKnownSymbol = __webpack_require__(12);

var ITERATOR = wellKnownSymbol('iterator');
var SAFE_CLOSING = false;

try {
  var called = 0;
  var iteratorWithReturn = {
    next: function () {
      return { done: !!called++ };
    },
    'return': function () {
      SAFE_CLOSING = true;
    }
  };
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  iteratorWithReturn[ITERATOR] = function () {
    return this;
  };
  // eslint-disable-next-line es/no-array-from, no-throw-literal -- required for testing
  Array.from(iteratorWithReturn, function () { throw 2; });
} catch (error) { /* empty */ }

module.exports = function (exec, SKIP_CLOSING) {
  try {
    if (!SKIP_CLOSING && !SAFE_CLOSING) return false;
  } catch (error) { return false; } // workaround of old WebKit + `eval` bug
  var ITERATION_SUPPORT = false;
  var NEXT_REREAD = false;
  var STEP_ERRORS_CLOSING = false;
  var object = {};
  // V8 ~ Chrome < 65, Firefox < 60, Safari < 11 and ChakraCore read `next` on each step instead of once.
  // It also covers ChakraCore and Firefox < 45 calling `@@iterator` of a primitive with its wrapper object:
  // a direct check of that needs a temporary method on a built-in prototype, which deoptimizes the prototype
  try {
    object[ITERATOR] = function () {
      var iterator = {
        next: function () {
          var done = ITERATION_SUPPORT;
          ITERATION_SUPPORT = true;
          iterator.next = function () {
            NEXT_REREAD = true;
            return { done: true };
          };
          return { done: done, value: [{}, {}] };
        }
      };
      return iterator;
    };
    exec(object);
  } catch (error) { /* empty */ }
  // V8 ~ Chrome 51-53 and Rhino, and for some consumers modern V8 and Hermes,
  // incorrectly close the iterator on errors from IteratorStepValue
  // https://github.com/mozilla/rhino/issues/2627
  if (ITERATION_SUPPORT) try {
    object[ITERATOR] = function () {
      return {
        next: function () {
          // eslint-disable-next-line no-throw-literal -- required for testing
          return defineProperty({}, 'value', { get: function () { throw 1; } });
        },
        'return': function () {
          STEP_ERRORS_CLOSING = true;
        }
      };
    };
    exec(object);
  } catch (error) { /* empty */ }
  return ITERATION_SUPPORT && !NEXT_REREAD && !STEP_ERRORS_CLOSING;
};


/***/ }),
/* 174 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://tc39.es/ecma262/#sec-iterator.prototype-%symbol.dispose%
var call = __webpack_require__(34);
var defineBuiltIn = __webpack_require__(52);
var getMethod = __webpack_require__(38);
var hasOwn = __webpack_require__(5);
var wellKnownSymbol = __webpack_require__(12);
var IteratorPrototype = __webpack_require__(162).IteratorPrototype;

var DISPOSE = wellKnownSymbol('dispose');

if (!hasOwn(IteratorPrototype, DISPOSE)) {
  defineBuiltIn(IteratorPrototype, DISPOSE, function () {
    var $return = getMethod(this, 'return');
    if ($return !== undefined) call($return, this);
  });
}


/***/ }),
/* 175 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var notANaN = __webpack_require__(176);
var toPositiveInteger = __webpack_require__(177);
var iteratorClose = __webpack_require__(107);
var createIteratorProxy = __webpack_require__(164);
var iteratorHelperThrowsOnInvalidIterator = __webpack_require__(178);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);
var IS_PURE = __webpack_require__(15);

var $RangeError = RangeError;
var $Infinity = Infinity;

// eslint-disable-next-line es/no-iterator, es/no-iterator-prototype-drop -- safe
var nativeDrop = !IS_PURE && iteratorHelperThrowsOnInvalidIterator('drop', 0) && Iterator.prototype.drop;

var FORCED = !nativeDrop || iteratorHelperWithoutClosingOnEarlyError('drop', RangeError) || !function () {
  try {
    // eslint-disable-next-line es/no-iterator, es/no-iterator-prototype-drop -- detection
    Iterator.prototype.drop.call({
      next: function () { return { done: true }; }
    }, 0x20000000000000);
  } catch (error) {
    return error instanceof $RangeError;
  }
}();

var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var next = this.next;
  var result, done;
  while (this.remaining) {
    this.remaining--;
    result = anObject(call(next, iterator));
    done = this.done = !!result.done;
    if (done) return;
  }
  result = anObject(call(next, iterator));
  done = this.done = !!result.done;
  if (!done) return result.value;
});

// `Iterator.prototype.drop` method
// https://tc39.es/ecma262/#sec-iterator.prototype.drop
$({ target: 'Iterator', proto: true, real: true, forced: FORCED }, {
  drop: function drop(limit) {
    anObject(this);
    var remaining;
    try {
      remaining = toPositiveInteger(notANaN(+limit));
      if (remaining > 0x1FFFFFFFFFFFFF && remaining !== $Infinity) {
        throw new $RangeError('The argument should be a safe integer');
      }
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    // native method has only bugs of the argument validation
    if (nativeDrop) return call(nativeDrop, this, remaining);

    return new IteratorProxy(getIteratorDirect(this), {
      remaining: remaining
    });
  }
});


/***/ }),
/* 176 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $RangeError = RangeError;

module.exports = function (it) {
  // eslint-disable-next-line no-self-compare -- NaN check
  if (it === it) return it;
  throw new $RangeError('NaN is not allowed');
};


/***/ }),
/* 177 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toIntegerOrInfinity = __webpack_require__(68);

var $RangeError = RangeError;

module.exports = function (it) {
  var result = toIntegerOrInfinity(it);
  if (result < 0) throw new $RangeError("The argument can't be less than 0");
  return result;
};


/***/ }),
/* 178 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// Should throw an error on invalid iterator
// https://issues.chromium.org/issues/336839115
module.exports = function (methodName, argument) {
  // eslint-disable-next-line es/no-iterator -- required for testing
  var method = typeof Iterator == 'function' && Iterator.prototype[methodName];
  if (method) try {
    method.call({ next: null }, argument).next();
  } catch (error) {
    return true;
  }
};


/***/ }),
/* 179 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);

// https://github.com/tc39/ecma262/pull/3467
module.exports = function (METHOD_NAME, ExpectedError) {
  var Iterator = globalThis.Iterator;
  var IteratorPrototype = Iterator && Iterator.prototype;
  var method = IteratorPrototype && IteratorPrototype[METHOD_NAME];

  var CLOSED = false;

  if (method) try {
    method.call({
      next: function () { return { done: true }; },
      'return': function () { CLOSED = true; }
    }, -1);
  } catch (error) {
    // https://bugs.webkit.org/show_bug.cgi?id=291195
    if (!(error instanceof ExpectedError)) CLOSED = false;
  }

  if (!CLOSED) return method;
};


/***/ }),
/* 180 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var iterate = __webpack_require__(100);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var iteratorClose = __webpack_require__(107);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);

var everyWithoutClosingOnEarlyError = iteratorHelperWithoutClosingOnEarlyError('every', TypeError);

// `Iterator.prototype.every` method
// https://tc39.es/ecma262/#sec-iterator.prototype.every
$({ target: 'Iterator', proto: true, real: true, forced: everyWithoutClosingOnEarlyError }, {
  every: function every(predicate) {
    anObject(this);
    try {
      aCallable(predicate);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (everyWithoutClosingOnEarlyError) return call(everyWithoutClosingOnEarlyError, this, predicate);

    var record = getIteratorDirect(this);
    var counter = 0;
    return !iterate(record, function (value, stop) {
      if (!predicate(value, counter++)) return stop();
    }, { IS_RECORD: true, INTERRUPTED: true }).stopped;
  }
});


/***/ }),
/* 181 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var createIteratorProxy = __webpack_require__(164);
var callWithSafeIterationClosing = __webpack_require__(182);
var IS_PURE = __webpack_require__(15);
var iteratorClose = __webpack_require__(107);
var iteratorHelperThrowsOnInvalidIterator = __webpack_require__(178);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);

var FILTER_WITHOUT_THROWING_ON_INVALID_ITERATOR = !IS_PURE && !iteratorHelperThrowsOnInvalidIterator('filter', function () { /* empty */ });
var filterWithoutClosingOnEarlyError = !IS_PURE && !FILTER_WITHOUT_THROWING_ON_INVALID_ITERATOR
  && iteratorHelperWithoutClosingOnEarlyError('filter', TypeError);

var FORCED = IS_PURE || FILTER_WITHOUT_THROWING_ON_INVALID_ITERATOR || filterWithoutClosingOnEarlyError;

var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var predicate = this.predicate;
  var next = this.next;
  var result, done, value;
  while (true) {
    result = anObject(call(next, iterator));
    done = this.done = !!result.done;
    if (done) return;
    value = result.value;
    if (callWithSafeIterationClosing(iterator, predicate, [value, this.counter++], true)) return value;
  }
});

// `Iterator.prototype.filter` method
// https://tc39.es/ecma262/#sec-iterator.prototype.filter
$({ target: 'Iterator', proto: true, real: true, forced: FORCED }, {
  filter: function filter(predicate) {
    anObject(this);
    try {
      aCallable(predicate);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (filterWithoutClosingOnEarlyError) return call(filterWithoutClosingOnEarlyError, this, predicate);

    return new IteratorProxy(getIteratorDirect(this), {
      predicate: predicate
    });
  }
});


/***/ }),
/* 182 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var anObject = __webpack_require__(31);
var iteratorClose = __webpack_require__(107);

// call something on iterator step with safe closing on error
module.exports = function (iterator, fn, value, ENTRIES) {
  try {
    return ENTRIES ? fn(anObject(value)[0], value[1]) : fn(value);
  } catch (error) {
    iteratorClose(iterator, 'throw', error);
  }
};


/***/ }),
/* 183 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var iterate = __webpack_require__(100);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var iteratorClose = __webpack_require__(107);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);

var findWithoutClosingOnEarlyError = iteratorHelperWithoutClosingOnEarlyError('find', TypeError);

// `Iterator.prototype.find` method
// https://tc39.es/ecma262/#sec-iterator.prototype.find
$({ target: 'Iterator', proto: true, real: true, forced: findWithoutClosingOnEarlyError }, {
  find: function find(predicate) {
    anObject(this);
    try {
      aCallable(predicate);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (findWithoutClosingOnEarlyError) return call(findWithoutClosingOnEarlyError, this, predicate);

    var record = getIteratorDirect(this);
    var counter = 0;
    return iterate(record, function (value, stop) {
      if (predicate(value, counter++)) return stop(value);
    }, { IS_RECORD: true, INTERRUPTED: true }).result;
  }
});


/***/ }),
/* 184 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var getIteratorFlattenable = __webpack_require__(185);
var createIteratorProxy = __webpack_require__(164);
var iteratorClose = __webpack_require__(107);
var fails = __webpack_require__(8);
var IS_PURE = __webpack_require__(15);
var iteratorHelperThrowsOnInvalidIterator = __webpack_require__(178);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);

// Should not throw an error for an iterator without `return` method. Fixed in Safari 26.2
// https://bugs.webkit.org/show_bug.cgi?id=297532
var THROWS_ON_ITERATOR_WITHOUT_RETURN = !IS_PURE && fails(function () {
  // eslint-disable-next-line es/no-array-prototype-values, es/no-iterator-prototype-flatmap, es/no-iterator-prototype-find -- testing
  return [1].values()
    .flatMap(function () { return [1]; })
    .find(function () { return true; }) !== 1;
});

var FLAT_MAP_WITHOUT_THROWING_ON_INVALID_ITERATOR = !IS_PURE && !THROWS_ON_ITERATOR_WITHOUT_RETURN
  && !iteratorHelperThrowsOnInvalidIterator('flatMap', function () { /* empty */ });

var flatMapWithoutClosingOnEarlyError = !IS_PURE && !THROWS_ON_ITERATOR_WITHOUT_RETURN && !FLAT_MAP_WITHOUT_THROWING_ON_INVALID_ITERATOR
  && iteratorHelperWithoutClosingOnEarlyError('flatMap', TypeError);

var FORCED = IS_PURE || THROWS_ON_ITERATOR_WITHOUT_RETURN || FLAT_MAP_WITHOUT_THROWING_ON_INVALID_ITERATOR
  || flatMapWithoutClosingOnEarlyError;

var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var mapper = this.mapper;
  var result, inner;

  while (true) {
    if (inner = this.inner) try {
      result = anObject(call(inner.next, inner.iterator));
      if (!result.done) return result.value;
      this.inner = null;
    } catch (error) { iteratorClose(iterator, 'throw', error); }

    result = anObject(call(this.next, iterator));

    if (this.done = !!result.done) return;

    var value = result.value;
    try {
      this.inner = getIteratorFlattenable(mapper(value, this.counter++), false);
    } catch (error) { iteratorClose(iterator, 'throw', error); }
  }
});

// `Iterator.prototype.flatMap` method
// https://tc39.es/ecma262/#sec-iterator.prototype.flatmap
$({ target: 'Iterator', proto: true, real: true, forced: FORCED }, {
  flatMap: function flatMap(mapper) {
    anObject(this);
    try {
      aCallable(mapper);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (flatMapWithoutClosingOnEarlyError) return call(flatMapWithoutClosingOnEarlyError, this, mapper);

    return new IteratorProxy(getIteratorDirect(this), {
      mapper: mapper,
      inner: null
    });
  }
});


/***/ }),
/* 185 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var getIteratorMethod = __webpack_require__(106);

module.exports = function (obj, stringHandling) {
  if (!stringHandling || typeof obj !== 'string') anObject(obj);
  var method = getIteratorMethod(obj);
  return getIteratorDirect(anObject(method !== undefined ? call(method, obj) : obj));
};


/***/ }),
/* 186 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var iterate = __webpack_require__(100);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var iteratorClose = __webpack_require__(107);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);

var forEachWithoutClosingOnEarlyError = iteratorHelperWithoutClosingOnEarlyError('forEach', TypeError);

// `Iterator.prototype.forEach` method
// https://tc39.es/ecma262/#sec-iterator.prototype.foreach
$({ target: 'Iterator', proto: true, real: true, forced: forEachWithoutClosingOnEarlyError }, {
  forEach: function forEach(fn) {
    anObject(this);
    try {
      aCallable(fn);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (forEachWithoutClosingOnEarlyError) return call(forEachWithoutClosingOnEarlyError, this, fn);

    var record = getIteratorDirect(this);
    var counter = 0;
    iterate(record, function (value) {
      fn(value, counter++);
    }, { IS_RECORD: true });
  }
});


/***/ }),
/* 187 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var isPrototypeOf = __webpack_require__(37);
var IteratorPrototype = __webpack_require__(162).IteratorPrototype;
var createIteratorProxy = __webpack_require__(164);
var getIteratorFlattenable = __webpack_require__(185);
var IS_PURE = __webpack_require__(15);

var FORCED = IS_PURE || function () {
  // Should not throw when an underlying iterator's `return` method is null
  // https://bugs.webkit.org/show_bug.cgi?id=288714
  try {
    // eslint-disable-next-line es/no-iterator -- required for testing
    Iterator.from({ 'return': null })['return']();
  } catch (error) {
    return true;
  }
}();

var IteratorProxy = createIteratorProxy(function () {
  return call(this.next, this.iterator);
}, true);

// `Iterator.from` method
// https://tc39.es/ecma262/#sec-iterator.from
$({ target: 'Iterator', stat: true, forced: FORCED }, {
  from: function from(O) {
    var iteratorRecord = getIteratorFlattenable(O, true);
    return isPrototypeOf(IteratorPrototype, iteratorRecord.iterator)
      ? iteratorRecord.iterator
      : new IteratorProxy(iteratorRecord);
  }
});


/***/ }),
/* 188 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anObject = __webpack_require__(31);
var isIntegralNumber = __webpack_require__(171);
var iterate = __webpack_require__(100);
var iteratorClose = __webpack_require__(107);
var sameValueZero = __webpack_require__(189);
var IS_PURE = __webpack_require__(15);

var $RangeError = RangeError;
var $TypeError = TypeError;
var $Infinity = Infinity;

var INVALID_SKIPPED_ELEMENTS = 'skippedElements should be a non-negative safe integer or Infinity';

// `Iterator.prototype.includes` method
// https://tc39.es/ecma262/#sec-iterator.prototype.includes
$({ target: 'Iterator', proto: true, real: true, forced: IS_PURE }, {
  includes: function includes(searchElement /* , skippedElements */) {
    anObject(this);
    var skippedElements = arguments.length > 1 ? arguments[1] : undefined;
    var skipped = 0;
    var toSkip;
    try {
      if (skippedElements === undefined) {
        toSkip = 0;
      } else if (skippedElements === $Infinity || skippedElements === -$Infinity || isIntegralNumber(skippedElements)) {
        toSkip = skippedElements;
      } else {
        throw new $TypeError(INVALID_SKIPPED_ELEMENTS);
      }
      if (toSkip < 0 || (toSkip !== $Infinity && toSkip > 0x1FFFFFFFFFFFFF)) {
        throw new $RangeError(INVALID_SKIPPED_ELEMENTS);
      }
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    return iterate(this, function (value, stop) {
      if (skipped < toSkip) skipped++;
      else if (sameValueZero(value, searchElement)) return stop();
    }, { IS_ITERATOR: true, INTERRUPTED: true }).stopped;
  }
});


/***/ }),
/* 189 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// `SameValueZero` abstract operation
// https://tc39.es/ecma262/#sec-samevaluezero
module.exports = function (x, y) {
  // eslint-disable-next-line no-self-compare -- NaN check
  return x === y || x !== x && y !== y;
};


/***/ }),
/* 190 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $toString = __webpack_require__(84);
var anObject = __webpack_require__(31);
var isNullOrUndefined = __webpack_require__(10);
var iterate = __webpack_require__(100);
var iteratorClose = __webpack_require__(107);
var uncurryThis = __webpack_require__(6);
var IS_PURE = __webpack_require__(15);

var $join = uncurryThis([].join);
var push = uncurryThis([].push);

// `Iterator.prototype.join` method
// https://tc39.es/ecma262/#sec-iterator.prototype.join
$({ target: 'Iterator', proto: true, real: true, forced: IS_PURE }, {
  join: function join(separator) {
    anObject(this);
    var sep;
    try {
      sep = separator === undefined ? ',' : $toString(separator);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }
    var result = [];
    iterate(this, function (value) {
      push(result, isNullOrUndefined(value) ? '' : $toString(value));
    }, { IS_ITERATOR: true });
    return $join(result, sep);
  }
});


/***/ }),
/* 191 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var createIteratorProxy = __webpack_require__(164);
var callWithSafeIterationClosing = __webpack_require__(182);
var iteratorClose = __webpack_require__(107);
var iteratorHelperThrowsOnInvalidIterator = __webpack_require__(178);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);
var IS_PURE = __webpack_require__(15);

var MAP_WITHOUT_THROWING_ON_INVALID_ITERATOR = !IS_PURE && !iteratorHelperThrowsOnInvalidIterator('map', function () { /* empty */ });
var mapWithoutClosingOnEarlyError = !IS_PURE && !MAP_WITHOUT_THROWING_ON_INVALID_ITERATOR
  && iteratorHelperWithoutClosingOnEarlyError('map', TypeError);

var FORCED = IS_PURE || MAP_WITHOUT_THROWING_ON_INVALID_ITERATOR || mapWithoutClosingOnEarlyError;

var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  var result = anObject(call(this.next, iterator));
  var done = this.done = !!result.done;
  if (!done) return callWithSafeIterationClosing(iterator, this.mapper, [result.value, this.counter++], true);
});

// `Iterator.prototype.map` method
// https://tc39.es/ecma262/#sec-iterator.prototype.map
$({ target: 'Iterator', proto: true, real: true, forced: FORCED }, {
  map: function map(mapper) {
    anObject(this);
    try {
      aCallable(mapper);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (mapWithoutClosingOnEarlyError) return call(mapWithoutClosingOnEarlyError, this, mapper);

    return new IteratorProxy(getIteratorDirect(this), {
      mapper: mapper
    });
  }
});


/***/ }),
/* 192 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var iterate = __webpack_require__(100);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var iteratorClose = __webpack_require__(107);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);
var apply = __webpack_require__(75);
var fails = __webpack_require__(8);

var $TypeError = TypeError;

// https://bugs.webkit.org/show_bug.cgi?id=291651
var FAILS_ON_INITIAL_UNDEFINED = fails(function () {
  // eslint-disable-next-line es/no-iterator-prototype-reduce, es/no-array-prototype-keys, array-callback-return -- required for testing
  [].keys().reduce(function () { /* empty */ }, undefined);
});

var reduceWithoutClosingOnEarlyError = !FAILS_ON_INITIAL_UNDEFINED && iteratorHelperWithoutClosingOnEarlyError('reduce', $TypeError);

// `Iterator.prototype.reduce` method
// https://tc39.es/ecma262/#sec-iterator.prototype.reduce
$({ target: 'Iterator', proto: true, real: true, forced: FAILS_ON_INITIAL_UNDEFINED || reduceWithoutClosingOnEarlyError }, {
  reduce: function reduce(reducer /* , initialValue */) {
    anObject(this);
    try {
      aCallable(reducer);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    var noInitial = arguments.length < 2;
    var accumulator = noInitial ? undefined : arguments[1];
    if (reduceWithoutClosingOnEarlyError) {
      return apply(reduceWithoutClosingOnEarlyError, this, noInitial ? [reducer] : [reducer, accumulator]);
    }
    var record = getIteratorDirect(this);
    var counter = 0;
    iterate(record, function (value) {
      if (noInitial) {
        noInitial = false;
        accumulator = value;
      } else {
        accumulator = reducer(accumulator, value, counter);
      }
      counter++;
    }, { IS_RECORD: true });
    if (noInitial) throw new $TypeError('Reduce of empty iterator with no initial value');
    return accumulator;
  }
});


/***/ }),
/* 193 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var iterate = __webpack_require__(100);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var iteratorClose = __webpack_require__(107);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);

var someWithoutClosingOnEarlyError = iteratorHelperWithoutClosingOnEarlyError('some', TypeError);

// `Iterator.prototype.some` method
// https://tc39.es/ecma262/#sec-iterator.prototype.some
$({ target: 'Iterator', proto: true, real: true, forced: someWithoutClosingOnEarlyError }, {
  some: function some(predicate) {
    anObject(this);
    try {
      aCallable(predicate);
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    if (someWithoutClosingOnEarlyError) return call(someWithoutClosingOnEarlyError, this, predicate);

    var record = getIteratorDirect(this);
    var counter = 0;
    return iterate(record, function (value, stop) {
      if (predicate(value, counter++)) return stop();
    }, { IS_RECORD: true, INTERRUPTED: true }).stopped;
  }
});


/***/ }),
/* 194 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var notANaN = __webpack_require__(176);
var toPositiveInteger = __webpack_require__(177);
var createIteratorProxy = __webpack_require__(164);
var iteratorClose = __webpack_require__(107);
var iteratorHelperThrowsOnInvalidIterator = __webpack_require__(178);
var iteratorHelperWithoutClosingOnEarlyError = __webpack_require__(179);
var IS_PURE = __webpack_require__(15);

var $RangeError = RangeError;
var $Infinity = Infinity;

// eslint-disable-next-line es/no-iterator, es/no-iterator-prototype-take -- safe
var nativeTake = !IS_PURE && iteratorHelperThrowsOnInvalidIterator('take', 1) && Iterator.prototype.take;

var FORCED = !nativeTake || iteratorHelperWithoutClosingOnEarlyError('take', RangeError) || !function () {
  try {
    // eslint-disable-next-line es/no-iterator, es/no-iterator-prototype-take -- detection
    Iterator.prototype.take.call({
      next: function () { return { done: true }; }
    }, 0x20000000000000);
  } catch (error) {
    return error instanceof $RangeError;
  }
}();

var IteratorProxy = createIteratorProxy(function () {
  var iterator = this.iterator;
  if (!this.remaining--) {
    this.done = true;
    return iteratorClose(iterator, 'normal', undefined);
  }
  var result = anObject(call(this.next, iterator));
  var done = this.done = !!result.done;
  if (!done) return result.value;
});

// `Iterator.prototype.take` method
// https://tc39.es/ecma262/#sec-iterator.prototype.take
$({ target: 'Iterator', proto: true, real: true, forced: FORCED }, {
  take: function take(limit) {
    anObject(this);
    var remaining;
    try {
      remaining = toPositiveInteger(notANaN(+limit));
      if (remaining > 0x1FFFFFFFFFFFFF && remaining !== $Infinity) {
        throw new $RangeError('The argument should be a safe integer');
      }
    } catch (error) {
      iteratorClose(this, 'throw', error);
    }

    // native method has only bugs of the argument validation
    if (nativeTake) return call(nativeTake, this, remaining);

    return new IteratorProxy(getIteratorDirect(this), {
      remaining: remaining
    });
  }
});


/***/ }),
/* 195 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anObject = __webpack_require__(31);
var createProperty = __webpack_require__(123);
var iterate = __webpack_require__(100);
var getIteratorDirect = __webpack_require__(169);

// `Iterator.prototype.toArray` method
// https://tc39.es/ecma262/#sec-iterator.prototype.toarray
$({ target: 'Iterator', proto: true, real: true }, {
  toArray: function toArray() {
    var result = [];
    var index = 0;
    iterate(getIteratorDirect(anObject(this)), function (element) {
      createProperty(result, index++, element);
    }, { IS_RECORD: true });
    return result;
  }
});


/***/ }),
/* 196 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var iteratorWindow = __webpack_require__(197);
var IS_PURE = __webpack_require__(15);

// `Iterator.prototype.windows` method
// https://tc39.es/ecma262/#sec-iterator.prototype.windows
$({ target: 'Iterator', proto: true, real: true, forced: IS_PURE }, {
  windows: function windows(windowSize /* , undersized */) {
    return iteratorWindow(this, windowSize, arguments.length < 2 ? undefined : arguments[1]);
  }
});


/***/ }),
/* 197 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var anObject = __webpack_require__(31);
var call = __webpack_require__(34);
var createIteratorProxy = __webpack_require__(164);
var createIterResultObject = __webpack_require__(166);
var getIteratorDirect = __webpack_require__(169);
var iteratorClose = __webpack_require__(107);
var chunkSizeValidation = __webpack_require__(170);
var arraySliceSimple = __webpack_require__(198);
var V8_VERSION = __webpack_require__(19);
var uncurryThis = __webpack_require__(6);

var $TypeError = TypeError;
var push = uncurryThis([].push);
var nativeSlice = uncurryThis([].slice);
// V8 < 3.30 can lose elements through inherited setters.
var ASSIGNS_ELEMENTS = V8_VERSION && V8_VERSION < 40;
var ALLOW_PARTIAL = 'allow-partial';

var IteratorProxy = createIteratorProxy(function () {
  var slice = ASSIGNS_ELEMENTS ? arraySliceSimple : nativeSlice;
  var iterator = this.iterator;
  var next = this.next;
  var buffer = this.buffer;
  var windowSize = this.windowSize;
  var allowPartial = this.allowPartial;
  var result, done;
  while (true) {
    result = anObject(call(next, iterator));
    done = this.done = !!result.done;
    if (allowPartial && done && buffer.length && buffer.length < windowSize) return createIterResultObject(slice(buffer), false);
    if (done) return createIterResultObject(undefined, true);

    if (buffer.length === windowSize) this.buffer = buffer = slice(buffer, 1);
    push(buffer, result.value);
    if (buffer.length === windowSize) return createIterResultObject(slice(buffer), false);
  }
}, false, true);

// `Iterator.prototype.windows` and obsolete `Iterator.prototype.sliding` methods
// https://tc39.es/ecma262/#sec-iterator.prototype.windows
module.exports = function (O, windowSize, undersized) {
  anObject(O);
  chunkSizeValidation(windowSize, O);
  if (undersized !== undefined && undersized !== 'only-full' && undersized !== ALLOW_PARTIAL) {
    return iteratorClose(O, 'throw', new $TypeError('Incorrect `undersized` argument'));
  }
  return new IteratorProxy(getIteratorDirect(O), {
    windowSize: windowSize,
    buffer: [],
    allowPartial: undersized === ALLOW_PARTIAL
  });
};


/***/ }),
/* 198 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var createPropertyDescriptor = __webpack_require__(44);

var $Array = Array;
// eslint-disable-next-line es/no-object-defineproperty -- guarded by DESCRIPTORS
var defineProperty = Object.defineProperty;

// Dense internal lists with normalized bounds. Avoid Array species and inherited index setters.
module.exports = function (list, start, end) {
  var k = start || 0;
  var fin = end === undefined ? list.length : end;
  var result = new $Array(fin > k ? fin - k : 0);
  for (var n = 0; k < fin; k++, n++) {
    var value = list[k];
    if (DESCRIPTORS && n in result) defineProperty(result, n, createPropertyDescriptor(0, value));
    else result[n] = value;
  }
  return result;
};


/***/ }),
/* 199 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anObject = __webpack_require__(31);
var anObjectOrUndefined = __webpack_require__(200);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var getIteratorRecord = __webpack_require__(201);
var getIteratorFlattenable = __webpack_require__(185);
var getModeOption = __webpack_require__(202);
var iteratorClose = __webpack_require__(107);
var iteratorCloseAll = __webpack_require__(167);
var iteratorZip = __webpack_require__(203);
var IS_PURE = __webpack_require__(15);

var concat = uncurryThis([].concat);
var push = uncurryThis([].push);
var THROW = 'throw';

// `Iterator.zip` method
// https://tc39.es/ecma262/#sec-iterator.zip
$({ target: 'Iterator', stat: true, forced: IS_PURE }, {
  zip: function zip(iterables /* , options */) {
    anObject(iterables);
    var options = arguments.length > 1 ? anObjectOrUndefined(arguments[1]) : undefined;
    var mode = getModeOption(options);
    var paddingOption = mode === 'longest' ? anObjectOrUndefined(options && options.padding) : undefined;

    var iters = [];
    var padding = [];
    var inputIter = getIteratorRecord(iterables);
    var iter, done, next;
    while (!done) {
      try {
        next = anObject(call(inputIter.next, inputIter.iterator));
        done = next.done;
        if (!done) next = next.value;
      } catch (error) {
        return iteratorCloseAll(iters, THROW, error);
      }
      if (!done) {
        try {
          iter = getIteratorFlattenable(next, false);
        } catch (error) {
          return iteratorCloseAll(concat([inputIter], iters), THROW, error);
        }
        push(iters, iter);
      }
    }

    var iterCount = iters.length;
    var i, paddingDone, paddingIter;
    if (mode === 'longest') {
      if (paddingOption === undefined) {
        for (i = 0; i < iterCount; i++) push(padding, undefined);
      } else {
        try {
          paddingIter = getIteratorRecord(paddingOption);
        } catch (error) {
          return iteratorCloseAll(iters, THROW, error);
        }
        var usingIterator = true;
        for (i = 0; i < iterCount; i++) {
          if (usingIterator) {
            try {
              next = anObject(call(paddingIter.next, paddingIter.iterator));
              paddingDone = next.done;
              next = paddingDone ? undefined : next.value;
            } catch (error) {
              return iteratorCloseAll(iters, THROW, error);
            }
            if (paddingDone) {
              usingIterator = false;
            } else {
              push(padding, next);
            }
          } else {
            push(padding, undefined);
          }
        }

        if (usingIterator) {
          try {
            iteratorClose(paddingIter.iterator, 'normal');
          } catch (error) {
            return iteratorCloseAll(iters, THROW, error);
          }
        }
      }
    }

    return iteratorZip(iters, mode, padding);
  }
});


/***/ }),
/* 200 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isObject = __webpack_require__(28);

var $String = String;
var $TypeError = TypeError;

module.exports = function (argument) {
  if (argument === undefined || isObject(argument)) return argument;
  throw new $TypeError($String(argument) + ' is not an object or undefined');
};


/***/ }),
/* 201 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getIterator = __webpack_require__(105);
var getIteratorDirect = __webpack_require__(169);

module.exports = function (argument) {
  return getIteratorDirect(getIterator(argument));
};


/***/ }),
/* 202 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $TypeError = TypeError;

module.exports = function (options) {
  var mode = options && options.mode;
  if (mode === undefined || mode === 'shortest' || mode === 'longest' || mode === 'strict') return mode || 'shortest';
  throw new $TypeError('Incorrect `mode` option');
};


/***/ }),
/* 203 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var slice = __webpack_require__(198);
var uncurryThis = __webpack_require__(6);
var anObject = __webpack_require__(31);
var createIteratorProxy = __webpack_require__(164);
var iteratorCloseAll = __webpack_require__(167);

var $TypeError = TypeError;
var push = uncurryThis([].push);
var ITERATORS_LENGTH_MISMATCH = 'Iterators have different lengths';
var THROW = 'throw';

var IteratorProxy = createIteratorProxy(function () {
  var iterCount = this.iterCount;
  if (!iterCount) {
    this.done = true;
    return;
  }
  var openIters = this.openIters;
  var iters = this.iters;
  var padding = this.padding;
  var mode = this.mode;
  var finishResults = this.finishResults;

  var results = [];
  var result, done;
  for (var i = 0; i < iterCount; i++) {
    var iter = iters[i];
    if (iter === null) {
      result = padding[i];
    } else {
      try {
        result = anObject(call(iter.next, iter.iterator));
        done = result.done;
        if (!done) result = result.value;
      } catch (error) {
        openIters[i] = undefined;
        return iteratorCloseAll(openIters, THROW, error);
      }
      if (done) {
        openIters[i] = undefined;
        this.openItersCount--;
        if (mode === 'shortest') {
          this.done = true;
          return iteratorCloseAll(openIters, 'normal', undefined);
        }
        if (mode === 'strict') {
          if (i) {
            return iteratorCloseAll(openIters, THROW, new $TypeError(ITERATORS_LENGTH_MISMATCH));
          }

          var open, openDone;
          for (var k = 1; k < iterCount; k++) {
            // eslint-disable-next-line max-depth -- specification case
            try {
              open = anObject(call(iters[k].next, iters[k].iterator));
              openDone = open.done;
            } catch (error) {
              openIters[k] = undefined;
              return iteratorCloseAll(openIters, THROW, error);
            }
            // eslint-disable-next-line max-depth -- specification case
            if (openDone) {
              openIters[k] = undefined;
              this.openItersCount--;
            } else {
              return iteratorCloseAll(openIters, THROW, new $TypeError(ITERATORS_LENGTH_MISMATCH));
            }
          }
          this.done = true;
          return;
        }
        if (!this.openItersCount) {
          this.done = true;
          return;
        }
        iters[i] = null;
        result = padding[i];
      }
    }
    push(results, result);
  }

  return finishResults ? finishResults(results) : results;
});

module.exports = function (iters, mode, padding, finishResults) {
  var iterCount = iters.length;
  return new IteratorProxy({
    iters: iters,
    iterCount: iterCount,
    openIters: slice(iters),
    openItersCount: iterCount,
    mode: mode,
    padding: padding,
    finishResults: finishResults
  });
};


/***/ }),
/* 204 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anObject = __webpack_require__(31);
var anObjectOrUndefined = __webpack_require__(200);
var createProperty = __webpack_require__(123);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var getBuiltIn = __webpack_require__(36);
var propertyIsEnumerableModule = __webpack_require__(43);
var getIteratorFlattenable = __webpack_require__(185);
var getModeOption = __webpack_require__(202);
var iteratorCloseAll = __webpack_require__(167);
var iteratorZip = __webpack_require__(203);
var IS_PURE = __webpack_require__(15);

var push = uncurryThis([].push);
var THROW = 'throw';

// `Iterator.zipKeyed` method
// https://tc39.es/ecma262/#sec-iterator.zipkeyed
$({ target: 'Iterator', stat: true, forced: IS_PURE }, {
  zipKeyed: function zipKeyed(iterables /* , options */) {
    anObject(iterables);
    var options = arguments.length > 1 ? anObjectOrUndefined(arguments[1]) : undefined;
    var mode = getModeOption(options);
    var paddingOption = mode === 'longest' ? anObjectOrUndefined(options && options.padding) : undefined;

    var iters = [];
    var padding = [];
    var allKeys = getBuiltIn('Reflect', 'ownKeys')(iterables);
    var keys = [];
    var propertyIsEnumerable = propertyIsEnumerableModule.f;
    var i, key, value;
    for (i = 0; i < allKeys.length; i++) try {
      key = allKeys[i];
      if (!call(propertyIsEnumerable, iterables, key)) continue;
      value = iterables[key];
      if (value !== undefined) {
        push(keys, key);
        push(iters, getIteratorFlattenable(value, false));
      }
    } catch (error) {
      return iteratorCloseAll(iters, THROW, error);
    }

    var iterCount = iters.length;
    if (mode === 'longest') {
      if (paddingOption === undefined) {
        for (i = 0; i < iterCount; i++) push(padding, undefined);
      } else {
        for (i = 0; i < keys.length; i++) {
          try {
            value = paddingOption[keys[i]];
          } catch (error) {
            return iteratorCloseAll(iters, THROW, error);
          }
          push(padding, value);
        }
      }
    }

    return iteratorZip(iters, mode, padding, function (results) {
      var obj = getBuiltIn('Object', 'create')(null);
      for (var j = 0; j < iterCount; j++) {
        createProperty(obj, keys[j], results[j]);
      }
      return obj;
    });
  }
});


/***/ }),
/* 205 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var NATIVE_RAW_JSON = __webpack_require__(206);
var isRawJSON = __webpack_require__(207);

// `JSON.isRawJSON` method
// https://tc39.es/ecma262/#sec-json.israwjson
// https://github.com/tc39/proposal-json-parse-with-source
$({ target: 'JSON', stat: true, forced: !NATIVE_RAW_JSON }, {
  isRawJSON: isRawJSON
});


/***/ }),
/* 206 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-json -- safe */
var fails = __webpack_require__(8);
var enforceInternalState = __webpack_require__(56).enforce;

module.exports = !fails(function () {
  var unsafeInt = '9007199254740993';
  // eslint-disable-next-line es/no-json-rawjson -- feature detection
  var raw = JSON.rawJSON(unsafeInt);
  // eslint-disable-next-line es/no-json-israwjson -- feature detection
  if (!JSON.isRawJSON(raw) || JSON.stringify(raw) !== unsafeInt) return true;
  // JavaScriptCore in Bun 1.1.43 - 1.2.2 frees the structure of raw JSON objects on a GC that finds no such object alive,
  // the next raw JSON object is broken or crashes the engine, https://bugs.webkit.org/show_bug.cgi?id=286154
  // so the checked object stays alive in the state of `JSON`
  enforceInternalState(JSON).raw = raw;
});


/***/ }),
/* 207 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var isObject = __webpack_require__(28);
var getInternalState = __webpack_require__(56).get;
var NATIVE_RAW_JSON = __webpack_require__(206);

// only a native `JSON.isRawJSON` sees the internal slot of native raw JSON objects
module.exports = NATIVE_RAW_JSON ? getBuiltIn('JSON', 'isRawJSON') : function isRawJSON(O) {
  if (!isObject(O)) return false;
  var state = getInternalState(O);
  return !!state && state.type === 'RawJSON';
};


/***/ }),
/* 208 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var DESCRIPTORS = __webpack_require__(25);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var call = __webpack_require__(34);
var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);
var isArray = __webpack_require__(117);
var hasOwn = __webpack_require__(5);
var sameValue = __webpack_require__(209);
var toString = __webpack_require__(84);
var lengthOfArrayLike = __webpack_require__(70);
var createProperty = __webpack_require__(123);
var createPropertyDescriptor = __webpack_require__(44);
var fails = __webpack_require__(8);
var parseJSONString = __webpack_require__(210);
var V8_VERSION = __webpack_require__(19);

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
var nativeParse = JSON && JSON.parse;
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
  if (value === undefined) delete object[key];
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


/***/ }),
/* 209 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// `SameValue` abstract operation
// https://tc39.es/ecma262/#sec-samevalue
// eslint-disable-next-line es/no-object-is -- safe
module.exports = Object.is || function is(x, y) {
  // eslint-disable-next-line no-self-compare -- NaN check
  return x === y ? x !== 0 || 1 / x === 1 / y : x !== x && y !== y;
};


/***/ }),
/* 210 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var hasOwn = __webpack_require__(5);

var $SyntaxError = SyntaxError;
var $parseInt = parseInt;
var fromCharCode = String.fromCharCode;
var at = uncurryThis(''.charAt);
var slice = uncurryThis(''.slice);
var exec = uncurryThis(/./.exec);

var codePoints = {
  '\\"': '"',
  '\\\\': '\\',
  '\\/': '/',
  '\\b': '\b',
  '\\f': '\f',
  '\\n': '\n',
  '\\r': '\r',
  '\\t': '\t'
};

var IS_4_HEX_DIGITS = /^[\da-f]{4}$/i;
// eslint-disable-next-line regexp/no-control-character -- safe
var IS_C0_CONTROL_CODE = /^[\u0000-\u001F]$/;

module.exports = function (source, i) {
  var unterminated = true;
  var value = '';
  while (i < source.length) {
    var chr = at(source, i);
    if (chr === '\\') {
      var twoChars = slice(source, i, i + 2);
      if (hasOwn(codePoints, twoChars)) {
        value += codePoints[twoChars];
        i += 2;
      } else if (twoChars === '\\u') {
        i += 2;
        var fourHexDigits = slice(source, i, i + 4);
        if (!exec(IS_4_HEX_DIGITS, fourHexDigits)) throw new $SyntaxError('Bad Unicode escape at: ' + i);
        value += fromCharCode($parseInt(fourHexDigits, 16));
        i += 4;
      } else throw new $SyntaxError('Unknown escape sequence: "' + twoChars + '"');
    } else if (chr === '"') {
      unterminated = false;
      i++;
      break;
    } else {
      if (exec(IS_C0_CONTROL_CODE, chr)) throw new $SyntaxError('Bad control character in string literal at: ' + i);
      value += chr;
      i++;
    }
  }
  if (unterminated) throw new $SyntaxError('Unterminated string at: ' + i);
  return { value: value, end: i };
};


/***/ }),
/* 211 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var FREEZING = __webpack_require__(212);
var NATIVE_RAW_JSON = __webpack_require__(206);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var toString = __webpack_require__(84);
var createProperty = __webpack_require__(123);
var setInternalState = __webpack_require__(56).set;

var $SyntaxError = SyntaxError;
var parse = getBuiltIn('JSON', 'parse');
var create = getBuiltIn('Object', 'create');
var freeze = getBuiltIn('Object', 'freeze');
var at = uncurryThis(''.charAt);

var ERROR_MESSAGE = 'Unacceptable as raw JSON';

var isWhitespace = function (it) {
  return it === ' ' || it === '\t' || it === '\n' || it === '\r';
};

// `JSON.rawJSON` method
// https://tc39.es/ecma262/#sec-json.rawjson
// https://github.com/tc39/proposal-json-parse-with-source
$({ target: 'JSON', stat: true, forced: !NATIVE_RAW_JSON }, {
  rawJSON: function rawJSON(text) {
    var jsonString = toString(text);
    if (jsonString === '' || isWhitespace(at(jsonString, 0)) || isWhitespace(at(jsonString, jsonString.length - 1))) {
      throw new $SyntaxError(ERROR_MESSAGE);
    }
    var parsed = parse(jsonString);
    if (typeof parsed == 'object' && parsed !== null) throw new $SyntaxError(ERROR_MESSAGE);
    var obj = create(null);
    setInternalState(obj, { type: 'RawJSON' });
    createProperty(obj, 'rawJSON', jsonString);
    return FREEZING ? freeze(obj) : obj;
  }
});


/***/ }),
/* 212 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);

module.exports = !fails(function () {
  // eslint-disable-next-line es/no-object-isextensible, es/no-object-preventextensions -- required for testing
  return Object.isExtensible(Object.preventExtensions({}));
});


/***/ }),
/* 213 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var fails = __webpack_require__(8);
var isArray = __webpack_require__(117);
var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);
var create = __webpack_require__(96);
var isRawJSON = __webpack_require__(207);
var isSymbol = __webpack_require__(35);
var classof = __webpack_require__(22);
var thisNumberValue = __webpack_require__(214);
var includes = __webpack_require__(65).includes;
var hasOwn = __webpack_require__(5);
var toString = __webpack_require__(84);
var lengthOfArrayLike = __webpack_require__(70);
var uid = __webpack_require__(17);
var NATIVE_SYMBOL = __webpack_require__(18);
var NATIVE_RAW_JSON = __webpack_require__(206);

var $String = String;
var $TypeError = TypeError;
var $stringify = getBuiltIn('JSON', 'stringify');
var $BigInt = getBuiltIn('BigInt');
var stringValueOf = uncurryThis(''.valueOf);
var booleanValueOf = uncurryThis(true.valueOf);
var bigIntValueOf = $BigInt && uncurryThis($BigInt.prototype.valueOf);
var exec = uncurryThis(/./.exec);
var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var replace = uncurryThis(''.replace);
var slice = uncurryThis(''.slice);
var split = uncurryThis(''.split);
var stringIndexOf = uncurryThis(''.indexOf);
var join = uncurryThis([].join);
var push = uncurryThis([].push);
var pop = uncurryThis([].pop);
var numberToString = uncurryThis(1.1.toString);

var surrogate = /[\uD800-\uDFFF]/;
var surrogates = /[\uD800-\uDFFF]/g;
var leadingSurrogates = /^[\uD800-\uDBFF]$/;
var trailingSurrogates = /^[\uDC00-\uDFFF]$/;
var digits = /^\d+$/;

// a placeholder of a raw JSON value
var RAW_MARK = uid();
// a prefix of keys of a reordered object, see `createOrderedObject`
var KEY_MARK = uid();
// the last key of a reordered object, marks the end of its serialization
var END_MARK = uid();

var WRONG_SYMBOLS_CONVERSION = !NATIVE_SYMBOL || fails(function () {
  var symbol = getBuiltIn('Symbol')('stringify detection');
  // MS Edge converts symbol values to JSON as {}
  return $stringify([symbol]) !== '[null]'
    // WebKit converts symbol values to JSON as null
    || $stringify({ a: symbol }) !== '{}'
    // V8 throws on boxed symbols
    || $stringify(Object(symbol)) !== '{}';
});

// https://github.com/tc39/proposal-well-formed-stringify
var ILL_FORMED_UNICODE = fails(function () {
  return $stringify('\uDF06\uD834') !== '"\\udf06\\ud834"'
    || $stringify('\uDEAD') !== '"\\udead"';
});

var stringifyWithProperSymbolsConversion = WRONG_SYMBOLS_CONVERSION ? function (it, replacer, space) {
  return $stringify(it, function (key, value) {
    var replaced = call(replacer, this, key, value);
    if (!isSymbol(replaced)) return replaced;
  }, space);
} : $stringify;

var fixIllFormedJSON = function (match, offset, string) {
  var prev = charAt(string, offset - 1);
  var next = charAt(string, offset + 1);
  if (
    (exec(leadingSurrogates, match) && !exec(trailingSurrogates, next)) ||
    (exec(trailingSurrogates, match) && !exec(leadingSurrogates, prev))
  ) {
    return '\\u' + numberToString(charCodeAt(match, 0), 16);
  } return match;
};

// `PropertyList` of `JSON.stringify`
// https://tc39.es/ecma262/#sec-json.stringify
var getPropertyList = function (replacer) {
  if (!isArray(replacer)) return;
  var rawLength = lengthOfArrayLike(replacer);
  var propertyList = [];
  // A null-prototype set keeps deduplication linear. Prefix keys since Safari <= 5.1 reports
  // `__proto__` as own before insertion, while Chrome < 28 and NodeJS 0.10 ignore the assignment of `true`.
  var addedKeys = create(null);
  for (var i = 0; i < rawLength; i++) {
    var element = replacer[i];
    var key;
    if (typeof element == 'string') key = element;
    else if (typeof element == 'number' || classof(element) === 'Number' || classof(element) === 'String') key = toString(element);
    else continue;
    var addedKey = '$' + key;
    if (!hasOwn(addedKeys, addedKey)) {
      addedKeys[addedKey] = true;
      push(propertyList, key);
    }
  }
  return propertyList;
};

// values with such an internal slot are unwrapped by `SerializeJSONProperty` instead of being serialized as objects
var hasInternalSlot = function (valueOf, it) {
  try {
    valueOf(it);
    return true;
  } catch (error) {
    return false;
  }
};

// the slot check is expensive, so it's performed only for the kind reported by the value itself -
// a value lying about its kind via `Symbol.toStringTag` is serialized as an ordinary object
var isBoxedPrimitive = function (it) {
  var kind = classof(it);
  return (kind === 'Number' && hasInternalSlot(thisNumberValue, it))
    || (kind === 'String' && hasInternalSlot(stringValueOf, it))
    || (kind === 'Boolean' && hasInternalSlot(booleanValueOf, it))
    || (!!bigIntValueOf && kind === 'BigInt' && hasInternalSlot(bigIntValueOf, it));
};

// only objects serialized by `SerializeJSONObject` are affected by the property list
var isSerializedAsObject = function (it) {
  if (!isObject(it) || isCallable(it) || isArray(it)) return false;
  try {
    // polyfilled symbols are objects, but they should be serialized as symbols
    return !isBoxedPrimitive(it) && !isSymbol(it);
  // `classof` reads `Symbol.toStringTag` and `isSymbol` could read the prototype, so a proxy could throw -
  // it has no internal slots and it's not a symbol anyway
  } catch (error) {
    return true;
  }
};

// the engine unwraps it in the same order as it would read the original property,
// so the property is read lazily and `toJSON` is called once and with the original key
var createElementHolder = function (holder, key) {
  return {
    toJSON: function () {
      var element = holder[key];
      if (isObject(element) || typeof element == 'bigint') {
        var elementToJSON = element.toJSON;
        if (isCallable(elementToJSON)) element = call(elementToJSON, element, key);
      } return element;
    }
  };
};

// own keys of objects are sorted - integer-like keys are moved to the beginning, and some old engines
// skip the own `__proto__` key of a null prototype object in the enumeration (like Firefox < 39)
// or treat it as the prototype setter, so such keys should be marked and restored in the serialized string
var getKeyPrefix = function (propertyList) {
  for (var i = 0, length = propertyList.length; i < length; i++) {
    var key = propertyList[i];
    if (key === '__proto__' || exec(digits, key)) return KEY_MARK;
  } return '';
};

// `SerializeJSONObject` iterates the property list, so the value is replaced with an object with keys in this order
var createOrderedObject = function (value, propertyList, keyPrefix) {
  // keys are not marked if the property list has neither integer-like keys nor `__proto__`,
  // so `Object.prototype` with a setter or a non-writable property should not intercept the assignment
  var ordered = create(null);
  for (var i = 0, length = propertyList.length; i < length; i++) {
    var key = propertyList[i];
    ordered[keyPrefix + key] = createElementHolder(value, key);
  }
  ordered[END_MARK] = null;
  return ordered;
};

// `JSON.stringify` method
// https://tc39.es/ecma262/#sec-json.stringify
// https://github.com/tc39/proposal-json-parse-with-source
if ($stringify) $({ target: 'JSON', stat: true, arity: 3, forced: WRONG_SYMBOLS_CONVERSION || ILL_FORMED_UNICODE || !NATIVE_RAW_JSON }, {
  stringify: function stringify(text, replacer, space) {
    var replacerFunction = isCallable(replacer) ? replacer : undefined;
    var propertyList = replacerFunction ? undefined : getPropertyList(replacer);
    var keyPrefix = propertyList && getKeyPrefix(propertyList);
    var rawStrings = [];
    var openObjects = [];
    var marked = false;
    var root = true;
    var rootValue;
    var gap;

    // lone surrogates are fixed below in the whole result, so a gap with them is replaced by a control char,
    // which is escaped everywhere else, and put back after the fix; a boxed string is converted only here
    if (ILL_FORMED_UNICODE) {
      if (isObject(space) && hasInternalSlot(stringValueOf, space)) space = $String(space);
      if (typeof space == 'string' && exec(surrogate, space)) {
        gap = slice(space, 0, 10);
        space = '\u0001';
      }
    }

    var json = stringifyWithProperSymbolsConversion(text, function (key, value) {
      // some old implementations (like WebKit) could pass numbers as keys
      key = $String(key);

      if (propertyList) {
        if (key === END_MARK) {
          pop(openObjects);
          return;
        }
        // only host objects with an unusual `typeof` could be serialized as objects without reordering,
        // like `document.all` in IE11
        if (typeof this != 'object' && !includes(propertyList, key)) return;
      } else if (replacerFunction) value = call(replacerFunction, this, key, value);

      if (root) {
        root = false;
        rootValue = value;
      }

      if (isRawJSON(value)) {
        if (NATIVE_RAW_JSON) return value;
        marked = true;
        return RAW_MARK + (push(rawStrings, value.rawJSON) - 1);
      }

      if (propertyList && isSerializedAsObject(value)) {
        // reordered objects are new each time, so cycles should be detected before the engine does it
        if (includes(openObjects, value)) throw new $TypeError('Converting circular structure to JSON');
        var ordered = createOrderedObject(value, propertyList, keyPrefix);
        push(openObjects, value);
        if (keyPrefix) marked = true;
        return ordered;
      }

      return value;
    }, space);

    // IE8 returns a string instead of `undefined` when the root, after `toJSON` and the replacer, is not serializable
    if (rootValue === undefined || isSymbol(rootValue) || isCallable(rootValue)) return;

    if (typeof json != 'string') return json;

    if (ILL_FORMED_UNICODE) {
      json = replace(json, surrogates, fixIllFormedJSON);
      if (gap) json = join(split(json, '\u0001'), gap);
    }

    if (!marked) return json;

    // marks are unique and the serialization doesn't escape them, so they are found as substrings -
    // the result is not parsed since the gap could contain anything, quotes included
    var parts = split(join(split(json, KEY_MARK), ''), '"' + RAW_MARK);
    var result = parts[0];

    for (var i = 1, length = parts.length; i < length; i++) {
      var end = stringIndexOf(parts[i], '"');
      result += rawStrings[slice(parts[i], 0, end)] + slice(parts[i], end + 1);
    }

    return result;
  }
});


/***/ }),
/* 214 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

// `thisNumberValue` abstract operation
// https://tc39.es/ecma262/#sec-thisnumbervalue
module.exports = uncurryThis(1.1.valueOf);


/***/ }),
/* 215 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var aCallable = __webpack_require__(39);
var requireObjectCoercible = __webpack_require__(9);
var iterate = __webpack_require__(100);
var doesNotExceedSafeInteger = __webpack_require__(118);
var MapHelpers = __webpack_require__(216);
var IS_PURE = __webpack_require__(15);
var fails = __webpack_require__(8);

var Map = MapHelpers.Map;
var has = MapHelpers.has;
var get = MapHelpers.get;
var set = MapHelpers.set;
var push = uncurryThis([].push);

// https://bugs.webkit.org/show_bug.cgi?id=271524
var DOES_NOT_WORK_WITH_PRIMITIVES = IS_PURE || fails(function () {
  return Map.groupBy('ab', function (it) {
    return it;
  }).get('a').length !== 1;
});

// `Map.groupBy` method
// https://tc39.es/ecma262/#sec-map.groupby
$({ target: 'Map', stat: true, forced: DOES_NOT_WORK_WITH_PRIMITIVES }, {
  groupBy: function groupBy(items, callbackfn) {
    requireObjectCoercible(items);
    aCallable(callbackfn);
    var map = new Map();
    var k = 0;
    iterate(items, function (value) {
      var key = callbackfn(value, k++);
      if (!has(map, key)) set(map, key, [value]);
      else push(get(map, key), value);
      // the index of the next value should be checked before requesting it
      doesNotExceedSafeInteger(k + 1);
    });
    return map;
  }
});


/***/ }),
/* 216 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

// eslint-disable-next-line es/no-map -- safe
var MapPrototype = Map.prototype;

module.exports = {
  // eslint-disable-next-line es/no-map -- safe
  Map: Map,
  set: uncurryThis(MapPrototype.set),
  get: uncurryThis(MapPrototype.get),
  has: uncurryThis(MapPrototype.has),
  remove: uncurryThis(MapPrototype['delete']),
  proto: MapPrototype
};


/***/ }),
/* 217 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var MapHelpers = __webpack_require__(216);
var IS_PURE = __webpack_require__(15);

var get = MapHelpers.get;
var has = MapHelpers.has;
var set = MapHelpers.set;

// `Map.prototype.getOrInsert` method
// https://tc39.es/ecma262/#sec-map.prototype.getorinsert
$({ target: 'Map', proto: true, real: true, forced: IS_PURE }, {
  getOrInsert: function getOrInsert(key, value) {
    if (has(this, key)) return get(this, key);
    set(this, key, value);
    return value;
  }
});


/***/ }),
/* 218 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var MapHelpers = __webpack_require__(216);
var IS_PURE = __webpack_require__(15);

var get = MapHelpers.get;
var has = MapHelpers.has;
var set = MapHelpers.set;

// `Map.prototype.getOrInsertComputed` method
// https://tc39.es/ecma262/#sec-map.prototype.getorinsertcomputed
$({ target: 'Map', proto: true, real: true, forced: IS_PURE }, {
  getOrInsertComputed: function getOrInsertComputed(key, callbackfn) {
    var hasKey = has(this, key);
    aCallable(callbackfn);
    if (hasKey) return get(this, key);
    // CanonicalizeKeyedCollectionKey
    if (key === 0 && 1 / key === -Infinity) key = 0;
    var value = callbackfn(key);
    set(this, key, value);
    return value;
  }
});


/***/ }),
/* 219 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var floatRound = __webpack_require__(220);

// eslint-disable-next-line es/no-math-f16round -- required for testing
var $f16round = Math.f16round;

var FLOAT16_EPSILON = 0.0009765625;
var FLOAT16_MAX_VALUE = 65504;
var FLOAT16_MIN_VALUE = 6.103515625e-05;

// Rhino < 1.9.2 bug, wrong results on some subnormal numbers: https://github.com/mozilla/rhino/pull/2522
var FORCED = !!$f16round && $f16round(3.0517578125e-5) !== 3.0517578125e-5;

// `Math.f16round` method
// https://tc39.es/ecma262/#sec-math.f16round
$({ target: 'Math', stat: true, forced: FORCED }, {
  f16round: function f16round(x) {
    return floatRound(x, FLOAT16_EPSILON, FLOAT16_MAX_VALUE, FLOAT16_MIN_VALUE);
  }
});


/***/ }),
/* 220 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var sign = __webpack_require__(221);
var roundTiesToEven = __webpack_require__(140);

var abs = Math.abs;

var EPSILON = 2.220446049250313e-16; // Number.EPSILON

module.exports = function (x, FLOAT_EPSILON, FLOAT_MAX_VALUE, FLOAT_MIN_VALUE) {
  var n = +x;
  var absolute = abs(n);
  var s = sign(n);
  if (absolute < FLOAT_MIN_VALUE) return s * roundTiesToEven(absolute / FLOAT_MIN_VALUE / FLOAT_EPSILON) * FLOAT_MIN_VALUE * FLOAT_EPSILON;
  var a = (1 + FLOAT_EPSILON / EPSILON) * absolute;
  var result = a - (a - absolute);
  // eslint-disable-next-line no-self-compare -- NaN check
  if (result > FLOAT_MAX_VALUE || result !== result) return s * Infinity;
  return s * result;
};


/***/ }),
/* 221 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// `Math.sign` method implementation
// https://tc39.es/ecma262/#sec-math.sign
// eslint-disable-next-line es/no-math-sign -- safe
module.exports = Math.sign || function sign(x) {
  var n = +x;
  // eslint-disable-next-line no-self-compare -- NaN check
  return n === 0 || n !== n ? n : n < 0 ? -1 : 1;
};


/***/ }),
/* 222 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// based on Shewchuk's algorithm for exactly floating point addition
// adapted from https://github.com/tc39/proposal-math-sum/blob/3513d58323a1ae25560e8700aa5294500c6c9287/polyfill/polyfill.mjs
var $ = __webpack_require__(50);
var iterate = __webpack_require__(100);
var fails = __webpack_require__(8);
var getIterator = __webpack_require__(105);
var setPrototypeOf = __webpack_require__(77);
var wellKnownSymbol = __webpack_require__(12);

var $RangeError = RangeError;
var $TypeError = TypeError;
var $Infinity = Infinity;
var $NaN = NaN;
// eslint-disable-next-line es/no-math-sumprecise -- required for testing
var $sumPrecise = Math.sumPrecise;
var abs = Math.abs;
var pow = Math.pow;
var ITERATOR = wellKnownSymbol('iterator');

var POW_2_1023 = pow(2, 1023);
var MAX_SAFE_INTEGER = pow(2, 53) - 1; // 2 ** 53 - 1 === 9007199254740991
var MAX_DOUBLE = Number.MAX_VALUE; // 2 ** 1024 - 2 ** (1023 - 52) === 1.79769313486231570815e+308
var MAX_ULP = pow(2, 971); // 2 ** (1023 - 52) === 1.99584030953471981166e+292

var NOT_A_NUMBER = {};
var MINUS_INFINITY = {};
var PLUS_INFINITY = {};
var MINUS_ZERO = {};
var FINITE = {};

// https://bugs.webkit.org/show_bug.cgi?id=315450
var FORCED = fails(function () {
  if ($sumPrecise([-1]) !== -1 || $sumPrecise([-MAX_DOUBLE]) !== -MAX_DOUBLE) return true;
  if (!setPrototypeOf) return false;
  // https://issues.chromium.org/issues/500536164
  try {
    $sumPrecise(setPrototypeOf([1], {}));
    return true;
  } catch (error) { /* empty */ }
  // https://issues.chromium.org/issues/572987948
  try {
    var prototype = {};
    // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3-compatible computed property
    prototype[ITERATOR] = function () { return this; };
    $sumPrecise(setPrototypeOf(getIterator([1]), prototype));
    return true;
  } catch (error) { /* empty */ }
});

// prerequisite: abs(x) >= abs(y)
var twosum = function (x, y) {
  var hi = x + y;
  var lo = y - (hi - x);
  return { hi: hi, lo: lo };
};

// adds `x` to the non-overlapping partials of a sum in place, returns the change of the overflow count
var addToPartials = function (partials, x) {
  // the value may arrive boxed: converting it once lets engines keep the loop's `x` an unboxed double
  x = +x;
  var overflow = 0;
  var y, sum, hi, lo, tmp;
  var actuallyUsedPartials = 0;
  for (var j = 0; j < partials.length; j++) {
    y = partials[j];
    if (abs(x) < abs(y)) {
      tmp = x;
      x = y;
      y = tmp;
    }
    sum = twosum(x, y);
    hi = sum.hi;
    lo = sum.lo;
    if (abs(hi) === $Infinity) {
      var sign = hi === $Infinity ? 1 : -1;
      overflow += sign;

      x = (x - (sign * POW_2_1023)) - (sign * POW_2_1023);
      if (abs(x) < abs(y)) {
        tmp = x;
        x = y;
        y = tmp;
      }
      sum = twosum(x, y);
      hi = sum.hi;
      lo = sum.lo;
    }
    if (lo !== 0) partials[actuallyUsedPartials++] = lo;
    x = hi;
  }
  if (x !== 0) partials[actuallyUsedPartials++] = x;
  partials.length = actuallyUsedPartials;
  return overflow;
};

// `Math.sumPrecise` method
// https://tc39.es/ecma262/#sec-math.sumprecise
$({ target: 'Math', stat: true, forced: FORCED }, {
  sumPrecise: function sumPrecise(items) {
    var partials = [];
    var overflow = 0; // conceptually 2 ** 1024 times this value; the final partial is biased by this amount
    var count = 0;
    var state = MINUS_ZERO;

    iterate(items, function (n) {
      if (++count > MAX_SAFE_INTEGER) throw new $RangeError('Maximum allowed index exceeded');
      if (typeof n != 'number') throw new $TypeError('Value is not a number');
      if (state !== NOT_A_NUMBER) {
        // eslint-disable-next-line no-self-compare -- NaN check
        if (n !== n) state = NOT_A_NUMBER;
        else if (n === $Infinity) state = state === MINUS_INFINITY ? NOT_A_NUMBER : PLUS_INFINITY;
        else if (n === -$Infinity) state = state === PLUS_INFINITY ? NOT_A_NUMBER : MINUS_INFINITY;
        else if ((n !== 0 || (1 / n) === $Infinity) && (state === MINUS_ZERO || state === FINITE)) {
          state = FINITE;
          // added on the fly: buffering the values would take memory linear in their count
          overflow += addToPartials(partials, n);
        }
      }
    });

    switch (state) {
      case NOT_A_NUMBER: return $NaN;
      case MINUS_INFINITY: return -$Infinity;
      case PLUS_INFINITY: return $Infinity;
      case MINUS_ZERO: return -0;
    }

    var x, y, sum, hi, lo;

    // compute the exact sum of partials, stopping once we lose precision
    var n = partials.length - 1;
    hi = 0;
    lo = 0;

    if (overflow !== 0) {
      var next = n >= 0 ? partials[n] : 0;
      n--;
      if (abs(overflow) > 1 || (overflow > 0 && next > 0) || (overflow < 0 && next < 0)) {
        return overflow > 0 ? $Infinity : -$Infinity;
      }
      // here we actually have to do the arithmetic
      // drop a factor of 2 so we can do it without overflow
      // assert(abs(overflow) === 1)
      sum = twosum(overflow * POW_2_1023, next / 2);
      hi = sum.hi;
      lo = sum.lo;
      lo *= 2;
      if (abs(2 * hi) === $Infinity) {
        // rounding to the maximum value
        if (hi > 0) {
          return (hi === POW_2_1023 && lo === -(MAX_ULP / 2) && n >= 0 && partials[n] < 0) ? MAX_DOUBLE : $Infinity;
        } return (hi === -POW_2_1023 && lo === (MAX_ULP / 2) && n >= 0 && partials[n] > 0) ? -MAX_DOUBLE : -$Infinity;
      }

      if (lo !== 0) {
        partials[++n] = lo;
        lo = 0;
      }

      hi *= 2;
    }

    while (n >= 0) {
      sum = twosum(hi, partials[n--]);
      hi = sum.hi;
      lo = sum.lo;
      if (lo !== 0) break;
    }

    if (n >= 0 && ((lo < 0 && partials[n] < 0) || (lo > 0 && partials[n] > 0))) {
      y = lo * 2;
      x = hi + y;
      if (y === x - hi) hi = x;
    }

    return hi;
  }
});


/***/ }),
/* 223 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var FREEZING = __webpack_require__(212);
var fails = __webpack_require__(8);
var isObject = __webpack_require__(28);
var isExtensible = __webpack_require__(224);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var defineProperty = __webpack_require__(24).f;
var writableInternalKeys = __webpack_require__(226);
var onFreeze = __webpack_require__(227).onFreeze;

// eslint-disable-next-line es/no-object-freeze -- safe
var $freeze = Object.freeze;
// eslint-disable-next-line es/no-object-seal -- safe
var $seal = Object.seal;
var FAILS_ON_PRIMITIVES = fails(function () { $freeze(1); });
// V8 6.1 - 15.3 freezes nothing in a sealed object whose only writable properties are internal;
// skip engines like Safari 5.1 where `freeze([])` leaves `length` writable
var INTERNAL_PROPERTIES_BUG = !fails(function () {
  return getOwnPropertyDescriptor($freeze([]), 'length').writable
    || !getOwnPropertyDescriptor($freeze($seal([])), 'length').writable;
});

// `Object.freeze` method
// https://tc39.es/ecma262/#sec-object.freeze
$({ target: 'Object', stat: true, forced: FAILS_ON_PRIMITIVES || INTERNAL_PROPERTIES_BUG, sham: !FREEZING }, {
  freeze: function freeze(it) {
    if (!$freeze || !isObject(it)) return it;
    var nonExtensible = INTERNAL_PROPERTIES_BUG && !isExtensible(it);
    $freeze(onFreeze(it));
    if (nonExtensible) {
      var keys = writableInternalKeys(it);
      for (var i = 0; i < keys.length; i++) defineProperty(it, keys[i], { writable: false });
    }
    return it;
  }
});


/***/ }),
/* 224 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);
var isObject = __webpack_require__(28);
var classof = __webpack_require__(22);
var ARRAY_BUFFER_NON_EXTENSIBLE = __webpack_require__(225);

// eslint-disable-next-line es/no-object-isextensible -- safe
var $isExtensible = Object.isExtensible;
var FAILS_ON_PRIMITIVES = fails(function () { $isExtensible(1); });

// `Object.isExtensible` method
// https://tc39.es/ecma262/#sec-object.isextensible
module.exports = (FAILS_ON_PRIMITIVES || ARRAY_BUFFER_NON_EXTENSIBLE) ? function isExtensible(it) {
  if (!isObject(it)) return false;
  if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return false;
  return $isExtensible ? $isExtensible(it) : true;
} : $isExtensible;


/***/ }),
/* 225 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// FF26- bug: ArrayBuffers are non-extensible, but Object.isExtensible does not report it
var fails = __webpack_require__(8);

module.exports = fails(function () {
  if (typeof ArrayBuffer == 'function') {
    var buffer = new ArrayBuffer(8);
    // eslint-disable-next-line es/no-object-isextensible, es/no-object-defineproperty -- safe
    if (Object.isExtensible(buffer)) Object.defineProperty(buffer, 'a', { value: 8 });
  }
});


/***/ }),
/* 226 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getOwnPropertyDescriptor = __webpack_require__(42).f;
var wellKnownSymbol = __webpack_require__(12);

// V8 6.1 - 15.3 tests integrity levels without `writable` of its internal properties: `length` of arrays,
// `prototype` of functions, `stack` of errors and `@@iterator` of `arguments`, https://issues.chromium.org/issues/541491578
var KEYS = ['length', 'prototype', 'stack', wellKnownSymbol('iterator')];

// such keys of `it` that are writable own data properties
module.exports = function (it) {
  var result = [];
  for (var i = 0; i < KEYS.length; i++) {
    var descriptor = null;
    // a failed read, like formatting of a broken `stack`, keeps the native answer
    try {
      descriptor = getOwnPropertyDescriptor(it, KEYS[i]);
    } catch (error) { /* empty */ }
    if (descriptor && descriptor.writable) result[result.length] = KEYS[i];
  }
  return result;
};


/***/ }),
/* 227 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var hiddenKeys = __webpack_require__(59);
var isObject = __webpack_require__(28);
var hasOwn = __webpack_require__(5);
var defineProperty = __webpack_require__(24).f;
var getOwnPropertyNamesModule = __webpack_require__(63);
var getOwnPropertyNamesExternalModule = __webpack_require__(228);
var isExtensible = __webpack_require__(224);
var uid = __webpack_require__(17);
var FREEZING = __webpack_require__(212);

var REQUIRED = false;
var METADATA = uid('meta');
var id = 0;

var setMetadata = function (it) {
  defineProperty(it, METADATA, { value: {
    objectID: 'O' + id++, // object ID
    weakData: {}          // weak collections IDs
  } });
};

var fastKey = function (it, create) {
  // return a primitive with prefix
  if (!isObject(it)) return typeof it == 'symbol' ? it : (typeof it == 'string' ? 'S' : 'P') + it;
  if (!hasOwn(it, METADATA)) {
    // can't set metadata to uncaught frozen object
    if (!isExtensible(it)) return 'F';
    // not necessary to add metadata
    if (!create) return 'E';
    // add missing metadata
    setMetadata(it);
  // return object ID
  } return it[METADATA].objectID;
};

var getWeakData = function (it, create) {
  if (!hasOwn(it, METADATA)) {
    // can't set metadata to uncaught frozen object
    if (!isExtensible(it)) return true;
    // not necessary to add metadata
    if (!create) return false;
    // add missing metadata
    setMetadata(it);
  // return the store of weak collections IDs
  } return it[METADATA].weakData;
};

// add metadata on freeze-family methods calling
var onFreeze = function (it) {
  if (FREEZING && REQUIRED && isExtensible(it) && !hasOwn(it, METADATA)) setMetadata(it);
  return it;
};

var enable = function () {
  meta.enable = function () { /* empty */ };
  REQUIRED = true;
  var getOwnPropertyNames = getOwnPropertyNamesModule.f;
  var splice = uncurryThis([].splice);
  var test = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  test[METADATA] = 1;

  // prevent exposing of metadata key
  if (getOwnPropertyNames(test).length) {
    getOwnPropertyNamesModule.f = function (it) {
      var result = getOwnPropertyNames(it);
      for (var i = 0, length = result.length; i < length; i++) {
        if (result[i] === METADATA) {
          splice(result, i, 1);
          break;
        }
      } return result;
    };

    $({ target: 'Object', stat: true, forced: true }, {
      getOwnPropertyNames: getOwnPropertyNamesExternalModule.f
    });
  }
};

var meta = module.exports = {
  enable: enable,
  fastKey: fastKey,
  getWeakData: getWeakData,
  onFreeze: onFreeze
};

hiddenKeys[METADATA] = true;


/***/ }),
/* 228 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-object-getownpropertynames -- safe */
var classof = __webpack_require__(22);
var toIndexedObject = __webpack_require__(45);
var $getOwnPropertyNames = __webpack_require__(63).f;
var arraySlice = __webpack_require__(229);

var windowNames = typeof window == 'object' && window && Object.getOwnPropertyNames
  ? Object.getOwnPropertyNames(window) : [];

var getWindowNames = function (it) {
  try {
    return $getOwnPropertyNames(it);
  } catch (error) {
    return arraySlice(windowNames);
  }
};

// fallback for IE11 buggy Object.getOwnPropertyNames with iframe and window
module.exports.f = function getOwnPropertyNames(it) {
  return classof(it) === 'Window'
    ? getWindowNames(it)
    : $getOwnPropertyNames(toIndexedObject(it));
};


/***/ }),
/* 229 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

module.exports = uncurryThis([].slice);


/***/ }),
/* 230 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var iterate = __webpack_require__(100);
var createProperty = __webpack_require__(123);
var checkCorrectnessOfIteration = __webpack_require__(173);

// V8 and Rhino incorrectly close the iterator on errors from IteratorStepValue.
// https://issues.chromium.org/issues/585348296
// https://github.com/mozilla/rhino/issues/2627
var INCORRECT_ITERATION = !checkCorrectnessOfIteration(function (iterable) {
  // eslint-disable-next-line es/no-object-fromentries -- required for testing
  Object.fromEntries(iterable);
}, true);

// `Object.fromEntries` method
// https://tc39.es/ecma262/#sec-object.fromentries
$({ target: 'Object', stat: true, forced: INCORRECT_ITERATION }, {
  fromEntries: function fromEntries(iterable) {
    var obj = {};
    iterate(iterable, function (k, v) {
      createProperty(obj, k, v);
    }, { AS_ENTRIES: true });
    return obj;
  }
});


/***/ }),
/* 231 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var createProperty = __webpack_require__(123);
var DESCRIPTORS = __webpack_require__(25);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var aCallable = __webpack_require__(39);
var requireObjectCoercible = __webpack_require__(9);
var toPropertyKey = __webpack_require__(32);
var iterate = __webpack_require__(100);
var doesNotExceedSafeInteger = __webpack_require__(118);
var fails = __webpack_require__(8);

// eslint-disable-next-line es/no-object-groupby -- testing
var nativeGroupBy = Object.groupBy;
var create = getBuiltIn('Object', 'create');
var push = uncurryThis([].push);
// Without descriptors, assigning `__proto__` sets the prototype in Safari 3.2.3. IE8 treats it as an ordinary key.
var DEFER_PROTO = !DESCRIPTORS && '__proto__' in {};

// https://bugs.webkit.org/show_bug.cgi?id=271524
var DOES_NOT_WORK_WITH_PRIMITIVES = !nativeGroupBy || fails(function () {
  return nativeGroupBy('ab', function (it) {
    return it;
  }).a.length !== 1;
});

// `Object.groupBy` method
// https://tc39.es/ecma262/#sec-object.groupby
$({ target: 'Object', stat: true, forced: DOES_NOT_WORK_WITH_PRIMITIVES }, {
  groupBy: function groupBy(items, callbackfn) {
    requireObjectCoercible(items);
    aCallable(callbackfn);
    var obj = create(null);
    var protoGroup;
    var k = 0;
    iterate(items, function (value) {
      var key = toPropertyKey(callbackfn(value, k++));
      // Safari <= 5.1 has an own `__proto__` even on `create(null)`.
      // Chrome < 25 and NodeJS 0.10 read the prototype instead of the stored group.
      // Chrome 25-27 still throws when defining `__proto__`.
      if (key === '__proto__') {
        if (!protoGroup) {
          protoGroup = [];
          if (!DEFER_PROTO) createProperty(obj, key, protoGroup);
        }
        push(protoGroup, value);
      } else if (key in obj) push(obj[key], value); // `hasOwnProperty` misses integer keys in some IE versions (e.g. IE10).
      else createProperty(obj, key, [value]);
      // the index of the next value should be checked before requesting it
      doesNotExceedSafeInteger(k + 1);
    });
    // In Safari 3.2.3 an earlier assignment would make `in` find the group's indices, `length` and array methods.
    if (DEFER_PROTO && protoGroup) createProperty(obj, '__proto__', protoGroup);
    return obj;
  }
});


/***/ }),
/* 232 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var hasOwn = __webpack_require__(5);
var fails = __webpack_require__(8);

// Rhino 1.7.15-1.9.3 rejects primitive receivers
var FORCED = fails(function () {
  // eslint-disable-next-line es/no-object-hasown -- required for testing
  return !Object.hasOwn('a', 0);
});

// `Object.hasOwn` method
// https://tc39.es/ecma262/#sec-object.hasown
$({ target: 'Object', stat: true, forced: FORCED }, {
  hasOwn: hasOwn
});


/***/ }),
/* 233 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var fails = __webpack_require__(8);
var isObject = __webpack_require__(28);
var classof = __webpack_require__(22);
var writableInternalKeys = __webpack_require__(226);
var ARRAY_BUFFER_NON_EXTENSIBLE = __webpack_require__(225);

// eslint-disable-next-line es/no-object-isfrozen -- safe
var $isFrozen = Object.isFrozen;
// eslint-disable-next-line es/no-object-freeze -- safe
var $freeze = Object.freeze;
// eslint-disable-next-line es/no-object-seal -- safe
var $seal = Object.seal;
// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var $getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
// eslint-disable-next-line es/no-object-getownpropertysymbols -- safe
var $getOwnPropertySymbols = Object.getOwnPropertySymbols;
var $Symbol = globalThis.Symbol;

// V8 6.1 - 15.3 reports a sealed array or function as frozen;
// skip engines like Safari 5.1 where `freeze([])` leaves `length` writable
var INTERNAL_PROPERTIES_BUG = !fails(function () {
  return $getOwnPropertyDescriptor($freeze([]), 'length').writable || !$isFrozen($seal([]));
});
// V8 < 4.7 and Rhino < 1.7.14 ignore own symbol properties
var SYMBOL_KEYS_BUG = !!$getOwnPropertySymbols && !!$getOwnPropertyDescriptor && !fails(function () {
  var object = {};
  // eslint-disable-next-line unicorn/no-immediate-mutation -- ES3 syntax limitation
  object[$Symbol()] = 1;
  return !$isFrozen($seal(object));
});
var FORCED = ARRAY_BUFFER_NON_EXTENSIBLE || INTERNAL_PROPERTIES_BUG || SYMBOL_KEYS_BUG || fails(function () { $isFrozen(1); });

// `Object.isFrozen` method
// https://tc39.es/ecma262/#sec-object.isfrozen
$({ target: 'Object', stat: true, forced: FORCED }, {
  isFrozen: function isFrozen(it) {
    if (!isObject(it)) return true;
    if (ARRAY_BUFFER_NON_EXTENSIBLE && classof(it) === 'ArrayBuffer') return true;
    if (!$isFrozen || !$isFrozen(it)) return false;
    if (INTERNAL_PROPERTIES_BUG && writableInternalKeys(it).length) return false;
    if (SYMBOL_KEYS_BUG) {
      var symbols = $getOwnPropertySymbols(it);
      for (var i = 0; i < symbols.length; i++) {
        var descriptor = $getOwnPropertyDescriptor(it, symbols[i]);
        if (descriptor && (descriptor.configurable || descriptor.writable)) return false;
      }
    }
    return true;
  }
});


/***/ }),
/* 234 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var defineBuiltInAccessor = __webpack_require__(142);
var isObject = __webpack_require__(28);
var isPossiblePrototype = __webpack_require__(80);
var toObject = __webpack_require__(46);
var requireObjectCoercible = __webpack_require__(9);

// eslint-disable-next-line es/no-object-getprototypeof -- safe
var getPrototypeOf = Object.getPrototypeOf;
// eslint-disable-next-line es/no-object-setprototypeof -- safe
var setPrototypeOf = Object.setPrototypeOf;
var ObjectPrototype = Object.prototype;
var PROTO = '__proto__';

// `Object.prototype.__proto__` accessor
// https://tc39.es/ecma262/#sec-object.prototype.__proto__
// Deno 2.9+ patch this accessor, so we can't use `in` for feature detection,
// and its getter throws under `node --disable-proto=throw`, so it's read inside `try`
if (DESCRIPTORS && getPrototypeOf && setPrototypeOf) try {
  if ({}[PROTO] !== ObjectPrototype) defineBuiltInAccessor(ObjectPrototype, PROTO, {
    configurable: true,
    get: function __proto__() {
      return getPrototypeOf(toObject(this));
    },
    set: function __proto__(proto) {
      var O = requireObjectCoercible(this);
      if (isPossiblePrototype(proto) && isObject(O)) {
        setPrototypeOf(O, proto);
      }
    }
  });
} catch (error) { /* empty */ }


/***/ }),
/* 235 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var getBuiltIn = __webpack_require__(36);
var newPromiseCapabilityModule = __webpack_require__(236);
var perform = __webpack_require__(237);
var iterate = __webpack_require__(100);
var PROMISE_STATICS_INCORRECT_ITERATION = __webpack_require__(238);

var PROMISE_ANY_ERROR = 'No one promise resolved';

// `Promise.any` method
// https://tc39.es/ecma262/#sec-promise.any
$({ target: 'Promise', stat: true, forced: PROMISE_STATICS_INCORRECT_ITERATION }, {
  any: function any(iterable) {
    var C = this;
    var AggregateError = getBuiltIn('AggregateError');
    var capability = newPromiseCapabilityModule.f(C);
    var resolve = capability.resolve;
    var reject = capability.reject;
    var result = perform(function () {
      var promiseResolve = aCallable(C.resolve);
      var errors = [];
      var counter = 0;
      var remaining = 1;
      var alreadyResolved = false;
      iterate(iterable, function (promise) {
        var index = counter++;
        var alreadyRejected = false;
        remaining++;
        call(promiseResolve, C, promise).then(function (value) {
          if (alreadyRejected || alreadyResolved) return;
          alreadyResolved = true;
          resolve(value);
        }, function (error) {
          if (alreadyRejected || alreadyResolved) return;
          alreadyRejected = true;
          errors[index] = error;
          --remaining || reject(new AggregateError(errors, PROMISE_ANY_ERROR));
        });
      });
      --remaining || reject(new AggregateError(errors, PROMISE_ANY_ERROR));
    });
    if (result.error) reject(result.value);
    return capability.promise;
  }
});


/***/ }),
/* 236 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aCallable = __webpack_require__(39);

var $TypeError = TypeError;

var PromiseCapability = function (C) {
  var resolve, reject;
  this.promise = new C(function ($$resolve, $$reject) {
    if (resolve !== undefined || reject !== undefined) throw new $TypeError('Bad Promise constructor');
    resolve = $$resolve;
    reject = $$reject;
  });
  this.resolve = aCallable(resolve);
  this.reject = aCallable(reject);
};

// `NewPromiseCapability` abstract operation
// https://tc39.es/ecma262/#sec-newpromisecapability
module.exports.f = function (C) {
  return new PromiseCapability(C);
};


/***/ }),
/* 237 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = function (exec) {
  try {
    return { error: false, value: exec() };
  } catch (error) {
    return { error: true, value: error };
  }
};


/***/ }),
/* 238 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var NativePromiseConstructor = __webpack_require__(239);
var checkCorrectnessOfIteration = __webpack_require__(173);
var FORCED_PROMISE_CONSTRUCTOR = __webpack_require__(240).CONSTRUCTOR;

module.exports = FORCED_PROMISE_CONSTRUCTOR || !checkCorrectnessOfIteration(function (iterable) {
  NativePromiseConstructor.all(iterable).then(undefined, function () { /* empty */ });
});


/***/ }),
/* 239 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);

module.exports = globalThis.Promise;


/***/ }),
/* 240 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var NativePromiseConstructor = __webpack_require__(239);
var isCallable = __webpack_require__(29);
var isForced = __webpack_require__(74);
var inspectSource = __webpack_require__(55);
var wellKnownSymbol = __webpack_require__(12);
var ENVIRONMENT = __webpack_require__(21);
var IS_PURE = __webpack_require__(15);
var IS_CLOUDFLARE_OR_GAS = __webpack_require__(126);
var V8_VERSION = __webpack_require__(19);

var NativePromisePrototype = NativePromiseConstructor && NativePromiseConstructor.prototype;
var SPECIES = wellKnownSymbol('species');
var SUBCLASSING = false;
var NATIVE_PROMISE_REJECTION_EVENT = isCallable(globalThis.PromiseRejectionEvent);

var FORCED_PROMISE_CONSTRUCTOR = !isCallable(NativePromiseConstructor) || isForced('Promise', function () {
  var PROMISE_CONSTRUCTOR_SOURCE = inspectSource(NativePromiseConstructor);
  var GLOBAL_CORE_JS_PROMISE = PROMISE_CONSTRUCTOR_SOURCE !== String(NativePromiseConstructor);
  // V8 6.6 (Node 10 and Chrome 66) have a bug with resolving custom thenables
  // https://issues.chromium.org/issues/41381789
  // We can't detect it synchronously, so just check versions
  if (!GLOBAL_CORE_JS_PROMISE && V8_VERSION === 66) return true;
  // We need Promise#{ catch, finally } in the pure version for preventing prototype pollution
  if (IS_PURE && !(NativePromisePrototype['catch'] && NativePromisePrototype['finally'])) return true;
  // We can't use @@species feature detection in V8 since it causes
  // deoptimization and performance degradation
  // https://github.com/zloirock/core-js/issues/679
  if ((V8_VERSION ? V8_VERSION < 51 : !IS_CLOUDFLARE_OR_GAS) || !/native code/.test(PROMISE_CONSTRUCTOR_SOURCE)) {
    // Detect correctness of subclassing with @@species support
    var promise = new NativePromiseConstructor(function (resolve) { resolve(1); });
    var FakePromise = function (exec) {
      exec(function () { /* empty */ }, function () { /* empty */ });
    };
    var constructor = promise.constructor = {};
    constructor[SPECIES] = FakePromise;
    SUBCLASSING = promise.then(function () { /* empty */ }) instanceof FakePromise;
    if (!SUBCLASSING) return true;
  }
  // Unhandled rejections tracking support, NodeJS Promise without it fails @@species test.
  // Old Deno host APIs mix the global Promise with captured native methods.
  // Replacing the constructor breaks Web Streams; only the pure version is safe.
  return !GLOBAL_CORE_JS_PROMISE && (ENVIRONMENT === 'BROWSER' || IS_PURE && ENVIRONMENT === 'DENO') && !NATIVE_PROMISE_REJECTION_EVENT;
});

module.exports = {
  CONSTRUCTOR: FORCED_PROMISE_CONSTRUCTOR,
  REJECTION_EVENT: NATIVE_PROMISE_REJECTION_EVENT,
  SUBCLASSING: SUBCLASSING
};


/***/ }),
/* 241 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var apply = __webpack_require__(75);
var slice = __webpack_require__(198);
var promiseResolve = __webpack_require__(242);
var newPromiseCapabilityModule = __webpack_require__(236);
var aCallable = __webpack_require__(39);
var perform = __webpack_require__(237);
var fails = __webpack_require__(8);

var Promise = globalThis.Promise;

var ACCEPT_ARGUMENTS = false;
var FORCED = !Promise || !Promise['try'] || fails(function () {
  var p = Promise.resolve();
  return Promise['try'](function (argument) {
    // avoiding the use of polyfills of the previous iteration of this proposal
    // that does not accept arguments of the callback
    ACCEPT_ARGUMENTS = argument === 8;
    return p;
  // it should use `PromiseResolve`
  // https://github.com/tc39/ecma262/pull/3883
  }, 8) !== p;
}) || !ACCEPT_ARGUMENTS;

// `Promise.try` method
// https://tc39.es/ecma262/#sec-promise.try
$({ target: 'Promise', stat: true, forced: FORCED }, {
  'try': function (callbackfn /* , ...args */) {
    var args = arguments.length > 1 ? slice(arguments, 1) : [];
    var result = perform(function () {
      return apply(aCallable(callbackfn), undefined, args);
    });
    if (!result.error) return promiseResolve(this, result.value);
    var promiseCapability = newPromiseCapabilityModule.f(this);
    var reject = promiseCapability.reject;
    reject(result.value);
    return promiseCapability.promise;
  }
});


/***/ }),
/* 242 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var newPromiseCapability = __webpack_require__(236);

module.exports = function (C, x) {
  anObject(C);
  if (isObject(x) && x.constructor === C) return x;
  var promiseCapability = newPromiseCapability.f(C);
  var resolve = promiseCapability.resolve;
  resolve(x);
  return promiseCapability.promise;
};


/***/ }),
/* 243 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var newPromiseCapabilityModule = __webpack_require__(236);

// `Promise.withResolvers` method
// https://tc39.es/ecma262/#sec-promise.withResolvers
$({ target: 'Promise', stat: true }, {
  withResolvers: function withResolvers() {
    var promiseCapability = newPromiseCapabilityModule.f(this);
    return {
      promise: promiseCapability.promise,
      resolve: promiseCapability.resolve,
      reject: promiseCapability.reject
    };
  }
});


/***/ }),
/* 244 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var fromAsync = __webpack_require__(245);
var fails = __webpack_require__(8);
var IS_CLOUDFLARE_OR_GAS = __webpack_require__(126);
var V8_VERSION = __webpack_require__(19);
var wellKnownSymbol = __webpack_require__(12);

// eslint-disable-next-line es/no-array-fromasync -- safe
var nativeFromAsync = Array.fromAsync;
// V8 incorrectly closes iterators on step errors and retries failed cleanup.
// https://issues.chromium.org/issues/511947515
// This cannot be detected synchronously.
var FORCED = V8_VERSION || IS_CLOUDFLARE_OR_GAS || !nativeFromAsync || fails(function () {
  // https://bugs.webkit.org/show_bug.cgi?id=271703
  var counter = 0;
  nativeFromAsync.call(function () {
    counter++;
    return [];
  }, { length: 0 });
  if (counter !== 1) return true;
  // Firefox and Safari do not capture `next` before calling the constructor.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=2088041
  // https://bugs.webkit.org/show_bug.cgi?id=326074
  // This also avoids Firefox masking the original error when cleanup rejects.
  // https://bugzilla.mozilla.org/show_bug.cgi?id=2078778
  var changedNextCalled = false;
  var iterable = {};
  var iterator = { next: function () { return { done: true }; } };
  iterable[wellKnownSymbol('asyncIterator')] = function () { return iterator; };
  nativeFromAsync.call(function () {
    iterator.next = function () {
      changedNextCalled = true;
      return { done: true };
    };
    return [];
  }, iterable);
  return changedNextCalled;
});

// `Array.fromAsync` method
// https://tc39.es/ecma262/#sec-array.fromasync
$({ target: 'Array', stat: true, forced: FORCED }, {
  fromAsync: fromAsync
});


/***/ }),
/* 245 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var bind = __webpack_require__(101);
var isConstructor = __webpack_require__(122);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var createProperty = __webpack_require__(123);
var setArrayLength = __webpack_require__(116);
var getAsyncIterator = __webpack_require__(246);
var getIterator = __webpack_require__(105);
var getIteratorDirect = __webpack_require__(169);
var getIteratorMethod = __webpack_require__(106);
var getMethod = __webpack_require__(38);
var getBuiltIn = __webpack_require__(36);
var wellKnownSymbol = __webpack_require__(12);
var AsyncFromSyncIterator = __webpack_require__(247);
var toArray = __webpack_require__(249).toArray;

var $Array = Array;
var ASYNC_ITERATOR = wellKnownSymbol('asyncIterator');

// `Array.fromAsync` method implementation
// https://tc39.es/ecma262/#sec-array.fromasync
module.exports = function fromAsync(items /* , mapfn = undefined, thisArg = undefined */) {
  var C = this;
  var argumentsLength = arguments.length;
  var mapfn = argumentsLength > 1 ? arguments[1] : undefined;
  var thisArg = argumentsLength > 2 ? arguments[2] : undefined;
  var Promise = getBuiltIn('Promise');
  return new Promise(function (resolve, reject) {
    if (mapfn !== undefined) mapfn = bind(mapfn, thisArg);
    var usingAsyncIterator = getMethod(items, ASYNC_ITERATOR);
    var usingSyncIterator = usingAsyncIterator === undefined ? getIteratorMethod(items) : undefined;
    if (usingAsyncIterator !== undefined || usingSyncIterator !== undefined) {
      var iterator = usingAsyncIterator !== undefined
        ? getAsyncIterator(items, usingAsyncIterator)
        : new AsyncFromSyncIterator(getIteratorDirect(getIterator(items, usingSyncIterator)));
      var record = getIteratorDirect(iterator);
      return toArray(record, mapfn, isConstructor(C) ? new C() : [], resolve, reject);
    }
    var O = toObject(items);
    var length = lengthOfArrayLike(O);
    var A = isConstructor(C) ? new C(length) : new $Array(length);
    var index = 0;

    var add = function (value) {
      try {
        createProperty(A, index++, value);
        loop();
      } catch (error) { reject(error); }
    };

    var onValue = function (value) {
      try {
        if (mapfn) Promise.resolve(mapfn(value, index)).then(add, reject);
        else add(value);
      } catch (error) { reject(error); }
    };

    var loop = function () {
      try {
        if (index < length) Promise.resolve(O[index]).then(onValue, reject);
        else {
          setArrayLength(A, length);
          resolve(A);
        }
      } catch (error) { reject(error); }
    };

    loop();
  });
};


/***/ }),
/* 246 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var AsyncFromSyncIterator = __webpack_require__(247);
var anObject = __webpack_require__(31);
var getIterator = __webpack_require__(105);
var getIteratorDirect = __webpack_require__(169);
var getMethod = __webpack_require__(38);
var wellKnownSymbol = __webpack_require__(12);

var ASYNC_ITERATOR = wellKnownSymbol('asyncIterator');

module.exports = function (it, usingIterator) {
  var method = arguments.length < 2 ? getMethod(it, ASYNC_ITERATOR) : usingIterator;
  return method !== undefined ? anObject(call(method, it)) : new AsyncFromSyncIterator(getIteratorDirect(getIterator(it)));
};


/***/ }),
/* 247 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var create = __webpack_require__(96);
var getMethod = __webpack_require__(38);
var defineBuiltIns = __webpack_require__(159);
var InternalStateModule = __webpack_require__(56);
var iteratorClose = __webpack_require__(107);
var getBuiltIn = __webpack_require__(36);
var AsyncIteratorPrototype = __webpack_require__(248);
var createIterResultObject = __webpack_require__(166);

var Promise = getBuiltIn('Promise');
var $TypeError = TypeError;

var ASYNC_FROM_SYNC_ITERATOR = 'AsyncFromSyncIterator';
var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(ASYNC_FROM_SYNC_ITERATOR);

var asyncFromSyncIteratorContinuation = function (result, resolve, reject, syncIterator, closeOnRejection) {
  var done = !!result.done;
  Promise.resolve(result.value).then(function (value) {
    resolve(createIterResultObject(value, done));
  }, function (error) {
    if (!done && closeOnRejection) {
      try {
        iteratorClose(syncIterator, 'throw', error);
      } catch (error2) {
        error = error2;
      }
    }

    reject(error);
  });
};

var AsyncFromSyncIterator = function AsyncIterator(iteratorRecord) {
  iteratorRecord.type = ASYNC_FROM_SYNC_ITERATOR;
  setInternalState(this, iteratorRecord);
};

AsyncFromSyncIterator.prototype = defineBuiltIns(create(AsyncIteratorPrototype), {
  next: function next() {
    var state = getInternalState(this);
    var hasValue = arguments.length > 0;
    var value = hasValue ? arguments[0] : undefined;
    return new Promise(function (resolve, reject) {
      var result = anObject(hasValue ? call(state.next, state.iterator, value) : call(state.next, state.iterator));
      asyncFromSyncIteratorContinuation(result, resolve, reject, state.iterator, true);
    });
  },
  'return': function () {
    var state = getInternalState(this);
    var iterator = state.iterator;
    var hasValue = arguments.length > 0;
    var value = hasValue ? arguments[0] : undefined;
    return new Promise(function (resolve, reject) {
      var $return = getMethod(iterator, 'return');
      if ($return === undefined) return resolve(createIterResultObject(value, true));
      var result = anObject(hasValue ? call($return, iterator, value) : call($return, iterator));
      asyncFromSyncIteratorContinuation(result, resolve, reject, iterator);
    });
  },
  'throw': function () {
    var state = getInternalState(this);
    var iterator = state.iterator;
    var hasValue = arguments.length > 0;
    var value = hasValue ? arguments[0] : undefined;
    return new Promise(function (resolve, reject) {
      var $throw = getMethod(iterator, 'throw');
      if ($throw === undefined) {
        try {
          iteratorClose(iterator, 'normal');
        } catch (error) {
          return reject(error);
        }
        return reject(new $TypeError('The iterator does not provide a throw method'));
      }
      var result = anObject(hasValue ? call($throw, iterator, value) : call($throw, iterator));
      asyncFromSyncIteratorContinuation(result, resolve, reject, iterator, true);
    });
  }
});

module.exports = AsyncFromSyncIterator;


/***/ }),
/* 248 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var shared = __webpack_require__(14);
var isCallable = __webpack_require__(29);
var create = __webpack_require__(96);
var getPrototypeOf = __webpack_require__(94);
var defineBuiltIn = __webpack_require__(52);
var wellKnownSymbol = __webpack_require__(12);
var IS_PURE = __webpack_require__(15);

var USE_FUNCTION_CONSTRUCTOR = 'USE_FUNCTION_CONSTRUCTOR';
var ASYNC_ITERATOR = wellKnownSymbol('asyncIterator');
var AsyncIterator = globalThis.AsyncIterator;
var PassedAsyncIteratorPrototype = shared.AsyncIteratorPrototype;
var AsyncIteratorPrototype, prototype;

if (PassedAsyncIteratorPrototype) {
  AsyncIteratorPrototype = PassedAsyncIteratorPrototype;
} else if (isCallable(AsyncIterator)) {
  AsyncIteratorPrototype = AsyncIterator.prototype;
} else if (shared[USE_FUNCTION_CONSTRUCTOR] || globalThis[USE_FUNCTION_CONSTRUCTOR]) {
  try {
    // eslint-disable-next-line no-new-func -- we have no alternatives without usage of modern syntax
    prototype = getPrototypeOf(getPrototypeOf(getPrototypeOf(Function('return async function*(){}()')())));
    if (getPrototypeOf(prototype) === Object.prototype) AsyncIteratorPrototype = prototype;
  } catch (error) { /* empty */ }
}

if (!AsyncIteratorPrototype) AsyncIteratorPrototype = {};
else if (IS_PURE) AsyncIteratorPrototype = create(AsyncIteratorPrototype);

if (!isCallable(AsyncIteratorPrototype[ASYNC_ITERATOR])) {
  defineBuiltIn(AsyncIteratorPrototype, ASYNC_ITERATOR, function () {
    return this;
  });
}

module.exports = AsyncIteratorPrototype;


/***/ }),
/* 249 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://github.com/tc39/proposal-async-iterator-helpers
// https://github.com/tc39/proposal-array-from-async
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var doesNotExceedSafeInteger = __webpack_require__(118);
var getBuiltIn = __webpack_require__(36);
var createProperty = __webpack_require__(123);
var setArrayLength = __webpack_require__(116);
var getIteratorDirect = __webpack_require__(169);
var closeAsyncIteration = __webpack_require__(250);

var createMethod = function (TYPE) {
  var IS_TO_ARRAY = TYPE === 0;
  var IS_FOR_EACH = TYPE === 1;
  var IS_EVERY = TYPE === 2;
  var IS_SOME = TYPE === 3;
  // `Array.fromAsync` passes an iterator record and settles its own promise
  return function (object, fn, target, $resolve, $reject) {
    anObject(object);
    var MAPPING = fn !== undefined;
    if (MAPPING || !IS_TO_ARRAY) aCallable(fn);
    var record = $resolve ? object : getIteratorDirect(object);
    var Promise = getBuiltIn('Promise');
    var iterator = record.iterator;
    var next = record.next;
    var counter = 0;

    var executor = function (resolve, reject) {
      var ifAbruptCloseAsyncIterator = function (error) {
        closeAsyncIteration(iterator, reject, error, reject);
      };

      var loop = function () {
        try {
          try {
            // the index of the next value should not reach the maximum allowed length
            doesNotExceedSafeInteger(counter + 1);
          } catch (error5) {
            return ifAbruptCloseAsyncIterator(error5);
          }
          // `Array.fromAsync` awaits the result of `next` before checking it
          Promise.resolve($resolve ? call(next, iterator) : anObject(call(next, iterator))).then(function (step) {
            try {
              if (anObject(step).done) {
                if (IS_TO_ARRAY) {
                  setArrayLength(target, counter);
                  resolve(target);
                } else resolve(IS_SOME ? false : IS_EVERY || undefined);
              } else {
                var value = step.value;
                try {
                  if (MAPPING) {
                    var index = counter++;
                    var result = fn(value, index);

                    var handler = function ($result) {
                      if (IS_FOR_EACH) {
                        loop();
                      } else if (IS_EVERY) {
                        $result ? loop() : closeAsyncIteration(iterator, resolve, false, reject);
                      } else if (IS_TO_ARRAY) {
                        try {
                          createProperty(target, index, $result);
                          loop();
                        } catch (error4) { ifAbruptCloseAsyncIterator(error4); }
                      } else {
                        $result ? closeAsyncIteration(iterator, resolve, IS_SOME || value, reject) : loop();
                      }
                    };

                    // Array.fromAsync uses Await, while async iterator helpers use AwaitNonPrimitive.
                    if (IS_TO_ARRAY || isObject(result)) Promise.resolve(result).then(handler, ifAbruptCloseAsyncIterator);
                    else handler(result);
                  } else {
                    createProperty(target, counter++, value);
                    loop();
                  }
                } catch (error3) { ifAbruptCloseAsyncIterator(error3); }
              }
            } catch (error2) { reject(error2); }
          }, reject);
        } catch (error) { reject(error); }
      };

      loop();
    };

    return $resolve ? executor($resolve, $reject) : new Promise(executor);
  };
};

module.exports = {
  // `AsyncIterator.prototype.toArray` / `Array.fromAsync` methods
  toArray: createMethod(0),
  // `AsyncIterator.prototype.forEach` method
  forEach: createMethod(1),
  // `AsyncIterator.prototype.every` method
  every: createMethod(2),
  // `AsyncIterator.prototype.some` method
  some: createMethod(3),
  // `AsyncIterator.prototype.find` method
  find: createMethod(4)
};


/***/ }),
/* 250 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getBuiltIn = __webpack_require__(36);
var getMethod = __webpack_require__(38);

module.exports = function (iterator, method, argument, reject) {
  try {
    var returnMethod = getMethod(iterator, 'return');
    if (returnMethod !== undefined) {
      return getBuiltIn('Promise').resolve(call(returnMethod, iterator)).then(function (result) {
        try {
          if (method !== reject) anObject(result);
        } catch (error3) {
          reject(error3);
          return;
        }
        method(argument);
      }, function (error) {
        method === reject ? method(argument) : reject(error);
      });
    }
  } catch (error2) {
    // the original error (`argument`) takes priority over `return()` errors
    return method === reject ? reject(argument) : reject(error2);
  } method(argument);
};


/***/ }),
/* 251 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://tc39.es/ecma262/#sec-asyncdisposablestack-objects
var $ = __webpack_require__(50);
var DESCRIPTORS = __webpack_require__(25);
var getBuiltIn = __webpack_require__(36);
var aCallable = __webpack_require__(39);
var anInstance = __webpack_require__(158);
var defineBuiltIn = __webpack_require__(52);
var defineBuiltIns = __webpack_require__(159);
var defineBuiltInAccessor = __webpack_require__(142);
var wellKnownSymbol = __webpack_require__(12);
var InternalStateModule = __webpack_require__(56);
var addDisposableResource = __webpack_require__(160);
var V8_VERSION = __webpack_require__(19);

var Promise = getBuiltIn('Promise');
var SuppressedError = getBuiltIn('SuppressedError');
var $ReferenceError = ReferenceError;

var ASYNC_DISPOSE = wellKnownSymbol('asyncDispose');
var TO_STRING_TAG = wellKnownSymbol('toStringTag');

var ASYNC_DISPOSABLE_STACK = 'AsyncDisposableStack';
var setInternalState = InternalStateModule.set;
var getAsyncDisposableStackInternalState = InternalStateModule.getterFor(ASYNC_DISPOSABLE_STACK);

var HINT = 'async-dispose';
var DISPOSED = 'disposed';
var PENDING = 'pending';

var getPendingAsyncDisposableStackInternalState = function (stack) {
  var internalState = getAsyncDisposableStackInternalState(stack);
  if (internalState.state === DISPOSED) throw new $ReferenceError(ASYNC_DISPOSABLE_STACK + ' already disposed');
  return internalState;
};

var $AsyncDisposableStack = function AsyncDisposableStack() {
  setInternalState(anInstance(this, AsyncDisposableStackPrototype), {
    type: ASYNC_DISPOSABLE_STACK,
    state: PENDING,
    stack: []
  });

  if (!DESCRIPTORS) this.disposed = false;
};

var AsyncDisposableStackPrototype = $AsyncDisposableStack.prototype;

defineBuiltIns(AsyncDisposableStackPrototype, {
  disposeAsync: function disposeAsync() {
    var asyncDisposableStack = this;
    return new Promise(function (resolve, reject) {
      var internalState = getAsyncDisposableStackInternalState(asyncDisposableStack);
      if (internalState.state === DISPOSED) return resolve(undefined);
      internalState.state = DISPOSED;
      if (!DESCRIPTORS) asyncDisposableStack.disposed = true;
      var stack = internalState.stack;
      var i = stack.length;
      var thrown = false;
      var suppressed;

      var handleError = function (result) {
        if (thrown) {
          suppressed = new SuppressedError(result, suppressed);
        } else {
          thrown = true;
          suppressed = result;
        }

        loop();
      };

      var loop = function () {
        if (i) {
          var disposeMethod = stack[--i];
          stack[i] = null;
          try {
            Promise.resolve(disposeMethod()).then(loop, handleError);
          } catch (error) {
            handleError(error);
          }
        } else {
          internalState.stack = null;
          thrown ? reject(suppressed) : resolve(undefined);
        }
      };

      loop();
    });
  },
  use: function use(value) {
    addDisposableResource(getPendingAsyncDisposableStackInternalState(this), value, HINT);
    return value;
  },
  adopt: function adopt(value, onDispose) {
    var internalState = getPendingAsyncDisposableStackInternalState(this);
    aCallable(onDispose);
    addDisposableResource(internalState, undefined, HINT, function () {
      return onDispose(value);
    });
    return value;
  },
  defer: function defer(onDispose) {
    var internalState = getPendingAsyncDisposableStackInternalState(this);
    aCallable(onDispose);
    addDisposableResource(internalState, undefined, HINT, onDispose);
  },
  move: function move() {
    var internalState = getPendingAsyncDisposableStackInternalState(this);
    var newAsyncDisposableStack = new $AsyncDisposableStack();
    getAsyncDisposableStackInternalState(newAsyncDisposableStack).stack = internalState.stack;
    internalState.stack = [];
    internalState.state = DISPOSED;
    if (!DESCRIPTORS) this.disposed = true;
    return newAsyncDisposableStack;
  }
});

if (DESCRIPTORS) defineBuiltInAccessor(AsyncDisposableStackPrototype, 'disposed', {
  configurable: true,
  get: function disposed() {
    return getAsyncDisposableStackInternalState(this).state === DISPOSED;
  }
});

defineBuiltIn(AsyncDisposableStackPrototype, ASYNC_DISPOSE, AsyncDisposableStackPrototype.disposeAsync, { name: 'disposeAsync' });
defineBuiltIn(AsyncDisposableStackPrototype, TO_STRING_TAG, ASYNC_DISPOSABLE_STACK, { nonWritable: true });

// https://github.com/tc39/proposal-explicit-resource-management/issues/256
// can't be detected synchronously
var SYNC_DISPOSE_RETURNING_PROMISE_RESOLUTION_BUG = V8_VERSION && V8_VERSION < 136;

$({ global: true, constructor: true, forced: SYNC_DISPOSE_RETURNING_PROMISE_RESOLUTION_BUG }, {
  AsyncDisposableStack: $AsyncDisposableStack
});


/***/ }),
/* 252 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://tc39.es/ecma262/#sec-%asynciteratorprototype%-%symbol.asyncdispose%
var call = __webpack_require__(34);
var defineBuiltIn = __webpack_require__(52);
var getBuiltIn = __webpack_require__(36);
var getMethod = __webpack_require__(38);
var hasOwn = __webpack_require__(5);
var wellKnownSymbol = __webpack_require__(12);
var AsyncIteratorPrototype = __webpack_require__(248);

var ASYNC_DISPOSE = wellKnownSymbol('asyncDispose');
var Promise = getBuiltIn('Promise');

if (!hasOwn(AsyncIteratorPrototype, ASYNC_DISPOSE)) {
  defineBuiltIn(AsyncIteratorPrototype, ASYNC_DISPOSE, function () {
    var O = this;
    return new Promise(function (resolve, reject) {
      var $return = getMethod(O, 'return');
      if ($return !== undefined) {
        Promise.resolve(call($return, O)).then(function () {
          resolve(undefined);
        }, reject);
      } else resolve(undefined);
    });
  });
}


/***/ }),
/* 253 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var setToStringTag = __webpack_require__(165);

$({ global: true }, { Reflect: {} });

// Reflect[@@toStringTag] property
// https://tc39.es/ecma262/#sec-reflect-%symbol.tostringtag%
setToStringTag(globalThis.Reflect, 'Reflect', true);


/***/ }),
/* 254 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var aString = __webpack_require__(255);
var hasOwn = __webpack_require__(5);
var padStart = __webpack_require__(256).start;
var WHITESPACES = __webpack_require__(258);

var $Array = Array;
// eslint-disable-next-line es/no-regexp-escape -- safe
var $escape = RegExp.escape;
var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var numberToString = uncurryThis(1.1.toString);
var join = uncurryThis([].join);
var FIRST_DIGIT_OR_ASCII = /^[0-9a-z]/i;
var SYNTAX_SOLIDUS = /^[$()*+./?[\\\]^{|}]/;
var OTHER_PUNCTUATORS_AND_WHITESPACES = RegExp('^[!"#%&\',\\-:;<=>@`~' + WHITESPACES + ']');
var exec = uncurryThis(FIRST_DIGIT_OR_ASCII.exec);

var ControlEscape = {
  '\u0009': 't',
  '\u000A': 'n',
  '\u000B': 'v',
  '\u000C': 'f',
  '\u000D': 'r'
};

var escapeChar = function (chr) {
  var hex = numberToString(charCodeAt(chr, 0), 16);
  return hex.length < 3 ? '\\x' + padStart(hex, 2, '0') : '\\u' + padStart(hex, 4, '0');
};

// Avoiding the use of polyfills of the previous iteration of this proposal
// and implementations with the WebKit bug https://bugs.webkit.org/show_bug.cgi?id=323642
var FORCED = !$escape || $escape('ab\uD840\uDC2A') !== '\\x61b\uD840\uDC2A';

// `RegExp.escape` method
// https://tc39.es/ecma262/#sec-regexp.escape
$({ target: 'RegExp', stat: true, forced: FORCED }, {
  escape: function escape(S) {
    aString(S);
    var length = S.length;
    var result = $Array(length);

    for (var i = 0; i < length; i++) {
      var chr = charAt(S, i);
      if (i === 0 && exec(FIRST_DIGIT_OR_ASCII, chr)) {
        result[i] = escapeChar(chr);
      } else if (hasOwn(ControlEscape, chr)) {
        result[i] = '\\' + ControlEscape[chr];
      } else if (exec(SYNTAX_SOLIDUS, chr)) {
        result[i] = '\\' + chr;
      } else if (exec(OTHER_PUNCTUATORS_AND_WHITESPACES, chr)) {
        result[i] = escapeChar(chr);
      } else {
        var charCode = charCodeAt(chr, 0);
        // single UTF-16 code unit
        if ((charCode & 0xF800) !== 0xD800) result[i] = chr;
        // unpaired surrogate
        else if (charCode >= 0xDC00 || i + 1 >= length || (charCodeAt(S, i + 1) & 0xFC00) !== 0xDC00) result[i] = escapeChar(chr);
        // surrogate pair
        else {
          result[i] = chr;
          result[++i] = charAt(S, i);
        }
      }
    }

    return join(result, '');
  }
});


/***/ }),
/* 255 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $TypeError = TypeError;

module.exports = function (argument) {
  if (typeof argument == 'string') return argument;
  throw new $TypeError('Argument is not a string');
};


/***/ }),
/* 256 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var toLength = __webpack_require__(71);
var toString = __webpack_require__(84);
var $repeat = __webpack_require__(257);
var requireObjectCoercible = __webpack_require__(9);

var repeat = uncurryThis($repeat);
var stringSlice = uncurryThis(''.slice);
var floor = Math.floor;

// `String.prototype.{ padStart, padEnd }` methods implementation
var createMethod = function (IS_END) {
  return function ($this, maxLength, fillString) {
    var S = toString(requireObjectCoercible($this));
    var intMaxLength = toLength(maxLength);
    var stringLength = S.length;
    if (intMaxLength <= stringLength) return S;
    var fillStr = fillString === undefined ? ' ' : toString(fillString);
    var fillLen, stringFiller;
    if (fillStr === '') return S;
    fillLen = intMaxLength - stringLength;
    // without an extra copy of the filler since it could exceed the maximum string length
    stringFiller = repeat(fillStr, floor(fillLen / fillStr.length)) + stringSlice(fillStr, 0, fillLen % fillStr.length);
    return IS_END ? S + stringFiller : stringFiller + S;
  };
};

module.exports = {
  // `String.prototype.padStart` method
  // https://tc39.es/ecma262/#sec-string.prototype.padstart
  start: createMethod(false),
  // `String.prototype.padEnd` method
  // https://tc39.es/ecma262/#sec-string.prototype.padend
  end: createMethod(true)
};


/***/ }),
/* 257 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toIntegerOrInfinity = __webpack_require__(68);
var toString = __webpack_require__(84);
var requireObjectCoercible = __webpack_require__(9);

var $RangeError = RangeError;
var floor = Math.floor;

// `String.prototype.repeat` method implementation
// https://tc39.es/ecma262/#sec-string.prototype.repeat
module.exports = function repeat(count) {
  var str = toString(requireObjectCoercible(this));
  var result = '';
  var n = toIntegerOrInfinity(count);
  if (n < 0 || n === Infinity) throw new $RangeError('Wrong number of repetitions');
  for (;n > 0; (n = floor(n / 2)) && (str += str)) if (n % 2) result += str;
  return result;
};


/***/ }),
/* 258 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// a string of all valid unicode whitespaces
module.exports = '\u0009\u000A\u000B\u000C\u000D\u0020\u00A0\u1680\u2000\u2001\u2002' +
  '\u2003\u2004\u2005\u2006\u2007\u2008\u2009\u200A\u202F\u205F\u3000\u2028\u2029\uFEFF';


/***/ }),
/* 259 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var defineBuiltInAccessor = __webpack_require__(142);
var regExpFlagsDetection = __webpack_require__(260);
var regExpFlagsGetterImplementation = __webpack_require__(261);

// `RegExp.prototype.flags` getter
// https://tc39.es/ecma262/#sec-get-regexp.prototype.flags
if (DESCRIPTORS && !regExpFlagsDetection.correct) {
  defineBuiltInAccessor(RegExp.prototype, 'flags', {
    configurable: true,
    get: regExpFlagsGetterImplementation
  });

  regExpFlagsDetection.correct = true;
}


/***/ }),
/* 260 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var fails = __webpack_require__(8);

// babel-minify and Closure Compiler transpiles RegExp('.', 'd') -> /./d and it causes SyntaxError
var RegExp = globalThis.RegExp;

var FLAGS_GETTER_IS_CORRECT = !fails(function () {
  var INDICES_SUPPORT = true;
  try {
    RegExp('.', 'd');
  } catch (error) {
    INDICES_SUPPORT = false;
  }

  var O = {};
  // modern V8 bug
  var calls = '';
  var expected = INDICES_SUPPORT ? 'dgimsy' : 'gimsy';

  var addGetter = function (key, chr) {
    // eslint-disable-next-line es/no-object-defineproperty -- safe
    Object.defineProperty(O, key, { get: function () {
      calls += chr;
      return true;
    } });
  };

  var pairs = {
    dotAll: 's',
    global: 'g',
    ignoreCase: 'i',
    multiline: 'm',
    sticky: 'y'
  };

  if (INDICES_SUPPORT) pairs.hasIndices = 'd';

  for (var key in pairs) addGetter(key, pairs[key]);

  // eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
  var result = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags').get.call(O);

  return result !== expected || calls !== expected;
});

module.exports = { correct: FLAGS_GETTER_IS_CORRECT };


/***/ }),
/* 261 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var anObject = __webpack_require__(31);

// `RegExp.prototype.flags` getter implementation
// https://tc39.es/ecma262/#sec-get-regexp.prototype.flags
module.exports = function () {
  var that = anObject(this);
  var result = '';
  if (that.hasIndices) result += 'd';
  if (that.global) result += 'g';
  if (that.ignoreCase) result += 'i';
  if (that.multiline) result += 'm';
  if (that.dotAll) result += 's';
  if (that.unicode) result += 'u';
  if (that.unicodeSets) result += 'v';
  if (that.sticky) result += 'y';
  return result;
};


/***/ }),
/* 262 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var difference = __webpack_require__(263);
var fails = __webpack_require__(8);
var setMethodAcceptSetLike = __webpack_require__(271);

var SET_LIKE_INCORRECT_BEHAVIOR = !setMethodAcceptSetLike('difference', function (result) {
  return result.size === 0;
});

var FORCED = SET_LIKE_INCORRECT_BEHAVIOR || fails(function () {
  // https://bugs.webkit.org/show_bug.cgi?id=288595
  var setLike = {
    size: 1,
    has: function () { return true; },
    keys: function () {
      var index = 0;
      return {
        next: function () {
          var done = index++ > 1;
          if (baseSet.has(1)) baseSet.clear();
          return { done: done, value: 2 };
        }
      };
    }
  };
  // eslint-disable-next-line es/no-set, unicorn/no-invalid-argument-count -- testing
  var baseSet = new Set([1, 2, 3, 4]);
  // eslint-disable-next-line es/no-set-prototype-difference -- testing
  return baseSet.difference(setLike).size !== 3;
}) || fails(function () {
  // V8 < 13.1 and some polyfills iterate the receiver instead of its copy in the `has` branch
  // https://issues.chromium.org/issues/364871808
  // eslint-disable-next-line es/no-set, unicorn/no-invalid-argument-count -- testing
  var baseSet = new Set([1, 2, 3]);
  var calls = 0;
  // eslint-disable-next-line es/no-set-prototype-difference -- testing
  return baseSet.difference({
    size: 10,
    has: function () {
      calls++;
      baseSet.clear();
      return false;
    },
    keys: function () { /* empty */ }
  }).size !== 3 || calls !== 3;
});

// `Set.prototype.difference` method
// https://tc39.es/ecma262/#sec-set.prototype.difference
$({ target: 'Set', proto: true, real: true, forced: FORCED }, {
  difference: difference
});


/***/ }),
/* 263 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var SetHelpers = __webpack_require__(265);
var clone = __webpack_require__(266);
var size = __webpack_require__(269);
var getSetRecord = __webpack_require__(270);
var iterateSet = __webpack_require__(267);
var iterateSimple = __webpack_require__(268);

var has = SetHelpers.has;
var remove = SetHelpers.remove;

// `Set.prototype.difference` method
// https://tc39.es/ecma262/#sec-set.prototype.difference
module.exports = function difference(other) {
  var O = aSet(this);
  var otherRec = getSetRecord(other);
  var result = clone(O);
  if (size(result) <= otherRec.size) iterateSet(result, function (e) {
    if (otherRec.includes(e)) remove(result, e);
  });
  else iterateSimple(otherRec.getIterator(), function (e) {
    if (has(result, e)) remove(result, e);
  });
  return result;
};


/***/ }),
/* 264 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var has = __webpack_require__(265).has;

// Perform ? RequireInternalSlot(M, [[SetData]])
module.exports = function (it) {
  has(it);
  return it;
};


/***/ }),
/* 265 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

// eslint-disable-next-line es/no-set -- safe
var SetPrototype = Set.prototype;

module.exports = {
  // eslint-disable-next-line es/no-set -- safe
  Set: Set,
  add: uncurryThis(SetPrototype.add),
  has: uncurryThis(SetPrototype.has),
  remove: uncurryThis(SetPrototype['delete']),
  proto: SetPrototype
};


/***/ }),
/* 266 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var SetHelpers = __webpack_require__(265);
var iterate = __webpack_require__(267);

var Set = SetHelpers.Set;
var add = SetHelpers.add;

module.exports = function (set) {
  var result = new Set();
  iterate(set, function (it) {
    add(result, it);
  });
  return result;
};


/***/ }),
/* 267 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var iterateSimple = __webpack_require__(268);
var SetHelpers = __webpack_require__(265);

var Set = SetHelpers.Set;
var SetPrototype = SetHelpers.proto;
var forEach = uncurryThis(SetPrototype.forEach);
var keys = uncurryThis(SetPrototype.keys);
var next = keys(new Set()).next;

module.exports = function (set, fn, interruptible) {
  return interruptible ? iterateSimple({ iterator: keys(set), next: next }, fn) : forEach(set, fn);
};


/***/ }),
/* 268 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var anObject = __webpack_require__(31);

module.exports = function (record, fn, ITERATOR_INSTEAD_OF_RECORD) {
  var iterator = ITERATOR_INSTEAD_OF_RECORD ? record : record.iterator;
  var next = record.next;
  var step, result;
  while (!(step = anObject(call(next, iterator))).done) {
    result = fn(step.value);
    if (result !== undefined) return result;
  }
};


/***/ }),
/* 269 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThisAccessor = __webpack_require__(78);
var SetHelpers = __webpack_require__(265);

module.exports = uncurryThisAccessor(SetHelpers.proto, 'size', 'get') || function (set) {
  return set.size;
};


/***/ }),
/* 270 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var call = __webpack_require__(34);
var toIntegerOrInfinity = __webpack_require__(68);
var getIteratorDirect = __webpack_require__(169);

var INVALID_SIZE = 'Invalid size';
var $RangeError = RangeError;
var $TypeError = TypeError;

var SetRecord = function (set, intSize) {
  this.set = set;
  this.size = intSize;
  this.has = aCallable(set.has);
  this.keys = aCallable(set.keys);
};

SetRecord.prototype = {
  getIterator: function () {
    return getIteratorDirect(anObject(call(this.keys, this.set)));
  },
  includes: function (it) {
    return call(this.has, this.set, it);
  }
};

// `GetSetRecord` abstract operation
// https://tc39.es/ecma262/#sec-getsetrecord
module.exports = function (obj) {
  anObject(obj);
  var numSize = +obj.size;
  // NOTE: If size is undefined, then numSize will be NaN
  // eslint-disable-next-line no-self-compare -- NaN check
  if (numSize !== numSize) throw new $TypeError(INVALID_SIZE);
  var intSize = toIntegerOrInfinity(numSize);
  if (intSize < 0) throw new $RangeError(INVALID_SIZE);
  return new SetRecord(obj, intSize);
};


/***/ }),
/* 271 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable unicorn/no-collection-bracket-access -- call the Set method under test by name */
var getBuiltIn = __webpack_require__(36);

var createSetLike = function (size) {
  return {
    size: size,
    has: function () {
      return false;
    },
    keys: function () {
      return {
        next: function () {
          return { done: true };
        }
      };
    }
  };
};

// a method using `keys` of a set-like object calls it without arguments and throws on a primitive result of its `next`
// WebKit ~ Safari 26.2 - 26.6 and Bun 1.2.23 - 1.3.11 accept a primitive result of `keys().next()`
// https://bugs.webkit.org/show_bug.cgi?id=309961
// WebKit ~ Safari < 18.4 and Bun < 1.1.31 pass an argument to `keys`
// https://bugs.webkit.org/show_bug.cgi?id=280952
var keysProtocolIsCorrect = function (Set, name) {
  var keysArguments = -1;
  var nextCalls = 0;
  try {
    new Set([1])[name]({
      size: 0,
      has: function () {
        return false;
      },
      keys: function () {
        keysArguments = arguments.length;
        return {
          next: function () {
            return nextCalls++ ? { done: true } : 1;
          }
        };
      }
    });
  } catch (error) {
    return !keysArguments && nextCalls === 1;
  }
  return false;
};

module.exports = function (name, callback) {
  var Set = getBuiltIn('Set');
  try {
    new Set()[name](createSetLike(0));
    try {
      // late spec change, early WebKit ~ Safari 17 implementation does not pass it
      // https://github.com/tc39/proposal-set-methods/pull/88
      // also covered engines with
      // https://bugs.webkit.org/show_bug.cgi?id=272679
      new Set()[name](createSetLike(-1));
      return false;
    } catch (error2) {
      // `isSubsetOf` does not use `keys`
      if (name !== 'isSubsetOf' && !keysProtocolIsCorrect(Set, name)) return false;
      if (!callback) return true;
      // V8 ~ Chrome < 128 and NodeJS < 22.10 convert an infinite size of a set-like object to int32
      // https://issues.chromium.org/issues/351332634
      // V8 ~ Chrome < 130 and NodeJS < 24.0 convert a finite size of a set-like object to int32
      // https://issues.chromium.org/issues/365705851
      return callback(new Set([1, 2])[name]({
        // 2 ** 32, converted to 0 like `Infinity` in V8 ~ Chrome < 128
        size: 4294967296,
        has: function () {
          return true;
        },
        keys: function () {
          throw new Error('e');
        }
      }));
    }
  } catch (error) {
    return false;
  }
};


/***/ }),
/* 272 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var fails = __webpack_require__(8);
var intersection = __webpack_require__(273);
var setMethodAcceptSetLike = __webpack_require__(271);

var INCORRECT = !setMethodAcceptSetLike('intersection', function (result) {
  return result.size === 2 && result.has(1) && result.has(2);
}) || fails(function () {
  // eslint-disable-next-line es/no-array-from, es/no-set, es/no-set-prototype-intersection, unicorn/no-invalid-argument-count -- testing
  return String(Array.from(new Set([1, 2, 3]).intersection(new Set([3, 2])))) !== '3,2';
});

// `Set.prototype.intersection` method
// https://tc39.es/ecma262/#sec-set.prototype.intersection
$({ target: 'Set', proto: true, real: true, forced: INCORRECT }, {
  intersection: intersection
});


/***/ }),
/* 273 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var SetHelpers = __webpack_require__(265);
var size = __webpack_require__(269);
var getSetRecord = __webpack_require__(270);
var iterateSet = __webpack_require__(267);
var iterateSimple = __webpack_require__(268);

var Set = SetHelpers.Set;
var add = SetHelpers.add;
var has = SetHelpers.has;

// `Set.prototype.intersection` method
// https://tc39.es/ecma262/#sec-set.prototype.intersection
module.exports = function intersection(other) {
  var O = aSet(this);
  var otherRec = getSetRecord(other);
  var result = new Set();

  if (size(O) > otherRec.size) {
    iterateSimple(otherRec.getIterator(), function (e) {
      if (has(O, e)) add(result, e);
    });
  } else {
    iterateSet(O, function (e) {
      if (otherRec.includes(e)) add(result, e);
    });
  }

  return result;
};


/***/ }),
/* 274 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isDisjointFrom = __webpack_require__(275);
var setMethodAcceptSetLike = __webpack_require__(271);

var INCORRECT = !setMethodAcceptSetLike('isDisjointFrom', function (result) {
  return !result;
});

// `Set.prototype.isDisjointFrom` method
// https://tc39.es/ecma262/#sec-set.prototype.isdisjointfrom
$({ target: 'Set', proto: true, real: true, forced: INCORRECT }, {
  isDisjointFrom: isDisjointFrom
});


/***/ }),
/* 275 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var has = __webpack_require__(265).has;
var size = __webpack_require__(269);
var getSetRecord = __webpack_require__(270);
var iterateSet = __webpack_require__(267);
var iterateSimple = __webpack_require__(268);
var iteratorClose = __webpack_require__(107);

// `Set.prototype.isDisjointFrom` method
// https://tc39.es/ecma262/#sec-set.prototype.isdisjointfrom
module.exports = function isDisjointFrom(other) {
  var O = aSet(this);
  var otherRec = getSetRecord(other);
  if (size(O) <= otherRec.size) return iterateSet(O, function (e) {
    if (otherRec.includes(e)) return false;
  }, true) !== false;
  var iterator = otherRec.getIterator();
  return iterateSimple(iterator, function (e) {
    if (has(O, e)) return iteratorClose(iterator.iterator, 'normal', false);
  }) !== false;
};


/***/ }),
/* 276 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isSubsetOf = __webpack_require__(277);
var setMethodAcceptSetLike = __webpack_require__(271);

var INCORRECT = !setMethodAcceptSetLike('isSubsetOf', function (result) {
  return result;
});

// `Set.prototype.isSubsetOf` method
// https://tc39.es/ecma262/#sec-set.prototype.issubsetof
$({ target: 'Set', proto: true, real: true, forced: INCORRECT }, {
  isSubsetOf: isSubsetOf
});


/***/ }),
/* 277 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var size = __webpack_require__(269);
var iterate = __webpack_require__(267);
var getSetRecord = __webpack_require__(270);

// `Set.prototype.isSubsetOf` method
// https://tc39.es/ecma262/#sec-set.prototype.issubsetof
module.exports = function isSubsetOf(other) {
  var O = aSet(this);
  var otherRec = getSetRecord(other);
  if (size(O) > otherRec.size) return false;
  return iterate(O, function (e) {
    if (!otherRec.includes(e)) return false;
  }, true) !== false;
};


/***/ }),
/* 278 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isSupersetOf = __webpack_require__(279);
var setMethodAcceptSetLike = __webpack_require__(271);

var INCORRECT = !setMethodAcceptSetLike('isSupersetOf', function (result) {
  return !result;
});

// `Set.prototype.isSupersetOf` method
// https://tc39.es/ecma262/#sec-set.prototype.issupersetof
$({ target: 'Set', proto: true, real: true, forced: INCORRECT }, {
  isSupersetOf: isSupersetOf
});


/***/ }),
/* 279 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var has = __webpack_require__(265).has;
var size = __webpack_require__(269);
var getSetRecord = __webpack_require__(270);
var iterateSimple = __webpack_require__(268);
var iteratorClose = __webpack_require__(107);

// `Set.prototype.isSupersetOf` method
// https://tc39.es/ecma262/#sec-set.prototype.issupersetof
module.exports = function isSupersetOf(other) {
  var O = aSet(this);
  var otherRec = getSetRecord(other);
  if (size(O) < otherRec.size) return false;
  var iterator = otherRec.getIterator();
  return iterateSimple(iterator, function (e) {
    if (!has(O, e)) return iteratorClose(iterator.iterator, 'normal', false);
  }) !== false;
};


/***/ }),
/* 280 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var symmetricDifference = __webpack_require__(281);
var setMethodGetKeysBeforeCloning = __webpack_require__(282);
var setMethodAcceptSetLike = __webpack_require__(271);

var FORCED = !setMethodAcceptSetLike('symmetricDifference') || !setMethodGetKeysBeforeCloning('symmetricDifference');

// `Set.prototype.symmetricDifference` method
// https://tc39.es/ecma262/#sec-set.prototype.symmetricdifference
$({ target: 'Set', proto: true, real: true, forced: FORCED }, {
  symmetricDifference: symmetricDifference
});


/***/ }),
/* 281 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var SetHelpers = __webpack_require__(265);
var clone = __webpack_require__(266);
var getSetRecord = __webpack_require__(270);
var iterateSimple = __webpack_require__(268);

var add = SetHelpers.add;
var has = SetHelpers.has;
var remove = SetHelpers.remove;

// `Set.prototype.symmetricDifference` method
// https://tc39.es/ecma262/#sec-set.prototype.symmetricdifference
module.exports = function symmetricDifference(other) {
  var O = aSet(this);
  var keysIter = getSetRecord(other).getIterator();
  var result = clone(O);
  iterateSimple(keysIter, function (e) {
    if (has(O, e)) remove(result, e);
    else add(result, e);
  });
  return result;
};


/***/ }),
/* 282 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// Should get iterator record of a set-like object before cloning this
// https://bugs.webkit.org/show_bug.cgi?id=289430
// https://issues.chromium.org/issues/352690887
module.exports = function (METHOD_NAME) {
  try {
    // eslint-disable-next-line es/no-set -- needed for test
    var baseSet = new Set();
    var setLike = {
      size: 0,
      has: function () { return true; },
      keys: function () {
        // eslint-disable-next-line es/no-object-defineproperty -- needed for test
        return Object.defineProperty({}, 'next', {
          get: function () {
            baseSet.clear();
            baseSet.add(4);
            return function () {
              return { done: true };
            };
          }
        });
      }
    };
    var result = baseSet[METHOD_NAME](setLike);

    return result.size === 1 && result.values().next().value === 4;
  } catch (error) {
    return false;
  }
};


/***/ }),
/* 283 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var union = __webpack_require__(284);
var setMethodGetKeysBeforeCloning = __webpack_require__(282);
var setMethodAcceptSetLike = __webpack_require__(271);

var FORCED = !setMethodAcceptSetLike('union') || !setMethodGetKeysBeforeCloning('union');

// `Set.prototype.union` method
// https://tc39.es/ecma262/#sec-set.prototype.union
$({ target: 'Set', proto: true, real: true, forced: FORCED }, {
  union: union
});


/***/ }),
/* 284 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aSet = __webpack_require__(264);
var add = __webpack_require__(265).add;
var clone = __webpack_require__(266);
var getSetRecord = __webpack_require__(270);
var iterateSimple = __webpack_require__(268);

// `Set.prototype.union` method
// https://tc39.es/ecma262/#sec-set.prototype.union
module.exports = function union(other) {
  var O = aSet(this);
  var keysIter = getSetRecord(other).getIterator();
  var result = clone(O);
  iterateSimple(keysIter, function (it) {
    add(result, it);
  });
  return result;
};


/***/ }),
/* 285 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var requireObjectCoercible = __webpack_require__(9);
var toIntegerOrInfinity = __webpack_require__(68);
var toString = __webpack_require__(84);
var fails = __webpack_require__(8);

var charAt = uncurryThis(''.charAt);

var FORCED = fails(function () {
  // eslint-disable-next-line es/no-string-prototype-at -- safe
  return '\uD842\uDFB7'.at(-2) !== '\uD842';
});

// `String.prototype.at` method
// https://tc39.es/ecma262/#sec-string.prototype.at
$({ target: 'String', proto: true, forced: FORCED }, {
  at: function at(index) {
    var S = toString(requireObjectCoercible(this));
    var len = S.length;
    var relativeIndex = toIntegerOrInfinity(index);
    var k = relativeIndex >= 0 ? relativeIndex : len + relativeIndex;
    return (k < 0 || k >= len) ? undefined : charAt(S, k);
  }
});


/***/ }),
/* 286 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var requireObjectCoercible = __webpack_require__(9);
var toString = __webpack_require__(84);

var charCodeAt = uncurryThis(''.charCodeAt);

// `String.prototype.isWellFormed` method
// https://tc39.es/ecma262/#sec-string.prototype.iswellformed
$({ target: 'String', proto: true }, {
  isWellFormed: function isWellFormed() {
    var S = toString(requireObjectCoercible(this));
    var length = S.length;
    for (var i = 0; i < length; i++) {
      var charCode = charCodeAt(S, i);
      // single UTF-16 code unit
      if ((charCode & 0xF800) !== 0xD800) continue;
      // unpaired surrogate
      if (charCode >= 0xDC00 || ++i >= length || (charCodeAt(S, i) & 0xFC00) !== 0xDC00) return false;
    } return true;
  }
});


/***/ }),
/* 287 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-string-prototype-replaceall -- safe */
var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var requireObjectCoercible = __webpack_require__(9);
var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);
var classof = __webpack_require__(22);
var isRegExp = __webpack_require__(288);
var toString = __webpack_require__(84);
var getMethod = __webpack_require__(38);
var getRegExpFlags = __webpack_require__(289);
var getSubstitution = __webpack_require__(290);
var fails = __webpack_require__(8);
var wellKnownSymbol = __webpack_require__(12);
var IS_PURE = __webpack_require__(15);

var MATCH = wellKnownSymbol('match');
var REPLACE = wellKnownSymbol('replace');
// babel-minify and Closure Compiler can turn RegExp('(?=.)', 'gu') into /(?=.)/gu, a SyntaxError in engines without `u`.
var $RegExp = globalThis.RegExp;
var $TypeError = TypeError;
var indexOf = uncurryThis(''.indexOf);
var replace = uncurryThis(''.replace);
var stringSlice = uncurryThis(''.slice);
var max = Math.max;

// Safari 13.1 calls a null `@@replace`. Rhino 1.7.15-1.8.1 ignores it.
// es-shims string.prototype.replaceall 1.0.6 checks the global flag even when `@@match` is false.
// Some polyfills delegate to `String#replace`, replacing only the first literal match.
var FORCED = !!''.replaceAll && fails(function () {
  var re = /a/;
  re[MATCH] = false;
  re[REPLACE] = null;
  // eslint-disable-next-line regexp/no-missing-g-flag -- `@@match` is false
  if ('a/a//a/'.replaceAll(re, '') !== 'a') return true;
  // JSC before Safari 16.5 / Bun 0.7.1 splits surrogate pairs after empty Unicode matches.
  // https://commits.webkit.org/264365@main
  // This probe misses empty replacements in Safari 16.5-17.6 and Bun 0.7.1-1.1.0 (WebKit 276031@main).
  // Avoid an empty match at the end of the string. Older core-js polyfills can loop there.
  var unicodeRe;
  try {
    unicodeRe = $RegExp('(?=.)', 'gu');
  } catch (error) { return false; }
  return '\uD83D\uDE00'.replaceAll(unicodeRe, '-') !== '-\uD83D\uDE00';
});

// `String.prototype.replaceAll` method
// https://tc39.es/ecma262/#sec-string.prototype.replaceall
$({ target: 'String', proto: true, forced: FORCED }, {
  replaceAll: function replaceAll(searchValue, replaceValue) {
    var O = requireObjectCoercible(this);
    var flags, replacer, string, searchString, functionalReplace, searchLength, advanceBy, position, replacement;
    var endOfLastMatch = 0;
    var result = '';
    if (isObject(searchValue)) {
      if (isRegExp(searchValue)) {
        flags = toString(requireObjectCoercible(getRegExpFlags(searchValue)));
        if (!~indexOf(flags, 'g')) throw new $TypeError('`.replaceAll` does not allow non-global regexes');
      }
      replacer = getMethod(searchValue, REPLACE);
      if (replacer !== undefined) return call(replacer, searchValue, O, replaceValue);
      // In pure mode or another realm, RegExp.prototype can lack `@@replace`.
      if (IS_PURE && classof(searchValue) === 'RegExp' && !(REPLACE in searchValue)) {
        return replace(toString(O), searchValue, replaceValue);
      }
    }
    string = toString(O);
    searchString = toString(searchValue);
    functionalReplace = isCallable(replaceValue);
    if (!functionalReplace) replaceValue = toString(replaceValue);
    searchLength = searchString.length;
    advanceBy = max(1, searchLength);
    position = indexOf(string, searchString);
    while (position !== -1) {
      replacement = functionalReplace
        ? toString(replaceValue(searchString, position, string))
        : getSubstitution(searchString, string, position, [], undefined, replaceValue);
      result += stringSlice(string, endOfLastMatch, position) + replacement;
      endOfLastMatch = position + searchLength;
      position = position + advanceBy > string.length ? -1 : indexOf(string, searchString, position + advanceBy);
    }
    if (endOfLastMatch < string.length) {
      result += stringSlice(string, endOfLastMatch);
    }
    return result;
  }
});


/***/ }),
/* 288 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isObject = __webpack_require__(28);
var classof = __webpack_require__(22);
var wellKnownSymbol = __webpack_require__(12);

var MATCH = wellKnownSymbol('match');

// `IsRegExp` abstract operation
// https://tc39.es/ecma262/#sec-isregexp
module.exports = function (it) {
  var isRegExp;
  return isObject(it) && ((isRegExp = it[MATCH]) !== undefined ? !!isRegExp : classof(it) === 'RegExp');
};


/***/ }),
/* 289 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var hasOwn = __webpack_require__(5);
var isPrototypeOf = __webpack_require__(37);
var regExpFlagsDetection = __webpack_require__(260);
var regExpFlagsGetterImplementation = __webpack_require__(261);

var RegExpPrototype = RegExp.prototype;

module.exports = regExpFlagsDetection.correct ? function (it) {
  return it.flags;
} : function (it) {
  return (!regExpFlagsDetection.correct && isPrototypeOf(RegExpPrototype, it) && !hasOwn(it, 'flags'))
    ? call(regExpFlagsGetterImplementation, it)
    : it.flags;
};


/***/ }),
/* 290 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var toObject = __webpack_require__(46);
var toString = __webpack_require__(84);

var charAt = uncurryThis(''.charAt);
var indexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);

// `GetSubstitution` abstract operation
// https://tc39.es/ecma262/#sec-getsubstitution
// the template is parsed without a regexp - it would be observable via a patched `RegExp.prototype.exec`
// and the legacy static `RegExp` properties
module.exports = function (matched, str, position, captures, namedCaptures, replacement) {
  var m = captures.length;
  var result = '';
  var index = 0;
  var start, ch, next, n, end, capture;
  if (namedCaptures !== undefined) namedCaptures = toObject(namedCaptures);
  while ((start = indexOf(replacement, '$', index)) !== -1) {
    if (start > index) result += stringSlice(replacement, index, start);
    ch = charAt(replacement, start + 1);
    index = start + 2;
    if (ch === '$') result += '$';
    else if (ch === '&') result += matched;
    else if (ch === '`') result += stringSlice(str, 0, position);
    else if (ch === "'") result += stringSlice(str, position + matched.length);
    else if (ch === '<' && namedCaptures !== undefined) {
      end = indexOf(replacement, '>', index);
      if (end === -1) {
        // without a closing bracket, the rest of the template has no named references
        namedCaptures = undefined;
        result += '$<';
      } else {
        capture = namedCaptures[stringSlice(replacement, index, end)];
        index = end + 1;
        if (capture !== undefined) result += toString(capture);
      }
    } else if (ch >= '0' && ch <= '9') {
      n = +ch;
      // two digits exceeding the number of captures are one digit followed by a literal digit
      if (n * 10 <= m) {
        next = charAt(replacement, index);
        if (next >= '0' && next <= '9' && n * 10 + +next <= m) {
          n = n * 10 + +next;
          ch += next;
          index++;
        }
      }
      if (n === 0 || n > m) result += '$' + ch;
      else if (captures[n - 1] !== undefined) result += captures[n - 1];
    } else {
      result += '$';
      index = start + 1;
    }
  }
  if (index < replacement.length) result += index ? stringSlice(replacement, index) : replacement;
  return result;
};


/***/ }),
/* 291 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var requireObjectCoercible = __webpack_require__(9);
var toString = __webpack_require__(84);
var fails = __webpack_require__(8);

var charCodeAt = uncurryThis(''.charCodeAt);
var stringSlice = uncurryThis(''.slice);
// eslint-disable-next-line es/no-string-prototype-towellformed -- safe
var $toWellFormed = ''.toWellFormed;
var REPLACEMENT_CHARACTER = '\uFFFD';

// Safari bug
var TO_STRING_CONVERSION_BUG = $toWellFormed && fails(function () {
  return call($toWellFormed, 1) !== '1';
});

// `String.prototype.toWellFormed` method
// https://tc39.es/ecma262/#sec-string.prototype.towellformed
$({ target: 'String', proto: true, forced: TO_STRING_CONVERSION_BUG }, {
  toWellFormed: function toWellFormed() {
    var S = toString(requireObjectCoercible(this));
    if (TO_STRING_CONVERSION_BUG) return call($toWellFormed, S);
    var length = S.length;
    var result = '';
    var start = 0;
    for (var i = 0; i < length; i++) {
      var charCode = charCodeAt(S, i);
      if ((charCode & 0xF800) !== 0xD800) continue;
      if (charCode < 0xDC00 && i + 1 < length && (charCodeAt(S, i + 1) & 0xFC00) === 0xDC00) {
        i++;
      } else {
        result += stringSlice(S, start, i) + REPLACEMENT_CHARACTER;
        start = i + 1;
      }
    } return start ? result + stringSlice(S, start) : S;
  }
});


/***/ }),
/* 292 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ArrayBufferViewCore = __webpack_require__(293);
var lengthOfArrayLike = __webpack_require__(70);
var toIntegerOrInfinity = __webpack_require__(68);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// `%TypedArray%.prototype.at` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.at
exportTypedArrayMethod('at', function at(index) {
  var O = aTypedArray(this);
  var len = lengthOfArrayLike(O);
  var relativeIndex = toIntegerOrInfinity(index);
  var k = relativeIndex >= 0 ? relativeIndex : len + relativeIndex;
  return (k < 0 || k >= len) ? undefined : O[k];
});


/***/ }),
/* 293 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var NATIVE_ARRAY_BUFFER = __webpack_require__(294);
var DESCRIPTORS = __webpack_require__(25);
var globalThis = __webpack_require__(2);
var isCallable = __webpack_require__(29);
var isObject = __webpack_require__(28);
var hasOwn = __webpack_require__(5);
var classof = __webpack_require__(90);
var tryToString = __webpack_require__(40);
var createNonEnumerableProperty = __webpack_require__(51);
var defineBuiltIn = __webpack_require__(52);
var defineBuiltInAccessor = __webpack_require__(142);
var isPrototypeOf = __webpack_require__(37);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var wellKnownSymbol = __webpack_require__(12);
var uid = __webpack_require__(17);
var InternalStateModule = __webpack_require__(56);

var enforceInternalState = InternalStateModule.enforce;
var getInternalState = InternalStateModule.get;
var Int8Array = globalThis.Int8Array;
var Int8ArrayPrototype = Int8Array && Int8Array.prototype;
var Uint8ClampedArray = globalThis.Uint8ClampedArray;
var Uint8ClampedArrayPrototype = Uint8ClampedArray && Uint8ClampedArray.prototype;
var TypedArray = Int8Array && getPrototypeOf(Int8Array);
var TypedArrayPrototype = Int8ArrayPrototype && getPrototypeOf(Int8ArrayPrototype);
var ObjectPrototype = Object.prototype;
var TypeError = globalThis.TypeError;

var TO_STRING_TAG = wellKnownSymbol('toStringTag');
var TYPED_ARRAY_TAG = uid('TYPED_ARRAY_TAG');
var TYPED_ARRAY_CONSTRUCTOR = 'TypedArrayConstructor';
// Fixing native typed arrays in Opera Presto crashes the browser, see #595
var NATIVE_ARRAY_BUFFER_VIEWS = NATIVE_ARRAY_BUFFER && !!setPrototypeOf && classof(globalThis.opera) !== 'Opera';
var TYPED_ARRAY_TAG_REQUIRED = false;
var NAME, Constructor, Prototype;

var TypedArrayConstructorsList = {
  Int8Array: 1,
  Uint8Array: 1,
  Uint8ClampedArray: 1,
  Int16Array: 2,
  Uint16Array: 2,
  Int32Array: 4,
  Uint32Array: 4,
  Float32Array: 4,
  Float64Array: 8
};

var OptionalTypedArrayConstructorsList = {
  Float16Array: 2,
  BigInt64Array: 8,
  BigUint64Array: 8
};

var isView = function isView(it) {
  if (!isObject(it)) return false;
  var klass = classof(it);
  return klass === 'DataView'
    || hasOwn(TypedArrayConstructorsList, klass)
    || hasOwn(OptionalTypedArrayConstructorsList, klass);
};

var getTypedArrayConstructor = function (it) {
  var proto = getPrototypeOf(it);
  if (!isObject(proto)) return;
  var state = getInternalState(proto);
  return (state && hasOwn(state, TYPED_ARRAY_CONSTRUCTOR)) ? state[TYPED_ARRAY_CONSTRUCTOR] : getTypedArrayConstructor(proto);
};

var isTypedArray = function (it) {
  if (!isObject(it)) return false;
  var klass = classof(it);
  return hasOwn(TypedArrayConstructorsList, klass)
    || hasOwn(OptionalTypedArrayConstructorsList, klass);
};

var aTypedArray = function (it) {
  if (isTypedArray(it)) return it;
  throw new TypeError('Target is not a typed array');
};

var aTypedArrayConstructor = function (C) {
  if (isCallable(C) && (!setPrototypeOf || isPrototypeOf(TypedArray, C))) return C;
  throw new TypeError(tryToString(C) + ' is not a typed array constructor');
};

var exportTypedArrayMethod = function (KEY, property, forced, options) {
  if (!DESCRIPTORS) return;
  if (forced) for (var ARRAY in TypedArrayConstructorsList) {
    var TypedArrayConstructor = globalThis[ARRAY];
    if (TypedArrayConstructor && hasOwn(TypedArrayConstructor.prototype, KEY)) try {
      delete TypedArrayConstructor.prototype[KEY];
    } catch (error) {
      // old WebKit bug - some methods are non-configurable
      try {
        TypedArrayConstructor.prototype[KEY] = property;
      } catch (error2) { /* empty */ }
    }
  }
  if (!TypedArrayPrototype[KEY] || forced) {
    defineBuiltIn(TypedArrayPrototype, KEY, forced ? property
      : NATIVE_ARRAY_BUFFER_VIEWS && Int8ArrayPrototype[KEY] || property, options);
  }
};

var exportTypedArrayStaticMethod = function (KEY, property, forced) {
  var ARRAY, TypedArrayConstructor;
  if (!DESCRIPTORS) return;
  if (setPrototypeOf) {
    if (forced) for (ARRAY in TypedArrayConstructorsList) {
      TypedArrayConstructor = globalThis[ARRAY];
      if (TypedArrayConstructor && hasOwn(TypedArrayConstructor, KEY)) try {
        delete TypedArrayConstructor[KEY];
      } catch (error) { /* empty */ }
    }
    if (!TypedArray[KEY] || forced) {
      // V8 ~ Chrome 49-50 `%TypedArray%` methods are non-writable non-configurable
      try {
        return defineBuiltIn(TypedArray, KEY, forced ? property : NATIVE_ARRAY_BUFFER_VIEWS && TypedArray[KEY] || property);
      } catch (error) { /* empty */ }
    } else return;
  }
  for (ARRAY in TypedArrayConstructorsList) {
    TypedArrayConstructor = globalThis[ARRAY];
    if (TypedArrayConstructor && (!TypedArrayConstructor[KEY] || forced)) {
      defineBuiltIn(TypedArrayConstructor, KEY, property);
    }
  }
};

for (NAME in TypedArrayConstructorsList) {
  Constructor = globalThis[NAME];
  Prototype = Constructor && Constructor.prototype;
  if (Prototype) enforceInternalState(Prototype)[TYPED_ARRAY_CONSTRUCTOR] = Constructor;
  else NATIVE_ARRAY_BUFFER_VIEWS = false;
}

for (NAME in OptionalTypedArrayConstructorsList) {
  Constructor = globalThis[NAME];
  Prototype = Constructor && Constructor.prototype;
  if (Prototype) enforceInternalState(Prototype)[TYPED_ARRAY_CONSTRUCTOR] = Constructor;
}

// WebKit bug - typed arrays constructors prototype is Object.prototype
if (!NATIVE_ARRAY_BUFFER_VIEWS || !isCallable(TypedArray) || TypedArray === Function.prototype) {
  // eslint-disable-next-line no-shadow -- safe
  TypedArray = function TypedArray() {
    throw new TypeError('Incorrect invocation');
  };
  if (NATIVE_ARRAY_BUFFER_VIEWS) for (NAME in TypedArrayConstructorsList) {
    if (globalThis[NAME]) setPrototypeOf(globalThis[NAME], TypedArray);
  }
}

if (!NATIVE_ARRAY_BUFFER_VIEWS || !TypedArrayPrototype || TypedArrayPrototype === ObjectPrototype) {
  TypedArrayPrototype = TypedArray.prototype;
  if (NATIVE_ARRAY_BUFFER_VIEWS) for (NAME in TypedArrayConstructorsList) {
    if (globalThis[NAME]) setPrototypeOf(globalThis[NAME].prototype, TypedArrayPrototype);
  }
}

// WebKit bug - one more object in Uint8ClampedArray prototype chain
if (NATIVE_ARRAY_BUFFER_VIEWS && getPrototypeOf(Uint8ClampedArrayPrototype) !== TypedArrayPrototype) {
  setPrototypeOf(Uint8ClampedArrayPrototype, TypedArrayPrototype);
}

if (DESCRIPTORS && !hasOwn(TypedArrayPrototype, TO_STRING_TAG)) {
  TYPED_ARRAY_TAG_REQUIRED = true;
  defineBuiltInAccessor(TypedArrayPrototype, TO_STRING_TAG, {
    configurable: true,
    get: function () {
      return isObject(this) ? this[TYPED_ARRAY_TAG] : undefined;
    }
  });
  for (NAME in TypedArrayConstructorsList) if (globalThis[NAME]) {
    createNonEnumerableProperty(globalThis[NAME].prototype, TYPED_ARRAY_TAG, NAME);
  }
}

module.exports = {
  NATIVE_ARRAY_BUFFER_VIEWS: NATIVE_ARRAY_BUFFER_VIEWS,
  TYPED_ARRAY_TAG: TYPED_ARRAY_TAG_REQUIRED && TYPED_ARRAY_TAG,
  aTypedArray: aTypedArray,
  aTypedArrayConstructor: aTypedArrayConstructor,
  exportTypedArrayMethod: exportTypedArrayMethod,
  exportTypedArrayStaticMethod: exportTypedArrayStaticMethod,
  getTypedArrayConstructor: getTypedArrayConstructor,
  isView: isView,
  isTypedArray: isTypedArray,
  TypedArray: TypedArray,
  TypedArrayPrototype: TypedArrayPrototype
};


/***/ }),
/* 294 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// eslint-disable-next-line es/no-typed-arrays -- safe
module.exports = typeof ArrayBuffer != 'undefined' && typeof DataView != 'undefined';


/***/ }),
/* 295 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ArrayBufferViewCore = __webpack_require__(293);
var $findLast = __webpack_require__(113).findLast;

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// `%TypedArray%.prototype.findLast` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.findlast
exportTypedArrayMethod('findLast', function findLast(predicate /* , thisArg */) {
  return $findLast(aTypedArray(this), predicate, arguments.length > 1 ? arguments[1] : undefined);
});


/***/ }),
/* 296 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ArrayBufferViewCore = __webpack_require__(293);
var $findLastIndex = __webpack_require__(113).findLastIndex;

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// `%TypedArray%.prototype.findLastIndex` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.findlastindex
exportTypedArrayMethod('findLastIndex', function findLastIndex(predicate /* , thisArg */) {
  return $findLastIndex(aTypedArray(this), predicate, arguments.length > 1 ? arguments[1] : undefined);
});


/***/ }),
/* 297 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);
var uncurryThisAccessor = __webpack_require__(78);
var ArrayBufferViewCore = __webpack_require__(293);
var classof = __webpack_require__(90);
var wellKnownSymbol = __webpack_require__(12);
var notDetached = __webpack_require__(152);
var isBigIntArray = __webpack_require__(298);
var lengthOfArrayLike = __webpack_require__(70);
var toPositiveInteger = __webpack_require__(177);
var toObject = __webpack_require__(46);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var defineProperty = __webpack_require__(24).f;
var fails = __webpack_require__(8);
var IS_NODE = __webpack_require__(148);
var V8 = __webpack_require__(19);

var NATIVE_ARRAY_BUFFER_VIEWS = ArrayBufferViewCore.NATIVE_ARRAY_BUFFER_VIEWS;
var TypedArrayPrototype = ArrayBufferViewCore.TypedArrayPrototype;
var aTypedArray = ArrayBufferViewCore.aTypedArray;
var isTypedArray = ArrayBufferViewCore.isTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

var ceil = Math.ceil;
var max = Math.max;
var min = Math.min;
var process = IS_NODE && globalThis.process;
var structuredClone = globalThis.structuredClone;
var RangeError = globalThis.RangeError;
var TypeError = globalThis.TypeError;
var ArrayBuffer = globalThis.ArrayBuffer;
var SharedArrayBuffer = globalThis.SharedArrayBuffer;
var Int8Array = globalThis.Int8Array;
var Uint8Array = globalThis.Uint8Array;
var Uint8ClampedArray = globalThis.Uint8ClampedArray;
var Uint16Array = globalThis.Uint16Array;
var Uint32Array = globalThis.Uint32Array;
var Float32Array = globalThis.Float32Array;
var Float64Array = globalThis.Float64Array;
var isView = ArrayBuffer && ArrayBuffer.isView;
var Int8ArrayPrototype = Int8Array && Int8Array.prototype;
var $set = Int8ArrayPrototype && Int8ArrayPrototype.set;

// Own properties can shadow the native getters.
var nativeBuffer = uncurryThisAccessor(TypedArrayPrototype, 'buffer', 'get');
var nativeLength = uncurryThisAccessor(TypedArrayPrototype, 'length', 'get');
var getBuffer = nativeBuffer || function (view) { return view.buffer; };
var getLength = nativeLength || function (view) { return view.length; };
var getByteLength = uncurryThisAccessor(TypedArrayPrototype, 'byteLength', 'get') || function (view) { return view.byteLength; };
var getByteOffset = uncurryThisAccessor(TypedArrayPrototype, 'byteOffset', 'get') || function (view) { return view.byteOffset; };

// the limit of a temporary copy of overlapping elements, in bytes
var MAX_CHUNK_SIZE = 0x10000;

var GENERIC_SET = !fails(function () {
  // NodeJS 0.11.4 and 0.11.5 can hang on views of the same buffer, even in the overlap test below.
  if (process && process.versions && /^0\.11\.[45]$/.test(process.versions.node)) return true;
  var array = new Uint8ClampedArray(2);
  call($set, array, { length: 1, 0: 3 }, 1);
  return array[1] !== 3;
});

// https://issues.chromium.org/issues/42201283 and other
var TO_OBJECT_BUG = GENERIC_SET && NATIVE_ARRAY_BUFFER_VIEWS && fails(function () {
  var array = new Int8Array(2);
  array.set(1);
  array.set('2', 1);
  return array[0] !== 0 || array[1] !== 2;
});

// Firefox 41-53: the native method accepts detached views. V8 6.7+ already rejects them.
var CHECK_DETACHED = TO_OBJECT_BUG && (!V8 || V8 < 67);

// Old JSC has type-specific setters and may crash on .buffer access.
var float32Set, float64Set;
if (!GENERIC_SET && !IS_NODE && NATIVE_ARRAY_BUFFER_VIEWS && !nativeLength) {
  float32Set = Float32Array.prototype.set;
  float64Set = Float64Array.prototype.set;
}
var OWN_SET = float32Set && float64Set && float32Set !== $set && float64Set !== $set;

// Rhino 1.9 canonicalizes NaNs. Old JSC must also preserve the overlapping source.
var BAD_FLOAT_COPY = (OWN_SET || GENERIC_SET && NATIVE_ARRAY_BUFFER_VIEWS && isView) && fails(function () {
  var buffer = new ArrayBuffer(12);
  var words = new Uint32Array(buffer);
  var floats = new Float32Array(buffer);
  if (OWN_SET) {
    var descriptor = getOwnPropertyDescriptor(floats, 'length');
    if (!descriptor || descriptor.writable || descriptor.configurable || descriptor.value !== 3) return true;
  }
  words[0] = 0x7FDF0033;
  words[1] = 1;
  call(OWN_SET ? float32Set : $set, floats, new Float32Array(buffer, 0, 2), 1);
  return words[1] !== 0x7FDF0033 || words[2] !== 1;
});
var AVOID_BUFFER = OWN_SET && !BAD_FLOAT_COPY;
var NAN_BITS_BUG = GENERIC_SET && BAD_FLOAT_COPY;
var getTag = NAN_BITS_BUG && uncurryThisAccessor(TypedArrayPrototype, wellKnownSymbol('toStringTag'), 'get');

var corruptsOverlap = function (target, source) {
  source[2] = 1;
  call($set, target, source, 1);
  return target[3] !== 1;
};

// WebKit < 15.4: https://bugs.webkit.org/show_bug.cgi?id=233905
var OVERLAP_BUG = GENERIC_SET && isView && fails(function () {
  var buffer = new ArrayBuffer(4);
  return corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3));
});
// V8 ~ Chrome 92+: https://issues.chromium.org/issues/592152487
// JavaScriptCore: https://bugs.webkit.org/show_bug.cgi?id=333763
var COPY_BUG = OVERLAP_BUG || GENERIC_SET && SharedArrayBuffer && fails(function () {
  var buffer = new SharedArrayBuffer(8);
  if (corruptsOverlap(new Int8Array(buffer), new Uint8Array(buffer, 0, 3))) return true;
  // V8 also corrupts copies between fixed and length-tracking views of the same type.
  if (SharedArrayBuffer.prototype.grow) {
    var growable = new SharedArrayBuffer(4, { maxByteLength: 8 });
    if (corruptsOverlap(new Int8Array(growable), new Int8Array(growable, 0, 3))) return true;
  }
  // JavaScriptCore without structuredClone is WebKit < 15.4, already covered by the check above.
  if (!structuredClone) return false;
  var other = call(structuredClone, globalThis, buffer);
  new Uint8Array(other)[7] = 1;
  // JavaScriptCore misses overlap between different wrappers of the same shared data.
  // WebKit versions where structuredClone copies the shared data have this bug as well.
  return !new Uint8Array(buffer)[7] || corruptsOverlap(new Uint16Array(buffer), new Uint8Array(other, 0, 3));
});

// V8 < 6.2 reads shadowed properties on views of different types.
// Earlier versions also read the target length for other sources.
var VIEW_PROPERTIES_BUG = GENERIC_SET && NATIVE_ARRAY_BUFFER_VIEWS && !!nativeBuffer && fails(function () {
  var buffer = new ArrayBuffer(1);
  var target = new Int8Array(buffer);
  var source = defineProperty(new Uint8Array(buffer), 'BYTES_PER_ELEMENT', {
    get: function () { throw new TypeError('BYTES_PER_ELEMENT'); }
  });
  call($set, target, source);
});

var freshView = function (view, Constructor) {
  return new Constructor(getBuffer(view), getByteOffset(view), getLength(view));
};

var isShared = function (buffer) {
  return !(ArrayBuffer && buffer instanceof ArrayBuffer) && classof(buffer) === 'SharedArrayBuffer';
};

// Elements of the same size are copied from the end by chunks, like memmove.
// A chunk that is not larger than the gap between the views does not overlap its destination.
var copyFromEnd = function (target, Source, buffer, start, count, offset, gap) {
  var size = Source.BYTES_PER_ELEMENT;
  var chunk = max(gap, MAX_CHUNK_SIZE / size);
  var tempLength = min(count, chunk);
  var temp = chunk > gap && new Source(tempLength);
  var part, view;
  while (count) {
    part = min(count, chunk);
    count -= part;
    view = new Source(buffer, start + count * size, part);
    if (temp) {
      // only the last part can be shorter than the others
      if (part < tempLength) temp = new Source(part);
      call($set, temp, view);
      view = temp;
    }
    call($set, target, view, offset + count);
  }
};

var setWithoutCorruption = function (target, src, offset) {
  var sourceBuffer, targetBuffer;
  // isView is faster than a tag check but also accepts DataView, which the getters reject.
  if (NATIVE_ARRAY_BUFFER_VIEWS && isView(src) && isView(target)) try {
    sourceBuffer = getBuffer(src);
    targetBuffer = getBuffer(target);
  } catch (error) { /* empty */ }
  if (NAN_BITS_BUG && targetBuffer) {
    var getType = getTag || classof;
    var type = getType(src);
    if ((type === 'Float32Array' || type === 'Float64Array') && type === getType(target)) {
      // Let the native method copy the bytes without converting NaNs to numbers.
      offset = toPositiveInteger(offset) * (type === 'Float32Array' ? 4 : 8);
      target = new Uint8Array(targetBuffer, getByteOffset(target), getByteLength(target));
      src = new Uint8Array(sourceBuffer, getByteOffset(src), getByteLength(src));
    }
  }
  // Distinct SharedArrayBuffer objects can refer to the same memory.
  if (targetBuffer && (OVERLAP_BUG && sourceBuffer === targetBuffer
    || !(sourceBuffer instanceof ArrayBuffer) && !(targetBuffer instanceof ArrayBuffer))) {
    offset = toPositiveInteger(offset);
    var count = getLength(src);
    var targetLength = getLength(target);
    var size = getByteLength(src) / count;
    var targetSize = getByteLength(target) / targetLength;
    var delta = targetSize - size;
    var start = getByteOffset(src);
    var dest = getByteOffset(target) + offset * targetSize;
    var shift = dest - start;
    // A forward copy is wrong only when it writes over source elements that are not read yet.
    // The native method rejects mixed Number and BigInt views before allocating a copy.
    if (count <= targetLength - offset && start < dest + count * targetSize && dest < start + count * size
      && (shift + delta > 0 || shift + (count - 1) * delta > 0) && typeof src[0] === typeof target[0]) {
      var Source = getTypedArrayConstructor(target) && getTypedArrayConstructor(src);
      // The source length is fixed before copying, even if another agent grows its buffer.
      if (Source) {
        if (!delta) return copyFromEnd(target, Source, sourceBuffer, start, count, offset, shift / size);
        var copy = new Source(count);
        call($set, copy, new Source(sourceBuffer, start, count));
        src = copy;
      }
    }
  }
  call($set, target, src, offset);
};

var checkDetached = function (target, src) {
  if (!getLength(target)) notDetached(getBuffer(target));
  // The native length getter rejects DataView.
  if (nativeLength && isView && isView(src)) {
    var sourceLength;
    try { sourceLength = nativeLength(src); } catch (error) { /* empty */ }
    if (sourceLength === 0) notDetached(getBuffer(src));
  }
};

// `%TypedArray%.prototype.set` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.set
exportTypedArrayMethod('set', GENERIC_SET ? function set(arrayLike /* , offset */) {
  var offset = arguments.length > 1 ? arguments[1] : undefined;
  var target = this;
  var src = arrayLike;
  if (TO_OBJECT_BUG) {
    aTypedArray(target);
    offset = toPositiveInteger(offset);
    if (CHECK_DETACHED) checkDetached(target, src);
    src = toObject(src);
  }
  if (VIEW_PROPERTIES_BUG && isView(target)) {
    var TargetConstructor = getTypedArrayConstructor(target);
    var SourceConstructor = isView(src) && getTypedArrayConstructor(src);
    if (TargetConstructor !== SourceConstructor) {
      target = freshView(target, TargetConstructor);
      if (SourceConstructor) src = freshView(src, SourceConstructor);
    }
  }
  return COPY_BUG || NAN_BITS_BUG ? setWithoutCorruption(target, src, offset) : call($set, target, src, offset);
} : function set(arrayLike /* , offset */) {
  var target = aTypedArray(this);
  var offset = toPositiveInteger(arguments.length > 1 ? arguments[1] : undefined);
  var length = getLength(target);
  if (!length) notDetached(getBuffer(target));
  var src = toObject(arrayLike);
  var sourceIsTypedArray = isTypedArray(src);
  var len = sourceIsTypedArray ? getLength(src) : lengthOfArrayLike(src);
  if (sourceIsTypedArray && !len) notDetached(getBuffer(src));
  var index = 0;
  if (len + offset > length) throw new RangeError('Wrong length');
  if (sourceIsTypedArray) {
    if (isBigIntArray(src) !== isBigIntArray(target)) throw new TypeError('Incompatible typed arrays');
    if (!len) return;
    var type = AVOID_BUFFER && classof(src);
    if (type === 'Float32Array' && classof(target) === type) return call(float32Set, target, src, offset);
    if (type === 'Float64Array' && classof(target) === type) return call(float64Set, target, src, offset);
    var buffer = !AVOID_BUFFER && getBuffer(src);
    var targetBuffer = !AVOID_BUFFER && getBuffer(target);
    var bytes = getByteLength(src) / len;
    var targetBytes = getByteLength(target) / length;
    var from = getByteOffset(src);
    var to = getByteOffset(target) + offset * targetBytes;
    // Copy the bytes of same-type elements to preserve their bit representation.
    if (!AVOID_BUFFER && bytes > 1 && Uint8Array && classof(src) === classof(target)) {
      len *= bytes;
      src = new Uint8Array(buffer, from, len);
      target = new Uint8Array(targetBuffer, to, len);
      offset = 0;
    }
    if (len > 1 && (AVOID_BUFFER || buffer === targetBuffer || isShared(buffer) && isShared(targetBuffer))) {
      // Copy backward where writes are ahead of reads, then forward elsewhere.
      // Round up the crossing point so the backward copy leaves unread bytes intact.
      var delta = targetBytes - bytes;
      var first = to - from + delta;
      var last = to - from + (len - 1) * delta;
      if (first > 0 || last > 0) {
        var start = first < 0 ? ceil((from - to) / delta) : 0;
        var end = last < 0 ? ceil((from - to) / delta) : len;
        if (start) len = start;
        else index = end;
        while (end > start) {
          end--;
          target[offset + end] = src[end];
        }
      }
    }
  }
  while (index < len) target[offset + index] = src[index++];
}, !GENERIC_SET || TO_OBJECT_BUG || COPY_BUG || NAN_BITS_BUG || VIEW_PROPERTIES_BUG);


/***/ }),
/* 298 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classof = __webpack_require__(90);

module.exports = function (it) {
  var klass = classof(it);
  return klass === 'BigInt64Array' || klass === 'BigUint64Array';
};


/***/ }),
/* 299 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(102);
var fails = __webpack_require__(8);
var aCallable = __webpack_require__(39);
var arraySlice = __webpack_require__(198);
var internalSort = __webpack_require__(300);
var ArrayBufferViewCore = __webpack_require__(293);
var FF = __webpack_require__(301);
var IE_OR_EDGE = __webpack_require__(302);
var V8 = __webpack_require__(19);
var WEBKIT = __webpack_require__(303);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var Uint16Array = globalThis.Uint16Array;
var Float16Array = globalThis.Float16Array;
var nativeSort = Uint16Array && uncurryThis(Uint16Array.prototype.sort);

// WebKit
var ACCEPT_INCORRECT_ARGUMENTS = !!nativeSort && !(fails(function () {
  nativeSort(new Uint16Array(2), null);
}) && fails(function () {
  nativeSort(new Uint16Array(2), {});
}));

var STABLE_SORT = !!nativeSort && !fails(function () {
  // feature detection can be too slow, so check engines versions
  if (V8) return V8 < 74;
  if (FF) return FF < 67;
  if (IE_OR_EDGE) return true;
  if (WEBKIT) return WEBKIT < 602;

  var array = new Uint16Array(516);
  var expected = Array(516);
  var index, mod;

  for (index = 0; index < 516; index++) {
    mod = index % 4;
    array[index] = 515 - index;
    expected[index] = index - 2 * mod + 3;
  }

  nativeSort(array, function (a, b) {
    return (a / 4 | 0) - (b / 4 | 0);
  });

  for (index = 0; index < 516; index++) {
    if (array[index] !== expected[index]) return true;
  }
});

// V8 12.4 - 13.4 with `Float16Array` enabled (Deno 1.43 - 2.2.4) sorts its values by bits without a comparator
var FLOAT16_SORT_BY_BITS = !!nativeSort && !!Float16Array && fails(function () {
  return nativeSort(new Float16Array([1, -1]))[0] !== -1;
});

var getSortCompare = function (comparefn) {
  return function (x, y) {
    if (comparefn !== undefined) return +comparefn(x, y) || 0;
    // eslint-disable-next-line no-self-compare -- NaN check
    if (y !== y) return x !== x ? 0 : -1;
    // eslint-disable-next-line no-self-compare -- NaN check
    if (x !== x) return 1;
    if (x === 0 && y === 0) return 1 / x > 0 ? (1 / y > 0 ? 0 : 1) : (1 / y > 0 ? -1 : 0);
    return x > y ? 1 : x < y ? -1 : 0;
  };
};

// `%TypedArray%.prototype.sort` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.sort
exportTypedArrayMethod('sort', function sort(comparefn) {
  if (comparefn !== undefined) aCallable(comparefn);
  if (STABLE_SORT && !FLOAT16_SORT_BY_BITS) return nativeSort(this, comparefn);

  var array = aTypedArray(this);
  var list = internalSort(arraySlice(array), getSortCompare(comparefn));
  for (var index = 0; index < list.length; index++) array[index] = list[index];
  return array;
}, !STABLE_SORT || ACCEPT_INCORRECT_ARGUMENTS || FLOAT16_SORT_BY_BITS);


/***/ }),
/* 300 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var arraySlice = __webpack_require__(198);

var floor = Math.floor;

// Keep increments out of subscripting to avoid a Safari 5.1 DFG JIT bug.
var sortRange = function (array, comparefn, buffer, start, end) {
  var length = end - start;
  var i, j, element, middle;
  if (length < 8) {
    // insertion sort
    for (i = start + 1; i < end; i++) {
      element = array[i];
      j = i;
      while (j > start && comparefn(array[j - 1], element) > 0) {
        array[j] = array[j - 1];
        j--;
      }
      if (j !== i) array[j] = element;
    }
  } else {
    // merge sort
    length = floor(length / 2);
    middle = start + length;
    sortRange(array, comparefn, buffer, start, middle);
    sortRange(array, comparefn, buffer, middle, end);

    // Only the left half needs a copy. Once it is exhausted the rest is already in place.
    for (i = 0; i < length; i++) buffer[i] = array[start + i];
    i = 0;
    j = middle;
    while (i < length) {
      if (j === end || comparefn(buffer[i], array[j]) <= 0) {
        array[start] = buffer[i];
        i++;
      } else {
        array[start] = array[j];
        j++;
      }
      start++;
    }
  }
};

// Both the private list and the reusable buffer must have own elements before the first comparison.
module.exports = function (array, comparefn) {
  var length = array.length;
  var buffer = length < 8 ? undefined : arraySlice(array, 0, floor(length / 2));
  sortRange(array, comparefn, buffer, 0, length);
  return array;
};


/***/ }),
/* 301 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var userAgent = __webpack_require__(20);

var firefox = userAgent.match(/firefox\/(\d+)/i);

module.exports = !!firefox && +firefox[1];


/***/ }),
/* 302 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var UA = __webpack_require__(20);

module.exports = /MSIE|Trident/.test(UA);


/***/ }),
/* 303 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var userAgent = __webpack_require__(20);

var webkit = !/Ladybird\//.test(userAgent) && userAgent.match(/AppleWebKit\/(\d+)\./);

module.exports = !!webkit && +webkit[1];


/***/ }),
/* 304 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var lengthOfArrayLike = __webpack_require__(70);
var ArrayBufferViewCore = __webpack_require__(293);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;

// `%TypedArray%.prototype.toReversed` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.toreversed
exportTypedArrayMethod('toReversed', function toReversed() {
  var O = aTypedArray(this);
  var len = lengthOfArrayLike(O);
  var A = new (getTypedArrayConstructor(O))(len);
  var k = 0;
  for (; k < len; k++) A[k] = O[len - k - 1];
  return A;
});


/***/ }),
/* 305 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var ArrayBufferViewCore = __webpack_require__(293);
var uncurryThis = __webpack_require__(6);
var aCallable = __webpack_require__(39);
var arrayFromConstructorAndList = __webpack_require__(306);
var fails = __webpack_require__(8);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var sort = uncurryThis(ArrayBufferViewCore.TypedArrayPrototype.sort);
var Float16Array = globalThis.Float16Array;

// V8 12.4 - 13.4 with `Float16Array` enabled (Deno 1.43 - 2.2.4) sorts its values by bits without a comparator
var FLOAT16_SORT_BY_BITS = !!Float16Array && fails(function () {
  return new Float16Array([1, -1]).toSorted()[0] !== -1;
});

// `%TypedArray%.prototype.toSorted` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.tosorted
exportTypedArrayMethod('toSorted', function toSorted(compareFn) {
  if (compareFn !== undefined) aCallable(compareFn);
  var O = aTypedArray(this);
  var A = arrayFromConstructorAndList(getTypedArrayConstructor(O), O);
  return sort(A, compareFn);
}, FLOAT16_SORT_BY_BITS);


/***/ }),
/* 306 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var lengthOfArrayLike = __webpack_require__(70);

module.exports = function (Constructor, list, $length) {
  var index = 0;
  var length = arguments.length > 2 ? $length : lengthOfArrayLike(list);
  var result = new Constructor(length);
  while (length > index) result[index] = list[index++];
  return result;
};


/***/ }),
/* 307 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var ArrayBufferViewCore = __webpack_require__(293);
var isBigIntArray = __webpack_require__(298);
var lengthOfArrayLike = __webpack_require__(70);
var toIntegerOrInfinity = __webpack_require__(68);
var toBigInt = __webpack_require__(308);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

var $RangeError = RangeError;
var BigInt64Array = globalThis.BigInt64Array;

var PROPER_ORDER = function () {
  try {
    // eslint-disable-next-line no-throw-literal, es/no-typed-arrays, es/no-array-prototype-with -- required for testing
    new Int8Array(1)['with'](2, { valueOf: function () { throw 8; } });
  } catch (error) {
    // some early implementations, like WebKit, does not follow the final semantic
    // https://github.com/tc39/proposal-change-array-by-copy/pull/86
    return error === 8;
  }
}();

var THROW_ON_VALID_ARGUMENTS = PROPER_ORDER && function () {
  try {
    // Bug in WebKit. It should truncate a negative fractional index to zero, but instead throws an error
    // eslint-disable-next-line es/no-typed-arrays, es/no-array-prototype-with -- required for testing
    new Int8Array(1)['with'](-0.5, 1);
    // Bug in Rhino 1.9. It converts the value with ToNumber instead of ToBigInt on BigInt arrays
    // https://github.com/mozilla/rhino/pull/2467
    // eslint-disable-next-line es/no-bigint -- required for testing
    if (BigInt64Array) new BigInt64Array(1)['with'](0, BigInt(1));
  } catch (error) {
    return true;
  }
}();

// `%TypedArray%.prototype.with` method
// https://tc39.es/ecma262/#sec-%typedarray%.prototype.with
exportTypedArrayMethod('with', { 'with': function (index, value) {
  var O = aTypedArray(this);
  var len = lengthOfArrayLike(O);
  var relativeIndex = toIntegerOrInfinity(index);
  var actualIndex = relativeIndex < 0 ? len + relativeIndex : relativeIndex;
  var numericValue = isBigIntArray(O) ? toBigInt(value) : +value;
  if (actualIndex >= len || actualIndex < 0) throw new $RangeError('Incorrect index');
  var A = new (getTypedArrayConstructor(O))(len);
  var k = 0;
  for (; k < len; k++) A[k] = k === actualIndex ? numericValue : O[k];
  return A;
} }['with'], !PROPER_ORDER || THROW_ON_VALID_ARGUMENTS);


/***/ }),
/* 308 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toPrimitive = __webpack_require__(33);

var $TypeError = TypeError;

// `ToBigInt` abstract operation
// https://tc39.es/ecma262/#sec-tobigint
module.exports = function (argument) {
  var prim = toPrimitive(argument, 'number');
  if (typeof prim == 'number') throw new $TypeError("Can't convert number to bigint");
  // eslint-disable-next-line es/no-bigint -- safe
  return BigInt(prim);
};


/***/ }),
/* 309 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var arrayFromConstructorAndList = __webpack_require__(306);
var $fromBase64 = __webpack_require__(310);

var Uint8Array = globalThis.Uint8Array;

var INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS = !Uint8Array || !Uint8Array.fromBase64 || !function () {
  // Webkit not throw an error on odd length string
  try {
    Uint8Array.fromBase64('a');
    return;
  } catch (error) { /* empty */ }
  try {
    Uint8Array.fromBase64('', null);
  } catch (error) {
    return true;
  }
}();

// `Uint8Array.fromBase64` method
// https://tc39.es/ecma262/#sec-uint8array.frombase64
if (Uint8Array) $({ target: 'Uint8Array', stat: true, forced: INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS }, {
  fromBase64: function fromBase64(string /* , options */) {
    var result = $fromBase64(string, arguments.length > 1 ? arguments[1] : undefined);
    return arrayFromConstructorAndList(Uint8Array, result.bytes);
  }
});


/***/ }),
/* 310 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var anObjectOrUndefined = __webpack_require__(200);
var aString = __webpack_require__(255);
var hasOwn = __webpack_require__(5);
var base64Map = __webpack_require__(311);
var getAlphabetOption = __webpack_require__(312);
var checkedLength = __webpack_require__(313);

var base64Alphabet = base64Map.c2i;
var base64UrlAlphabet = base64Map.c2iUrl;

var SyntaxError = globalThis.SyntaxError;
var TypeError = globalThis.TypeError;
var $Array = globalThis.Array;
var at = uncurryThis(''.charAt);
var floor = Math.floor;

var skipAsciiWhitespace = function (string, index) {
  var length = string.length;
  for (;index < length; index++) {
    var chr = at(string, index);
    if (chr !== ' ' && chr !== '\t' && chr !== '\n' && chr !== '\f' && chr !== '\r') break;
  } return index;
};

var decodeBase64Chunk = function (chunk, alphabet, throwOnExtraBits) {
  var chunkLength = chunk.length;

  if (chunkLength < 4) {
    chunk += chunkLength === 2 ? 'AA' : 'A';
  }

  var triplet = (alphabet[at(chunk, 0)] << 18)
    + (alphabet[at(chunk, 1)] << 12)
    + (alphabet[at(chunk, 2)] << 6)
    + alphabet[at(chunk, 3)];

  var chunkBytes = [
    (triplet >> 16) & 255,
    (triplet >> 8) & 255,
    triplet & 255
  ];

  if (chunkLength === 2) {
    if (throwOnExtraBits && chunkBytes[1] !== 0) {
      throw new SyntaxError('Extra bits');
    }
    return [chunkBytes[0]];
  }

  if (chunkLength === 3) {
    if (throwOnExtraBits && chunkBytes[2] !== 0) {
      throw new SyntaxError('Extra bits');
    }
    return [chunkBytes[0], chunkBytes[1]];
  }

  return chunkBytes;
};

var writeBytes = function (bytes, elements, written) {
  var elementsLength = elements.length;
  for (var index = 0; index < elementsLength; index++) {
    bytes[written + index] = elements[index];
  }
  return written + elementsLength;
};

/* eslint-disable max-statements, max-depth -- TODO */
module.exports = function (string, options, into) {
  aString(string);
  anObjectOrUndefined(options);
  var alphabet = getAlphabetOption(options) === 'base64' ? base64Alphabet : base64UrlAlphabet;
  var lastChunkHandling = options ? options.lastChunkHandling : undefined;

  if (lastChunkHandling === undefined) lastChunkHandling = 'loose';

  if (lastChunkHandling !== 'loose' && lastChunkHandling !== 'strict' && lastChunkHandling !== 'stop-before-partial') {
    throw new TypeError('Incorrect `lastChunkHandling` option');
  }

  var maxLength = into ? checkedLength(into) : 0x1FFFFFFFFFFFFF;
  var stringLength = string.length;
  var bytes = into || $Array(floor(stringLength * 3 / 4));
  var written = 0;
  var read = 0;
  var chunk = '';
  var index = 0;

  if (maxLength) while (true) {
    index = skipAsciiWhitespace(string, index);
    if (index === stringLength) {
      if (chunk.length > 0) {
        if (lastChunkHandling === 'stop-before-partial') {
          break;
        }
        if (lastChunkHandling === 'loose') {
          if (chunk.length === 1) {
            throw new SyntaxError('Malformed padding: exactly one additional character');
          }
          written = writeBytes(bytes, decodeBase64Chunk(chunk, alphabet, false), written);
        } else {
          throw new SyntaxError('Missing padding');
        }
      }
      read = stringLength;
      break;
    }
    var chr = at(string, index);
    ++index;
    if (chr === '=') {
      if (chunk.length < 2) {
        throw new SyntaxError('Padding is too early');
      }
      index = skipAsciiWhitespace(string, index);
      if (chunk.length === 2) {
        if (index === stringLength) {
          if (lastChunkHandling === 'stop-before-partial') {
            break;
          }
          throw new SyntaxError('Malformed padding: only one =');
        }
        if (at(string, index) === '=') {
          ++index;
          index = skipAsciiWhitespace(string, index);
        }
      }
      if (index < stringLength) {
        throw new SyntaxError('Unexpected character after padding');
      }
      written = writeBytes(bytes, decodeBase64Chunk(chunk, alphabet, lastChunkHandling === 'strict'), written);
      read = stringLength;
      break;
    }
    if (!hasOwn(alphabet, chr)) {
      throw new SyntaxError('Unexpected character');
    }
    var remainingBytes = maxLength - written;
    if (remainingBytes === 1 && chunk.length === 2 || remainingBytes === 2 && chunk.length === 3) {
      // special case: we can fit exactly the number of bytes currently represented by chunk, so we were just checking for `=`
      break;
    }

    chunk += chr;
    if (chunk.length === 4) {
      written = writeBytes(bytes, decodeBase64Chunk(chunk, alphabet, false), written);
      chunk = '';
      read = index;
      if (written === maxLength) {
        break;
      }
    }
  }
  if (!into) bytes.length = written;
  return { bytes: bytes, read: read, written: written };
};


/***/ }),
/* 311 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var commonAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
var base64Alphabet = commonAlphabet + '+/';
var base64UrlAlphabet = commonAlphabet + '-_';

var inverse = function (characters) {
  // TODO: use `Object.create(null)` in `core-js@4`
  var result = {};
  var index = 0;
  for (; index < 64; index++) result[characters.charAt(index)] = index;
  return result;
};

module.exports = {
  i2c: base64Alphabet,
  c2i: inverse(base64Alphabet),
  i2cUrl: base64UrlAlphabet,
  c2iUrl: inverse(base64UrlAlphabet)
};


/***/ }),
/* 312 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $TypeError = TypeError;

module.exports = function (options) {
  var alphabet = options && options.alphabet;
  if (alphabet === undefined || alphabet === 'base64' || alphabet === 'base64url') return alphabet || 'base64';
  throw new $TypeError('Incorrect `alphabet` option');
};


/***/ }),
/* 313 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var getPrototypeOf = __webpack_require__(94);
var uncurryThisAccessor = __webpack_require__(78);
var notDetached = __webpack_require__(152);

var Uint8Array = globalThis.Uint8Array;
var prototype = Uint8Array && Uint8Array.prototype;
var getLength = prototype && (uncurryThisAccessor(getPrototypeOf(prototype), 'length', 'get')
  || uncurryThisAccessor(prototype, 'length', 'get'));

// Read the length after processing options, which can detach or resize the buffer.
module.exports = function (view) {
  if (!getLength) {
    notDetached(view.buffer);
    return view.length;
  }
  var length = getLength(view);
  if (!length) notDetached(view.buffer);
  return length;
};


/***/ }),
/* 314 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var aString = __webpack_require__(255);
var $fromHex = __webpack_require__(315);

// `Uint8Array.fromHex` method
// https://tc39.es/ecma262/#sec-uint8array.fromhex
if (globalThis.Uint8Array) $({ target: 'Uint8Array', stat: true }, {
  fromHex: function fromHex(string) {
    return $fromHex(aString(string)).bytes;
  }
});


/***/ }),
/* 315 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var hexDigitToInt = __webpack_require__(316);

var Uint8Array = globalThis.Uint8Array;
var SyntaxError = globalThis.SyntaxError;
var min = Math.min;
var charCodeAt = uncurryThis(''.charCodeAt);

module.exports = function (string, into, length) {
  var stringLength = string.length;
  if (stringLength % 2 !== 0) throw new SyntaxError('String should be an even number of characters');
  var maxLength = into ? min(length, stringLength / 2) : stringLength / 2;
  var bytes = into || new Uint8Array(maxLength);
  var read = 0;
  for (var written = 0; written < maxLength; written++) {
    var high = hexDigitToInt(charCodeAt(string, read++));
    var low = hexDigitToInt(charCodeAt(string, read++));
    if (high < 0 || low < 0) throw new SyntaxError('String should only contain hex characters');
    bytes[written] = high * 16 + low;
  }
  return { bytes: bytes, read: read };
};


/***/ }),
/* 316 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// The numeric value of an ASCII hex digit, or -1 for any other character code.
module.exports = function (code) {
  if (code >= 0x30 && code <= 0x39) return code - 0x30;
  if (code >= 0x41 && code <= 0x46) return code - 0x41 + 10;
  if (code >= 0x61 && code <= 0x66) return code - 0x61 + 10;
  return -1;
};


/***/ }),
/* 317 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var $fromBase64 = __webpack_require__(310);
var anUint8Array = __webpack_require__(318);

var Uint8Array = globalThis.Uint8Array;

var INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS = !Uint8Array || !Uint8Array.prototype.setFromBase64 || !function () {
  // https://issues.chromium.org/issues/454630441
  // https://github.com/simdutf/simdutf/pull/825
  try {
    // eslint-disable-next-line es/no-resizable-and-growable-arraybuffers -- required for testing
    var rab = new ArrayBuffer(4, { maxByteLength: 8 });
    var view = new Uint8Array(rab);
    var result = view.setFromBase64('Zm9v\n');
    if (result.read !== 5 || result.written !== 3) return;
    // V8 and JavaScriptCore read past the last chunk that fits.
    // https://github.com/tc39/test262/pull/4605
    // https://groups.google.com/g/v8-dev/c/sMEwyJ9GtY0
    // https://github.com/WebKit/WebKit/blob/52cfc989e4a5cf1cc63da6d72b65d16946f821f5/JSTests/test262/expectations.yaml#L55-L57
    var full = new Uint8Array(3);
    if (full.setFromBase64('Zm9v\n').read !== 4 || full.setFromBase64('Zm9v#').read !== 4) return;
    if (view.setFromBase64('Zm9vAAA', { lastChunkHandling: 'strict' }).read !== 4) return;
  } catch (error) {
    return;
  }
  var target = new Uint8Array([255, 255, 255, 255, 255]);
  try {
    target.setFromBase64('', null);
    return;
  } catch (error) { /* empty */ }
  // Webkit not throw an error on odd length string
  try {
    target.setFromBase64('a');
    return;
  } catch (error) { /* empty */ }
  try {
    target.setFromBase64('MjYyZg===');
  } catch (error) {
    return target[0] === 50 && target[1] === 54 && target[2] === 50 && target[3] === 255 && target[4] === 255;
  }
}();

// `Uint8Array.prototype.setFromBase64` method
// https://tc39.es/ecma262/#sec-uint8array.prototype.setfrombase64
if (Uint8Array) $({ target: 'Uint8Array', proto: true, forced: INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS }, {
  setFromBase64: function setFromBase64(string /* , options */) {
    anUint8Array(this);

    var result = $fromBase64(string, arguments.length > 1 ? arguments[1] : undefined, this);

    return { read: result.read, written: result.written };
  }
});


/***/ }),
/* 318 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classof = __webpack_require__(90);

var $TypeError = TypeError;

// Perform ? RequireInternalSlot(argument, [[TypedArrayName]])
// If argument.[[TypedArrayName]] is not "Uint8Array", throw a TypeError exception
module.exports = function (argument) {
  if (classof(argument) === 'Uint8Array') return argument;
  throw new $TypeError('Incompatible receiver, Uint8Array required');
};


/***/ }),
/* 319 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var aString = __webpack_require__(255);
var anUint8Array = __webpack_require__(318);
var checkedLength = __webpack_require__(313);
var $fromHex = __webpack_require__(315);

// Should not throw an error on length-tracking views over ResizableArrayBuffer
// https://issues.chromium.org/issues/454630441
var throwsOnLengthTrackingView = function () {
  try {
    // eslint-disable-next-line es/no-resizable-and-growable-arraybuffers -- required for testing
    var rab = new ArrayBuffer(16, { maxByteLength: 1024 });
    // eslint-disable-next-line es/no-uint8array-prototype-setfromhex, es/no-typed-arrays -- required for testing
    new Uint8Array(rab).setFromHex('cafed00d');
  } catch (error) {
    return true;
  }
};

// `Uint8Array.prototype.setFromHex` method
// https://tc39.es/ecma262/#sec-uint8array.prototype.setfromhex
if (globalThis.Uint8Array) $({ target: 'Uint8Array', proto: true, forced: throwsOnLengthTrackingView() }, {
  setFromHex: function setFromHex(string) {
    anUint8Array(this);
    aString(string);
    var read = $fromHex(string, this, checkedLength(this)).read;
    return { read: read, written: read / 2 };
  }
});


/***/ }),
/* 320 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable no-useless-assignment -- false positive for [index++] syntax */
var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var anObjectOrUndefined = __webpack_require__(200);
var anUint8Array = __webpack_require__(318);
var checkedLength = __webpack_require__(313);
var base64Map = __webpack_require__(311);
var getAlphabetOption = __webpack_require__(312);

var base64Alphabet = base64Map.i2c;
var base64UrlAlphabet = base64Map.i2cUrl;
var $floor = Math.floor;
var $ceil = Math.ceil;

var charAt = uncurryThis(''.charAt);

var Uint8Array = globalThis.Uint8Array;
var $Array = globalThis.Array;
var join = uncurryThis([].join);

var INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS = !Uint8Array || !Uint8Array.prototype.toBase64 || !function () {
  // https://issues.chromium.org/issues/454630441
  try {
    // eslint-disable-next-line es/no-resizable-and-growable-arraybuffers -- required for testing
    var rab = new ArrayBuffer(1, { maxByteLength: 2 });
    if (new Uint8Array(rab).toBase64() !== 'AA==') return;
  } catch (error) {
    return;
  }
  try {
    var target = new Uint8Array();
    target.toBase64(null);
  } catch (error) {
    return true;
  }
}();

// `Uint8Array.prototype.toBase64` method
// https://tc39.es/ecma262/#sec-uint8array.prototype.tobase64
if (Uint8Array) $({ target: 'Uint8Array', proto: true, forced: INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS }, {
  toBase64: function toBase64(/* options */) {
    var array = anUint8Array(this);
    var options = arguments.length ? anObjectOrUndefined(arguments[0]) : undefined;
    var alphabet = getAlphabetOption(options) === 'base64' ? base64Alphabet : base64UrlAlphabet;
    var omitPadding = !!options && !!options.omitPadding;
    var length = checkedLength(array);
    var i = 0;
    var result = $Array(omitPadding ? $floor(length / 3) * 4 + (length % 3 ? length % 3 + 1 : 0) : $ceil(length / 3) * 4);
    var written = 0;
    var triplet;

    var at = function (shift) {
      return charAt(alphabet, (triplet >> (6 * shift)) & 63);
    };

    for (; i + 2 < length; i += 3) {
      triplet = (array[i] << 16) + (array[i + 1] << 8) + array[i + 2];
      result[written++] = at(3);
      result[written++] = at(2);
      result[written++] = at(1);
      result[written++] = at(0);
    }
    if (i + 2 === length) {
      triplet = (array[i] << 16) + (array[i + 1] << 8);
      result[written++] = at(3);
      result[written++] = at(2);
      result[written++] = at(1);
      if (!omitPadding) result[written++] = '=';
    } else if (i + 1 === length) {
      triplet = array[i] << 16;
      result[written++] = at(3);
      result[written++] = at(2);
      if (!omitPadding) {
        result[written++] = '=';
        result[written++] = '=';
      }
    }

    return join(result, '');
  }
});


/***/ }),
/* 321 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var anUint8Array = __webpack_require__(318);
var checkedLength = __webpack_require__(313);

var numberToString = uncurryThis(1.1.toString);
var join = uncurryThis([].join);
var $Array = Array;

var Uint8Array = globalThis.Uint8Array;

var INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS = !Uint8Array || !Uint8Array.prototype.toHex || !(function () {
  try {
    // https://issues.chromium.org/issues/454630441
    // eslint-disable-next-line es/no-resizable-and-growable-arraybuffers -- required for testing
    var rab = new ArrayBuffer(1, { maxByteLength: 2 });
    var target = new Uint8Array([255, 255, 255, 255, 255, 255, 255, 255]);
    return target.toHex() === 'ffffffffffffffff' && new Uint8Array(rab).toHex() === '00';
  } catch (error) {
    return false;
  }
})();

// `Uint8Array.prototype.toHex` method
// https://tc39.es/ecma262/#sec-uint8array.prototype.tohex
if (Uint8Array) $({ target: 'Uint8Array', proto: true, forced: INCORRECT_BEHAVIOR_OR_DOESNT_EXISTS }, {
  toHex: function toHex() {
    anUint8Array(this);
    var length = checkedLength(this);
    var result = $Array(length);
    for (var i = 0; i < length; i++) {
      var hex = numberToString(this[i], 16);
      result[i] = hex.length === 1 ? '0' + hex : hex;
    }
    return join(result, '');
  }
});


/***/ }),
/* 322 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var WeakMapHelpers = __webpack_require__(323);
var IS_PURE = __webpack_require__(15);

var get = WeakMapHelpers.get;
var has = WeakMapHelpers.has;
var set = WeakMapHelpers.set;

// `WeakMap.prototype.getOrInsert` method
// https://tc39.es/ecma262/#sec-weakmap.prototype.getorinsert
$({ target: 'WeakMap', proto: true, real: true, forced: IS_PURE }, {
  getOrInsert: function getOrInsert(key, value) {
    if (has(this, key)) return get(this, key);
    set(this, key, value);
    return value;
  }
});


/***/ }),
/* 323 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

// eslint-disable-next-line es/no-weak-map -- safe
var WeakMapPrototype = WeakMap.prototype;

module.exports = {
  // eslint-disable-next-line es/no-weak-map -- safe
  WeakMap: WeakMap,
  set: uncurryThis(WeakMapPrototype.set),
  get: uncurryThis(WeakMapPrototype.get),
  has: uncurryThis(WeakMapPrototype.has),
  remove: uncurryThis(WeakMapPrototype['delete'])
};


/***/ }),
/* 324 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var aWeakMap = __webpack_require__(325);
var aWeakKey = __webpack_require__(326);
var WeakMapHelpers = __webpack_require__(323);
var IS_PURE = __webpack_require__(15);

var get = WeakMapHelpers.get;
var has = WeakMapHelpers.has;
var set = WeakMapHelpers.set;

var FORCED = IS_PURE || !function () {
  try {
    // eslint-disable-next-line es/no-weak-map, no-throw-literal -- testing
    if (WeakMap.prototype.getOrInsertComputed) new WeakMap().getOrInsertComputed(1, function () { throw 1; });
  } catch (error) {
    // FF144 Nightly - Beta 3 bug
    // https://bugzilla.mozilla.org/show_bug.cgi?id=1988369
    return error instanceof TypeError;
  }
}();

// `WeakMap.prototype.getOrInsertComputed` method
// https://tc39.es/ecma262/#sec-weakmap.prototype.getorinsertcomputed
$({ target: 'WeakMap', proto: true, real: true, forced: FORCED }, {
  getOrInsertComputed: function getOrInsertComputed(key, callbackfn) {
    if (!IS_PURE) aWeakMap(this);
    aWeakKey(key);
    aCallable(callbackfn);
    if (has(this, key)) return get(this, key);
    var value = callbackfn(key);
    set(this, key, value);
    return value;
  }
});


/***/ }),
/* 325 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var has = __webpack_require__(323).has;

// Perform ? RequireInternalSlot(M, [[WeakMapData]])
module.exports = function (it) {
  has(it);
  return it;
};


/***/ }),
/* 326 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var WeakMapHelpers = __webpack_require__(323);

var weakmap = new WeakMapHelpers.WeakMap();
var set = WeakMapHelpers.set;
var remove = WeakMapHelpers.remove;

module.exports = function (key) {
  set(weakmap, key, 1);
  remove(weakmap, key);
  return key;
};


/***/ }),
/* 327 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $filterReject = __webpack_require__(328).filterReject;
var addToUnscopables = __webpack_require__(111);

// `Array.prototype.filterReject` method
// https://github.com/tc39/proposal-array-filtering
$({ target: 'Array', proto: true, forced: true }, {
  filterReject: function filterReject(callbackfn /* , thisArg */) {
    return $filterReject(this, callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  }
});

addToUnscopables('filterReject');


/***/ }),
/* 328 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var hasIndex = __webpack_require__(66);
var bind = __webpack_require__(101);
var IndexedObject = __webpack_require__(47);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var arraySpeciesCreate = __webpack_require__(120);
var createProperty = __webpack_require__(123);

// `Array.prototype.{ forEach, map, filter, some, every, find, findIndex, filterReject }` methods implementation
var createMethod = function (TYPE) {
  var IS_MAP = TYPE === 1;
  var IS_FILTER = TYPE === 2;
  var IS_SOME = TYPE === 3;
  var IS_EVERY = TYPE === 4;
  var IS_FIND_INDEX = TYPE === 6;
  var IS_FILTER_REJECT = TYPE === 7;
  var NO_HOLES = TYPE === 5 || IS_FIND_INDEX;
  return function ($this, callbackfn, that) {
    var O = toObject($this);
    var self = IndexedObject(O);
    var length = lengthOfArrayLike(self);
    var boundFunction = bind(callbackfn, that);
    var index = 0;
    var resIndex = 0;
    var target = IS_MAP ? arraySpeciesCreate($this, length) : IS_FILTER || IS_FILTER_REJECT ? arraySpeciesCreate($this, 0) : undefined;
    var value, result;
    for (;length > index; index++) if (NO_HOLES || hasIndex(self, index)) {
      value = self[index];
      result = boundFunction(value, index, O);
      if (TYPE) {
        if (IS_MAP) createProperty(target, index, result);    // map
        else if (result) switch (TYPE) {
          case 3: return true;                                // some
          case 5: return value;                               // find
          case 6: return index;                               // findIndex
          case 2: createProperty(target, resIndex++, value);  // filter
        } else switch (TYPE) {
          case 4: return false;                               // every
          case 7: createProperty(target, resIndex++, value);  // filterReject
        }
      }
    }
    return IS_FIND_INDEX ? -1 : IS_SOME || IS_EVERY ? IS_EVERY : target;
  };
};

module.exports = {
  // `Array.prototype.forEach` method
  // https://tc39.es/ecma262/#sec-array.prototype.foreach
  forEach: createMethod(0),
  // `Array.prototype.map` method
  // https://tc39.es/ecma262/#sec-array.prototype.map
  map: createMethod(1),
  // `Array.prototype.filter` method
  // https://tc39.es/ecma262/#sec-array.prototype.filter
  filter: createMethod(2),
  // `Array.prototype.some` method
  // https://tc39.es/ecma262/#sec-array.prototype.some
  some: createMethod(3),
  // `Array.prototype.every` method
  // https://tc39.es/ecma262/#sec-array.prototype.every
  every: createMethod(4),
  // `Array.prototype.find` method
  // https://tc39.es/ecma262/#sec-array.prototype.find
  find: createMethod(5),
  // `Array.prototype.findIndex` method
  // https://tc39.es/ecma262/#sec-array.prototype.findindex
  findIndex: createMethod(6),
  // `Array.prototype.filterReject` method
  // https://github.com/tc39/proposal-array-filtering
  filterReject: createMethod(7)
};


/***/ }),
/* 329 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $group = __webpack_require__(330);
var addToUnscopables = __webpack_require__(111);

// `Array.prototype.group` method
// https://github.com/tc39/proposal-array-grouping
$({ target: 'Array', proto: true }, {
  group: function group(callbackfn /* , thisArg */) {
    var thisArg = arguments.length > 1 ? arguments[1] : undefined;
    return $group(this, callbackfn, thisArg);
  }
});

addToUnscopables('group');


/***/ }),
/* 330 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var bind = __webpack_require__(101);
var uncurryThis = __webpack_require__(6);
var IndexedObject = __webpack_require__(47);
var toObject = __webpack_require__(46);
var toPropertyKey = __webpack_require__(32);
var lengthOfArrayLike = __webpack_require__(70);
var objectCreate = __webpack_require__(96);
var createProperty = __webpack_require__(123);
var arrayFromConstructorAndList = __webpack_require__(306);

var $Array = Array;
var push = uncurryThis([].push);

module.exports = function ($this, callbackfn, that, specificConstructor) {
  var O = toObject($this);
  var self = IndexedObject(O);
  var boundFunction = bind(callbackfn, that);
  var target = objectCreate(null);
  var length = lengthOfArrayLike(self);
  var index = 0;
  var Constructor, key, value;
  for (;length > index; index++) {
    value = self[index];
    key = toPropertyKey(boundFunction(value, index, O));
    // in some IE versions, `hasOwnProperty` returns incorrect result on integer keys
    // but since it's a `null` prototype object, we can safely use `in`
    if (key in target) push(target[key], value);
    else createProperty(target, key, [value]);
  }
  // TODO: Remove this block from `core-js@4`
  if (specificConstructor) {
    Constructor = specificConstructor(O);
    if (Constructor !== $Array) {
      for (key in target) target[key] = arrayFromConstructorAndList(Constructor, target[key]);
    }
  } return target;
};


/***/ }),
/* 331 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var $group = __webpack_require__(330);
var arrayMethodIsStrict = __webpack_require__(332);
var addToUnscopables = __webpack_require__(111);

// `Array.prototype.groupBy` method
// https://github.com/tc39/proposal-array-grouping
// https://bugs.webkit.org/show_bug.cgi?id=236541
$({ target: 'Array', proto: true, forced: !arrayMethodIsStrict('groupBy') }, {
  groupBy: function groupBy(callbackfn /* , thisArg */) {
    var thisArg = arguments.length > 1 ? arguments[1] : undefined;
    return $group(this, callbackfn, thisArg);
  }
});

addToUnscopables('groupBy');


/***/ }),
/* 332 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var fails = __webpack_require__(8);

module.exports = function (METHOD_NAME, argument) {
  var method = [][METHOD_NAME];
  return !!method && fails(function () {
    // eslint-disable-next-line no-useless-call -- required for testing
    method.call(null, argument || function () { return 1; }, 1);
  });
};


/***/ }),
/* 333 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var arrayMethodIsStrict = __webpack_require__(332);
var addToUnscopables = __webpack_require__(111);
var $groupToMap = __webpack_require__(334);
var IS_PURE = __webpack_require__(15);

// `Array.prototype.groupByToMap` method
// https://github.com/tc39/proposal-array-grouping
// https://bugs.webkit.org/show_bug.cgi?id=236541
$({ target: 'Array', proto: true, name: 'groupToMap', forced: IS_PURE || !arrayMethodIsStrict('groupByToMap') }, {
  groupByToMap: $groupToMap
});

addToUnscopables('groupByToMap');


/***/ }),
/* 334 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var bind = __webpack_require__(101);
var uncurryThis = __webpack_require__(6);
var IndexedObject = __webpack_require__(47);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var MapHelpers = __webpack_require__(216);

var Map = MapHelpers.Map;
var mapGet = MapHelpers.get;
var mapHas = MapHelpers.has;
var mapSet = MapHelpers.set;
var push = uncurryThis([].push);

// `Array.prototype.groupToMap` method
// https://github.com/tc39/proposal-array-grouping
module.exports = function groupToMap(callbackfn /* , thisArg */) {
  var O = toObject(this);
  var self = IndexedObject(O);
  var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  var map = new Map();
  var length = lengthOfArrayLike(self);
  var index = 0;
  var key, value;
  for (;length > index; index++) {
    value = self[index];
    key = boundFunction(value, index, O);
    if (mapHas(map, key)) push(mapGet(map, key), value);
    else mapSet(map, key, [value]);
  } return map;
};


/***/ }),
/* 335 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var addToUnscopables = __webpack_require__(111);
var $groupToMap = __webpack_require__(334);
var IS_PURE = __webpack_require__(15);

// `Array.prototype.groupToMap` method
// https://github.com/tc39/proposal-array-grouping
$({ target: 'Array', proto: true, forced: IS_PURE }, {
  groupToMap: $groupToMap
});

addToUnscopables('groupToMap');


/***/ }),
/* 336 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isArray = __webpack_require__(117);

// eslint-disable-next-line es/no-object-isfrozen -- safe
var isFrozen = Object.isFrozen;

var isFrozenStringArray = function (array, allowUndefined) {
  if (!isFrozen || !isArray(array) || !isFrozen(array)) return false;
  var index = 0;
  var length = array.length;
  var element;
  while (index < length) {
    element = array[index++];
    if (!(typeof element == 'string' || (allowUndefined && element === undefined))) {
      return false;
    }
  } return length !== 0;
};

// `Array.isTemplateObject` method
// https://github.com/tc39/proposal-array-is-template-object
$({ target: 'Array', stat: true, sham: true, forced: true }, {
  isTemplateObject: function isTemplateObject(value) {
    if (!isFrozenStringArray(value, true)) return false;
    var raw = value.raw;
    return isFrozenStringArray(raw, false) && raw.length === value.length;
  }
});


/***/ }),
/* 337 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var DESCRIPTORS = __webpack_require__(25);
var addToUnscopables = __webpack_require__(111);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var defineBuiltInAccessor = __webpack_require__(142);

// `Array.prototype.lastIndex` getter
// https://github.com/tc39/proposal-array-last
if (DESCRIPTORS) {
  defineBuiltInAccessor(Array.prototype, 'lastIndex', {
    configurable: true,
    get: function lastIndex() {
      var O = toObject(this);
      var len = lengthOfArrayLike(O);
      return len === 0 ? 0 : len - 1;
    }
  });

  addToUnscopables('lastIndex');
}


/***/ }),
/* 338 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var DESCRIPTORS = __webpack_require__(25);
var addToUnscopables = __webpack_require__(111);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var defineBuiltInAccessor = __webpack_require__(142);

// `Array.prototype.lastItem` accessor
// https://github.com/tc39/proposal-array-last
if (DESCRIPTORS) {
  defineBuiltInAccessor(Array.prototype, 'lastItem', {
    configurable: true,
    get: function lastItem() {
      var O = toObject(this);
      var len = lengthOfArrayLike(O);
      return len === 0 ? undefined : O[len - 1];
    },
    set: function lastItem(value) {
      var O = toObject(this);
      var len = lengthOfArrayLike(O);
      return O[len === 0 ? 0 : len - 1] = value;
    }
  });

  addToUnscopables('lastItem');
}


/***/ }),
/* 339 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var addToUnscopables = __webpack_require__(111);
var uniqueBy = __webpack_require__(340);

// `Array.prototype.uniqueBy` method
// https://github.com/tc39/proposal-array-unique
$({ target: 'Array', proto: true, forced: true }, {
  uniqueBy: uniqueBy
});

addToUnscopables('uniqueBy');


/***/ }),
/* 340 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aCallable = __webpack_require__(39);
var isNullOrUndefined = __webpack_require__(10);
var lengthOfArrayLike = __webpack_require__(70);
var toObject = __webpack_require__(46);
var createProperty = __webpack_require__(123);
var MapHelpers = __webpack_require__(216);
var iterate = __webpack_require__(341);

var Map = MapHelpers.Map;
var mapHas = MapHelpers.has;
var mapSet = MapHelpers.set;

// `Array.prototype.uniqueBy` method
// https://github.com/tc39/proposal-array-unique
module.exports = function uniqueBy(resolver) {
  var that = toObject(this);
  var length = lengthOfArrayLike(that);
  var result = [];
  var map = new Map();
  var resolverFunction = !isNullOrUndefined(resolver) ? aCallable(resolver) : function (value) {
    return value;
  };
  var index, item, key;
  for (index = 0; index < length; index++) {
    item = that[index];
    key = resolverFunction(item);
    if (!mapHas(map, key)) mapSet(map, key, item);
  }
  index = 0;
  iterate(map, function (value) {
    createProperty(result, index++, value);
  });
  return result;
};


/***/ }),
/* 341 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var iterateSimple = __webpack_require__(268);
var MapHelpers = __webpack_require__(216);

var Map = MapHelpers.Map;
var MapPrototype = MapHelpers.proto;
var forEach = uncurryThis(MapPrototype.forEach);
var entries = uncurryThis(MapPrototype.entries);
var next = entries(new Map()).next;

module.exports = function (map, fn, interruptible) {
  return interruptible ? iterateSimple({ iterator: entries(map), next: next }, function (entry) {
    return fn(entry[1], entry[0]);
  }) : forEach(map, fn);
};


/***/ }),
/* 342 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anInstance = __webpack_require__(158);
var getPrototypeOf = __webpack_require__(94);
var createNonEnumerableProperty = __webpack_require__(51);
var hasOwn = __webpack_require__(5);
var wellKnownSymbol = __webpack_require__(12);
var AsyncIteratorPrototype = __webpack_require__(248);
var IS_PURE = __webpack_require__(15);

var TO_STRING_TAG = wellKnownSymbol('toStringTag');

var $TypeError = TypeError;

var AsyncIteratorConstructor = function AsyncIterator() {
  anInstance(this, AsyncIteratorPrototype);
  if (getPrototypeOf(this) === AsyncIteratorPrototype) throw new $TypeError('Abstract class AsyncIterator not directly constructable');
};

AsyncIteratorConstructor.prototype = AsyncIteratorPrototype;

if (!hasOwn(AsyncIteratorPrototype, TO_STRING_TAG)) {
  createNonEnumerableProperty(AsyncIteratorPrototype, TO_STRING_TAG, 'Async Iterator');
}

if (IS_PURE || !hasOwn(AsyncIteratorPrototype, 'constructor') || AsyncIteratorPrototype.constructor === Object) {
  createNonEnumerableProperty(AsyncIteratorPrototype, 'constructor', AsyncIteratorConstructor);
}

// `AsyncIterator` constructor
// https://github.com/tc39/proposal-async-iterator-helpers
$({ global: true, constructor: true, forced: IS_PURE }, {
  AsyncIterator: AsyncIteratorConstructor
});


/***/ }),
/* 343 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var indexed = __webpack_require__(344);

// `AsyncIterator.prototype.asIndexedPairs` method
// https://github.com/tc39/proposal-iterator-helpers
$({ target: 'AsyncIterator', name: 'indexed', proto: true, real: true, forced: true }, {
  asIndexedPairs: indexed
});


/***/ }),
/* 344 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var map = __webpack_require__(345);

var callback = function (value, counter) {
  return [counter, value];
};

// `AsyncIterator.prototype.indexed` method
// https://github.com/tc39/proposal-iterator-helpers
module.exports = function indexed() {
  return call(map, this, callback);
};


/***/ }),
/* 345 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var getIteratorDirect = __webpack_require__(169);
var createAsyncIteratorProxy = __webpack_require__(346);
var createIterResultObject = __webpack_require__(166);
var closeAsyncIteration = __webpack_require__(250);

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var iterator = state.iterator;
  var mapper = state.mapper;

  return new Promise(function (resolve, reject) {
    var doneAndReject = function (error) {
      state.done = true;
      reject(error);
    };

    var ifAbruptCloseAsyncIterator = function (error) {
      closeAsyncIteration(iterator, doneAndReject, error, doneAndReject);
    };

    try {
      Promise.resolve(anObject(call(state.next, iterator))).then(function (step) {
        try {
          if (anObject(step).done) {
            state.done = true;
            resolve(createIterResultObject(undefined, true));
          } else {
            var value = step.value;
            try {
              var result = mapper(value, state.counter++);

              var handler = function (mapped) {
                resolve(createIterResultObject(mapped, false));
              };

              if (isObject(result)) Promise.resolve(result).then(handler, ifAbruptCloseAsyncIterator);
              else handler(result);
            } catch (error2) { ifAbruptCloseAsyncIterator(error2); }
          }
        } catch (error) { doneAndReject(error); }
      }, doneAndReject);
    } catch (error) { doneAndReject(error); }
  });
});

// `AsyncIterator.prototype.map` method
// https://github.com/tc39/proposal-async-iterator-helpers
module.exports = function map(mapper) {
  anObject(this);
  aCallable(mapper);
  return new AsyncIteratorProxy(getIteratorDirect(this), {
    mapper: mapper
  });
};


/***/ }),
/* 346 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var perform = __webpack_require__(237);
var anObject = __webpack_require__(31);
var create = __webpack_require__(96);
var defineBuiltIns = __webpack_require__(159);
var setToStringTag = __webpack_require__(165);
var InternalStateModule = __webpack_require__(56);
var getBuiltIn = __webpack_require__(36);
var getMethod = __webpack_require__(38);
var AsyncIteratorPrototype = __webpack_require__(248);
var createIterResultObject = __webpack_require__(166);
var cleanupState = __webpack_require__(168);

var Promise = getBuiltIn('Promise');

var ASYNC_ITERATOR_HELPER = 'AsyncIteratorHelper';
var WRAP_FOR_VALID_ASYNC_ITERATOR = 'WrapForValidAsyncIterator';
var setInternalState = InternalStateModule.set;

var createAsyncIteratorProxyPrototype = function (IS_ITERATOR) {
  var IS_GENERATOR = !IS_ITERATOR;
  var getInternalState = InternalStateModule.getterFor(IS_ITERATOR ? WRAP_FOR_VALID_ASYNC_ITERATOR : ASYNC_ITERATOR_HELPER);

  var getStateOrEarlyExit = function (that) {
    var stateCompletion = perform(function () {
      return getInternalState(that);
    });

    var stateError = stateCompletion.error;
    var state = stateCompletion.value;

    if (stateError || (IS_GENERATOR && state.done)) {
      return { exit: true, value: stateError ? Promise.reject(state) : Promise.resolve(createIterResultObject(undefined, true)) };
    } return { exit: false, value: state };
  };

  return defineBuiltIns(create(AsyncIteratorPrototype), {
    next: function next() {
      var stateCompletion = getStateOrEarlyExit(this);
      var state = stateCompletion.value;
      if (stateCompletion.exit) return state;
      var handlerCompletion = perform(function () {
        return anObject(state.nextHandler(Promise));
      });
      var handlerError = handlerCompletion.error;
      var value = handlerCompletion.value;
      if (handlerError) {
        state.done = true;
        if (IS_GENERATOR) cleanupState(state);
        return Promise.reject(value);
      }
      return IS_GENERATOR ? Promise.resolve(value).then(function (result) {
        if (state.done) cleanupState(state);
        return result;
      }, function (error) {
        cleanupState(state);
        throw error;
      }) : Promise.resolve(value);
    },
    'return': function () {
      var stateCompletion = getStateOrEarlyExit(this);
      var state = stateCompletion.value;
      if (stateCompletion.exit) return state;
      state.done = true;
      var iterator = state.iterator;
      var inner = state.inner;
      if (IS_GENERATOR) cleanupState(state);
      var returnMethod, result;
      var closeOuterIterator = function () {
        var completion = perform(function () {
          return getMethod(iterator, 'return');
        });
        returnMethod = result = completion.value;
        if (completion.error) return Promise.reject(result);
        if (returnMethod === undefined) return Promise.resolve(createIterResultObject(undefined, true));
        completion = perform(function () {
          return call(returnMethod, iterator);
        });
        result = completion.value;
        if (completion.error) return Promise.reject(result);
        return IS_ITERATOR ? Promise.resolve(result) : Promise.resolve(result).then(function (resolved) {
          anObject(resolved);
          return createIterResultObject(undefined, true);
        });
      };

      var closeAndReject = function (error) {
        return closeOuterIterator().then(function () {
          throw error;
        }, function () {
          throw error;
        });
      };

      if (inner) {
        var innerIterator = inner.iterator;
        var innerReturn;
        var completion = perform(function () {
          innerReturn = getMethod(innerIterator, 'return');
          if (innerReturn !== undefined) return call(innerReturn, innerIterator);
        });
        if (completion.error) return closeAndReject(completion.value);
        if (innerReturn !== undefined) {
          return Promise.resolve(completion.value).then(function (innerResult) {
            try {
              anObject(innerResult);
            } catch (error) {
              return closeAndReject(error);
            }
            return closeOuterIterator();
          }, closeAndReject);
        }
      }

      return closeOuterIterator();
    }
  });
};

var WrapForValidAsyncIteratorPrototype = createAsyncIteratorProxyPrototype(true);
var AsyncIteratorHelperPrototype = createAsyncIteratorProxyPrototype(false);

setToStringTag(AsyncIteratorHelperPrototype, 'Async Iterator Helper', true);

module.exports = function (nextHandler, IS_ITERATOR) {
  var AsyncIteratorProxy = function AsyncIterator(record, state) {
    if (state) {
      state.iterator = record.iterator;
      state.next = record.next;
    } else state = record;
    state.type = IS_ITERATOR ? WRAP_FOR_VALID_ASYNC_ITERATOR : ASYNC_ITERATOR_HELPER;
    state.nextHandler = nextHandler;
    state.counter = 0;
    state.done = false;
    setInternalState(this, state);
  };

  AsyncIteratorProxy.prototype = IS_ITERATOR ? WrapForValidAsyncIteratorPrototype : AsyncIteratorHelperPrototype;

  return AsyncIteratorProxy;
};


/***/ }),
/* 347 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var notANaN = __webpack_require__(176);
var toPositiveInteger = __webpack_require__(177);
var createAsyncIteratorProxy = __webpack_require__(346);
var createIterResultObject = __webpack_require__(166);

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;

  return new Promise(function (resolve, reject) {
    var doneAndReject = function (error) {
      state.done = true;
      reject(error);
    };

    var loop = function () {
      try {
        Promise.resolve(anObject(call(state.next, state.iterator))).then(function (step) {
          try {
            if (anObject(step).done) {
              state.done = true;
              resolve(createIterResultObject(undefined, true));
            } else if (state.remaining) {
              state.remaining--;
              loop();
            } else resolve(createIterResultObject(step.value, false));
          } catch (err) { doneAndReject(err); }
        }, doneAndReject);
      } catch (error) { doneAndReject(error); }
    };

    loop();
  });
});

// `AsyncIterator.prototype.drop` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  drop: function drop(limit) {
    anObject(this);
    var remaining = toPositiveInteger(notANaN(+limit));
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      remaining: remaining
    });
  }
});


/***/ }),
/* 348 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $every = __webpack_require__(249).every;

// `AsyncIterator.prototype.every` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  every: function every(predicate) {
    return $every(this, predicate);
  }
});


/***/ }),
/* 349 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var getIteratorDirect = __webpack_require__(169);
var createAsyncIteratorProxy = __webpack_require__(346);
var createIterResultObject = __webpack_require__(166);
var closeAsyncIteration = __webpack_require__(250);

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var iterator = state.iterator;
  var predicate = state.predicate;

  return new Promise(function (resolve, reject) {
    var doneAndReject = function (error) {
      state.done = true;
      reject(error);
    };

    var ifAbruptCloseAsyncIterator = function (error) {
      closeAsyncIteration(iterator, doneAndReject, error, doneAndReject);
    };

    var loop = function () {
      try {
        Promise.resolve(anObject(call(state.next, iterator))).then(function (step) {
          try {
            if (anObject(step).done) {
              state.done = true;
              resolve(createIterResultObject(undefined, true));
            } else {
              var value = step.value;
              try {
                var result = predicate(value, state.counter++);

                var handler = function (selected) {
                  selected ? resolve(createIterResultObject(value, false)) : loop();
                };

                if (isObject(result)) Promise.resolve(result).then(handler, ifAbruptCloseAsyncIterator);
                else handler(result);
              } catch (error3) { ifAbruptCloseAsyncIterator(error3); }
            }
          } catch (error2) { doneAndReject(error2); }
        }, doneAndReject);
      } catch (error) { doneAndReject(error); }
    };

    loop();
  });
});

// `AsyncIterator.prototype.filter` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  filter: function filter(predicate) {
    anObject(this);
    aCallable(predicate);
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      predicate: predicate
    });
  }
});


/***/ }),
/* 350 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $find = __webpack_require__(249).find;

// `AsyncIterator.prototype.find` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  find: function find(predicate) {
    return $find(this, predicate);
  }
});


/***/ }),
/* 351 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var getIteratorDirect = __webpack_require__(169);
var createAsyncIteratorProxy = __webpack_require__(346);
var createIterResultObject = __webpack_require__(166);
var getAsyncIteratorFlattenable = __webpack_require__(352);
var closeAsyncIteration = __webpack_require__(250);

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var iterator = state.iterator;
  var mapper = state.mapper;

  return new Promise(function (resolve, reject) {
    var doneAndReject = function (error) {
      state.done = true;
      reject(error);
    };

    var ifAbruptCloseAsyncIterator = function (error) {
      closeAsyncIteration(iterator, doneAndReject, error, doneAndReject);
    };

    var outerLoop = function () {
      try {
        Promise.resolve(anObject(call(state.next, iterator))).then(function (step) {
          try {
            if (anObject(step).done) {
              state.done = true;
              resolve(createIterResultObject(undefined, true));
            } else {
              var value = step.value;
              try {
                var result = mapper(value, state.counter++);

                var handler = function (mapped) {
                  try {
                    state.inner = getAsyncIteratorFlattenable(mapped);
                    innerLoop();
                  } catch (error4) { ifAbruptCloseAsyncIterator(error4); }
                };

                if (isObject(result)) Promise.resolve(result).then(handler, ifAbruptCloseAsyncIterator);
                else handler(result);
              } catch (error3) { ifAbruptCloseAsyncIterator(error3); }
            }
          } catch (error2) { doneAndReject(error2); }
        }, doneAndReject);
      } catch (error) { doneAndReject(error); }
    };

    var innerLoop = function () {
      var inner = state.inner;
      if (inner) {
        try {
          Promise.resolve(anObject(call(inner.next, inner.iterator))).then(function (result) {
            try {
              if (anObject(result).done) {
                state.inner = null;
                outerLoop();
              } else resolve(createIterResultObject(result.value, false));
            } catch (error1) { ifAbruptCloseAsyncIterator(error1); }
          }, ifAbruptCloseAsyncIterator);
        } catch (error) { ifAbruptCloseAsyncIterator(error); }
      } else outerLoop();
    };

    innerLoop();
  });
});

// `AsyncIterator.prototype.flatMap` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  flatMap: function flatMap(mapper) {
    anObject(this);
    aCallable(mapper);
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      mapper: mapper,
      inner: null
    });
  }
});


/***/ }),
/* 352 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var isCallable = __webpack_require__(29);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var getIteratorMethod = __webpack_require__(106);
var getMethod = __webpack_require__(38);
var wellKnownSymbol = __webpack_require__(12);
var AsyncFromSyncIterator = __webpack_require__(247);

var ASYNC_ITERATOR = wellKnownSymbol('asyncIterator');

module.exports = function (obj) {
  var object = anObject(obj);
  var alreadyAsync = true;
  var method = getMethod(object, ASYNC_ITERATOR);
  var iterator;
  if (!isCallable(method)) {
    method = getIteratorMethod(object);
    alreadyAsync = false;
  }
  if (method !== undefined) {
    iterator = call(method, object);
  } else {
    iterator = object;
    alreadyAsync = true;
  }
  anObject(iterator);
  return getIteratorDirect(alreadyAsync ? iterator : new AsyncFromSyncIterator(getIteratorDirect(iterator)));
};


/***/ }),
/* 353 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $forEach = __webpack_require__(249).forEach;

// `AsyncIterator.prototype.forEach` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  forEach: function forEach(fn) {
    return $forEach(this, fn);
  }
});


/***/ }),
/* 354 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var toObject = __webpack_require__(46);
var isPrototypeOf = __webpack_require__(37);
var getAsyncIteratorFlattenable = __webpack_require__(352);
var AsyncIteratorPrototype = __webpack_require__(248);
var WrapAsyncIterator = __webpack_require__(355);

// `AsyncIterator.from` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', stat: true, forced: true }, {
  from: function from(O) {
    var iteratorRecord = getAsyncIteratorFlattenable(typeof O == 'string' ? toObject(O) : O);
    return isPrototypeOf(AsyncIteratorPrototype, iteratorRecord.iterator)
      ? iteratorRecord.iterator
      : new WrapAsyncIterator(iteratorRecord);
  }
});


/***/ }),
/* 355 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var call = __webpack_require__(34);
var createAsyncIteratorProxy = __webpack_require__(346);

module.exports = createAsyncIteratorProxy(function () {
  return call(this.next, this.iterator);
}, true);


/***/ }),
/* 356 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var indexed = __webpack_require__(344);

// `AsyncIterator.prototype.indexed` method
// https://github.com/tc39/proposal-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  indexed: indexed
});


/***/ }),
/* 357 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var map = __webpack_require__(345);

// `AsyncIterator.prototype.map` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  map: map
});


/***/ }),
/* 358 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var getBuiltIn = __webpack_require__(36);
var getIteratorDirect = __webpack_require__(169);
var closeAsyncIteration = __webpack_require__(250);

var Promise = getBuiltIn('Promise');
var $TypeError = TypeError;

// `AsyncIterator.prototype.reduce` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  reduce: function reduce(reducer /* , initialValue */) {
    anObject(this);
    aCallable(reducer);
    var record = getIteratorDirect(this);
    var iterator = record.iterator;
    var next = record.next;
    var noInitial = arguments.length < 2;
    var accumulator = noInitial ? undefined : arguments[1];
    var counter = 0;

    return new Promise(function (resolve, reject) {
      var ifAbruptCloseAsyncIterator = function (error) {
        closeAsyncIteration(iterator, reject, error, reject);
      };

      var loop = function () {
        try {
          Promise.resolve(anObject(call(next, iterator))).then(function (step) {
            try {
              if (anObject(step).done) {
                noInitial ? reject(new $TypeError('Reduce of empty iterator with no initial value')) : resolve(accumulator);
              } else {
                var value = step.value;
                if (noInitial) {
                  noInitial = false;
                  accumulator = value;
                  counter++;
                  loop();
                } else try {
                  var result = reducer(accumulator, value, counter++);

                  var handler = function ($result) {
                    accumulator = $result;
                    loop();
                  };

                  if (isObject(result)) Promise.resolve(result).then(handler, ifAbruptCloseAsyncIterator);
                  else handler(result);
                } catch (error3) { ifAbruptCloseAsyncIterator(error3); }
              }
            } catch (error2) { reject(error2); }
          }, reject);
        } catch (error) { reject(error); }
      };

      loop();
    });
  }
});


/***/ }),
/* 359 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $some = __webpack_require__(249).some;

// `AsyncIterator.prototype.some` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  some: function some(predicate) {
    return $some(this, predicate);
  }
});


/***/ }),
/* 360 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var getIteratorDirect = __webpack_require__(169);
var getMethod = __webpack_require__(38);
var notANaN = __webpack_require__(176);
var toPositiveInteger = __webpack_require__(177);
var createAsyncIteratorProxy = __webpack_require__(346);
var createIterResultObject = __webpack_require__(166);

var AsyncIteratorProxy = createAsyncIteratorProxy(function (Promise) {
  var state = this;
  var iterator = state.iterator;
  var returnMethod;

  if (!state.remaining--) {
    var resultDone = createIterResultObject(undefined, true);
    state.done = true;
    returnMethod = getMethod(iterator, 'return');
    if (returnMethod !== undefined) {
      return Promise.resolve(call(returnMethod, iterator)).then(function (result) {
        anObject(result);
        return resultDone;
      });
    }
    return resultDone;
  } return Promise.resolve(call(state.next, iterator)).then(function (step) {
    if (anObject(step).done) {
      state.done = true;
      return createIterResultObject(undefined, true);
    } return createIterResultObject(step.value, false);
  }).then(null, function (error) {
    state.done = true;
    throw error;
  });
});

// `AsyncIterator.prototype.take` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  take: function take(limit) {
    anObject(this);
    var remaining = toPositiveInteger(notANaN(+limit));
    return new AsyncIteratorProxy(getIteratorDirect(this), {
      remaining: remaining
    });
  }
});


/***/ }),
/* 361 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $toArray = __webpack_require__(249).toArray;

// `AsyncIterator.prototype.toArray` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'AsyncIterator', proto: true, real: true, forced: true }, {
  toArray: function toArray() {
    return $toArray(this, undefined, []);
  }
});


/***/ }),
/* 362 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-bigint -- safe */
var $ = __webpack_require__(50);
var NumericRangeIterator = __webpack_require__(363);

// `BigInt.range` method
// https://github.com/tc39/proposal-iterator.range
// TODO: Remove from `core-js@4`
if (typeof BigInt == 'function') {
  $({ target: 'BigInt', stat: true, forced: true }, {
    range: function range(start, end, option) {
      return new NumericRangeIterator(start, end, option, 'bigint', BigInt(0), BigInt(1));
    }
  });
}


/***/ }),
/* 363 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://github.com/tc39/proposal-iterator.range
var InternalStateModule = __webpack_require__(56);
var createIteratorConstructor = __webpack_require__(364);
var createIterResultObject = __webpack_require__(166);
var isNullOrUndefined = __webpack_require__(10);
var isObject = __webpack_require__(28);
var defineBuiltInAccessor = __webpack_require__(142);
var DESCRIPTORS = __webpack_require__(25);

var INCORRECT_RANGE = 'Incorrect range arguments';
var NUMERIC_RANGE_ITERATOR = 'NumericRangeIterator';

var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(NUMERIC_RANGE_ITERATOR);

var $RangeError = RangeError;
var $TypeError = TypeError;

var $RangeIterator = createIteratorConstructor(function NumericRangeIterator(start, end, option, type, zero, one) {
  // eslint-disable-next-line no-self-compare -- NaN check
  if (start !== start || end !== end) {
    throw new $RangeError(INCORRECT_RANGE);
  }
  // TODO: Drop the first `typeof` check after removing legacy methods in `core-js@4`
  if (typeof start != type || (end !== Infinity && end !== -Infinity && typeof end != type)) {
    throw new $TypeError(INCORRECT_RANGE);
  }
  if (start === Infinity || start === -Infinity) {
    throw new $RangeError(INCORRECT_RANGE);
  }
  var ifIncrease = end > start;
  var inclusiveEnd = false;
  var step;
  if (isNullOrUndefined(option)) {
    step = undefined;
  } else if (isObject(option)) {
    step = option.step;
    inclusiveEnd = !!option.inclusive;
  } else if (typeof option == type) {
    step = option;
  } else {
    throw new $TypeError(INCORRECT_RANGE);
  }
  if (isNullOrUndefined(step)) {
    step = ifIncrease ? one : -one;
  }
  // eslint-disable-next-line no-self-compare -- NaN check
  if (step !== step) {
    throw new $RangeError(INCORRECT_RANGE);
  }
  if (typeof step != type) {
    throw new $TypeError(INCORRECT_RANGE);
  }
  if (step === Infinity || step === -Infinity || (step === zero && start !== end)) {
    throw new $RangeError(INCORRECT_RANGE);
  }
  // https://github.com/tc39/proposal-iterator.range/issues/83
  // eslint-disable-next-line unicorn/no-chained-comparison -- compare range and step directions
  var hitsEnd = start !== end && ifIncrease !== step > zero;
  setInternalState(this, {
    type: NUMERIC_RANGE_ITERATOR,
    start: start,
    end: end,
    step: step,
    inclusive: inclusiveEnd,
    hitsEnd: hitsEnd,
    currentCount: zero
  });
  if (!DESCRIPTORS) {
    this.start = start;
    this.end = end;
    this.step = step;
    this.inclusive = inclusiveEnd;
  }
}, NUMERIC_RANGE_ITERATOR, function next() {
  var state = getInternalState(this);
  if (state.hitsEnd) return createIterResultObject(undefined, true);
  var start = state.start;
  var end = state.end;
  var step = state.step;
  var currentCount = state.currentCount++;
  // Preserve -0 on the first iteration.
  var currentYieldingValue = currentCount ? start + (step * currentCount) : start;
  if (currentYieldingValue === end) state.hitsEnd = true;
  var inclusiveEnd = state.inclusive;
  var endCondition;
  if (end > start) {
    endCondition = end !== Infinity && (inclusiveEnd ? currentYieldingValue > end : currentYieldingValue >= end);
  } else {
    endCondition = end !== -Infinity && (inclusiveEnd ? end > currentYieldingValue : end >= currentYieldingValue);
  }
  if (endCondition) {
    state.hitsEnd = true;
    return createIterResultObject(undefined, true);
  } return createIterResultObject(currentYieldingValue, false);
}, false, NUMERIC_RANGE_ITERATOR);

var addGetter = function (key) {
  defineBuiltInAccessor($RangeIterator.prototype, key, {
    get: function () {
      return getInternalState(this)[key];
    },
    configurable: true,
    enumerable: false
  });
};

if (DESCRIPTORS) {
  addGetter('start');
  addGetter('end');
  addGetter('inclusive');
  addGetter('step');
}

module.exports = $RangeIterator;


/***/ }),
/* 364 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var IteratorPrototype = __webpack_require__(162).IteratorPrototype;
var create = __webpack_require__(96);
var createPropertyDescriptor = __webpack_require__(44);
var makeBuiltIn = __webpack_require__(53);
var setToStringTag = __webpack_require__(165);
var Iterators = __webpack_require__(104);

var returnThis = function () { return this; };

module.exports = function (IteratorConstructor, NAME, next, ENUMERABLE_NEXT, TO_STRING_TAG) {
  TO_STRING_TAG = TO_STRING_TAG || NAME + ' Iterator';
  IteratorConstructor.prototype = create(IteratorPrototype, {
    next: createPropertyDescriptor(+!ENUMERABLE_NEXT, makeBuiltIn(next, 'next'))
  });
  setToStringTag(IteratorConstructor, TO_STRING_TAG, false, true);
  Iterators[TO_STRING_TAG] = returnThis;
  return IteratorConstructor;
};


/***/ }),
/* 365 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var apply = __webpack_require__(75);
var getCompositeKeyNode = __webpack_require__(366);
var getBuiltIn = __webpack_require__(36);
var create = __webpack_require__(96);

var $Object = Object;

var initializer = function () {
  var freeze = getBuiltIn('Object', 'freeze');
  return freeze ? freeze(create(null)) : create(null);
};

// https://github.com/tc39/proposal-richer-keys/tree/master/compositeKey
$({ global: true, forced: true }, {
  compositeKey: function compositeKey() {
    return apply(getCompositeKeyNode, $Object, arguments).get('object', initializer);
  }
});


/***/ }),
/* 366 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: in core-js@4, move /modules/ dependencies to public entries for better optimization by tools like `preset-env`
__webpack_require__(367);
__webpack_require__(373);
var getBuiltIn = __webpack_require__(36);
var create = __webpack_require__(96);
var isObject = __webpack_require__(28);

var $Object = Object;
var $TypeError = TypeError;
var Map = getBuiltIn('Map');
var WeakMap = getBuiltIn('WeakMap');

var Node = function () {
  // keys
  this.object = null;
  this.symbol = null;
  // child nodes
  this.primitives = null;
  this.objectsByIndex = create(null);
};

Node.prototype.get = function (key, initializer) {
  return this[key] || (this[key] = initializer());
};

Node.prototype.next = function (i, it, IS_OBJECT) {
  var store = IS_OBJECT
    ? this.objectsByIndex[i] || (this.objectsByIndex[i] = new WeakMap())
    : this.primitives || (this.primitives = new Map());
  var entry = store.get(it);
  if (!entry) store.set(it, entry = new Node());
  return entry;
};

var root = new Node();

module.exports = function () {
  var active = root;
  var length = arguments.length;
  var i, it;
  // for prevent leaking, start from objects
  for (i = 0; i < length; i++) {
    if (isObject(it = arguments[i])) active = active.next(i, it, true);
  }
  if (this === $Object && active === root) throw new $TypeError('Composite keys must contain a non-primitive component');
  for (i = 0; i < length; i++) {
    if (!isObject(it = arguments[i])) active = active.next(i, it, false);
  } return active;
};


/***/ }),
/* 367 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's replaced to module below
__webpack_require__(368);


/***/ }),
/* 368 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var collection = __webpack_require__(369);
var collectionStrong = __webpack_require__(370);

// `Map` constructor
// https://tc39.es/ecma262/#sec-map-objects
collection('Map', function (init) {
  return function Map() { return init(this, arguments.length ? arguments[0] : undefined); };
}, collectionStrong);


/***/ }),
/* 369 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var isForced = __webpack_require__(74);
var defineBuiltIn = __webpack_require__(52);
var InternalMetadataModule = __webpack_require__(227);
var iterate = __webpack_require__(100);
var anInstance = __webpack_require__(158);
var isCallable = __webpack_require__(29);
var isNullOrUndefined = __webpack_require__(10);
var isObject = __webpack_require__(28);
var fails = __webpack_require__(8);
var checkCorrectnessOfIteration = __webpack_require__(173);
var setToStringTag = __webpack_require__(165);
var inheritIfRequired = __webpack_require__(82);

module.exports = function (CONSTRUCTOR_NAME, wrapper, common) {
  var IS_MAP = CONSTRUCTOR_NAME.indexOf('Map') !== -1;
  var IS_WEAK = CONSTRUCTOR_NAME.indexOf('Weak') !== -1;
  var ADDER = IS_MAP ? 'set' : 'add';
  var NativeConstructor = globalThis[CONSTRUCTOR_NAME];
  var NativePrototype = NativeConstructor && NativeConstructor.prototype;
  var Constructor = NativeConstructor;
  var exported = {};

  var fixMethod = function (KEY) {
    var uncurriedNativeMethod = uncurryThis(NativePrototype[KEY]);
    defineBuiltIn(NativePrototype, KEY, KEY === 'add' ? function add(value) {
      uncurriedNativeMethod(this, value === 0 ? 0 : value);
      return this;
    } : KEY === 'delete' ? function (key) {
      return IS_WEAK && !isObject(key) ? false : uncurriedNativeMethod(this, key === 0 ? 0 : key);
    } : KEY === 'get' ? function get(key) {
      return IS_WEAK && !isObject(key) ? undefined : uncurriedNativeMethod(this, key === 0 ? 0 : key);
    } : KEY === 'has' ? function has(key) {
      return IS_WEAK && !isObject(key) ? false : uncurriedNativeMethod(this, key === 0 ? 0 : key);
    } : function set(key, value) {
      uncurriedNativeMethod(this, key === 0 ? 0 : key, value);
      return this;
    });
  };

  var REPLACE = !isCallable(NativeConstructor) || isForced(
    CONSTRUCTOR_NAME,
    !(IS_WEAK || NativePrototype.forEach && !fails(function () {
      new NativeConstructor().entries().next();
    }))
  );

  if (REPLACE) {
    // create collection constructor
    Constructor = common.getConstructor(wrapper, CONSTRUCTOR_NAME, IS_MAP, ADDER);
    InternalMetadataModule.enable();
  } else if (isForced(CONSTRUCTOR_NAME, true)) {
    var instance = new Constructor();
    // early implementations not supports chaining
    var HASNT_CHAINING = instance[ADDER](IS_WEAK ? {} : -0, 1) !== instance;
    // V8 ~ Chromium 40- weak-collections throws on primitives, but should return false
    var THROWS_ON_PRIMITIVES = fails(function () { instance.has(1); });
    // most early implementations doesn't supports iterables, most modern - not close it correctly
    // eslint-disable-next-line no-new -- required for testing
    var ACCEPT_ITERABLES = checkCorrectnessOfIteration(function (iterable) { new NativeConstructor(iterable); });
    // for early implementations -0 and +0 not the same
    var BUGGY_ZERO = !IS_WEAK && fails(function () {
      // V8 ~ Chromium 42- fails only with 5+ elements
      var $instance = new NativeConstructor();
      var index = 5;
      while (index--) $instance[ADDER](index, index);
      return !$instance.has(-0);
    });

    if (!ACCEPT_ITERABLES) {
      Constructor = wrapper(function (dummy, iterable) {
        anInstance(dummy, NativePrototype);
        var that = inheritIfRequired(new NativeConstructor(), dummy, Constructor);
        if (!isNullOrUndefined(iterable)) iterate(iterable, that[ADDER], { that: that, AS_ENTRIES: IS_MAP });
        return that;
      });
      Constructor.prototype = NativePrototype;
      NativePrototype.constructor = Constructor;
    }

    if (THROWS_ON_PRIMITIVES || BUGGY_ZERO) {
      fixMethod('delete');
      fixMethod('has');
      IS_MAP && fixMethod('get');
    }

    if (BUGGY_ZERO || HASNT_CHAINING) fixMethod(ADDER);

    // weak collections should not contains .clear method
    if (IS_WEAK && NativePrototype.clear) delete NativePrototype.clear;
  }

  exported[CONSTRUCTOR_NAME] = Constructor;
  $({ global: true, constructor: true, forced: Constructor !== NativeConstructor }, exported);

  setToStringTag(Constructor, CONSTRUCTOR_NAME);

  if (!IS_WEAK) common.setStrong(Constructor, CONSTRUCTOR_NAME, IS_MAP);

  return Constructor;
};


/***/ }),
/* 370 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var create = __webpack_require__(96);
var defineBuiltInAccessor = __webpack_require__(142);
var defineBuiltIns = __webpack_require__(159);
var bind = __webpack_require__(101);
var anInstance = __webpack_require__(158);
var isNullOrUndefined = __webpack_require__(10);
var iterate = __webpack_require__(100);
var defineIterator = __webpack_require__(371);
var createIterResultObject = __webpack_require__(166);
var setSpecies = __webpack_require__(372);
var DESCRIPTORS = __webpack_require__(25);
var fastKey = __webpack_require__(227).fastKey;
var InternalStateModule = __webpack_require__(56);

var setInternalState = InternalStateModule.set;
var internalStateGetterFor = InternalStateModule.getterFor;

module.exports = {
  getConstructor: function (wrapper, CONSTRUCTOR_NAME, IS_MAP, ADDER) {
    var Constructor = wrapper(function (that, iterable) {
      anInstance(that, Prototype);
      setInternalState(that, {
        type: CONSTRUCTOR_NAME,
        index: create(null),
        first: null,
        last: null,
        size: 0
      });
      if (!DESCRIPTORS) that.size = 0;
      if (!isNullOrUndefined(iterable)) iterate(iterable, that[ADDER], { that: that, AS_ENTRIES: IS_MAP });
    });

    var Prototype = Constructor.prototype;

    var getInternalState = internalStateGetterFor(CONSTRUCTOR_NAME);

    var define = function (that, key, value) {
      var state = getInternalState(that);
      var entry = getEntry(that, key);
      var previous, index, frozen;
      // change existing entry
      if (entry) {
        entry.value = value;
      // create new entry
      } else {
        state.last = entry = {
          index: index = fastKey(key, true),
          key: key,
          value: value,
          previous: previous = state.last,
          next: null,
          removed: false
        };
        if (!state.first) state.first = entry;
        if (previous) previous.next = entry;
        if (DESCRIPTORS) state.size++;
        else that.size++;
        // add to index
        if (index !== 'F') state.index[index] = entry;
        else {
          frozen = state.index.F || (state.index.F = []);
          frozen[entry.frozenIndex = frozen.length] = entry;
        }
      } return that;
    };

    var getEntry = function (that, key) {
      var state = getInternalState(that);
      // fast case
      var index = fastKey(key);
      var frozen, i;
      if (index !== 'F') return state.index[index];
      // a non-extensible key without metadata was added as such, so only these entries can hold it
      frozen = state.index.F;
      if (frozen) for (i = 0; i < frozen.length; i++) {
        if (frozen[i].key === key) return frozen[i];
      }
    };

    defineBuiltIns(Prototype, {
      // `{ Map, Set }.prototype.clear()` methods
      // https://tc39.es/ecma262/#sec-map.prototype.clear
      // https://tc39.es/ecma262/#sec-set.prototype.clear
      clear: function clear() {
        var that = this;
        var state = getInternalState(that);
        var entry = state.first;
        while (entry) {
          entry.removed = true;
          if (entry.previous) entry.previous = entry.previous.next = null;
          entry = entry.next;
        }
        state.first = state.last = null;
        state.index = create(null);
        if (DESCRIPTORS) state.size = 0;
        else that.size = 0;
      },
      // `{ Map, Set }.prototype.delete(key)` methods
      // https://tc39.es/ecma262/#sec-map.prototype.delete
      // https://tc39.es/ecma262/#sec-set.prototype.delete
      'delete': function (key) {
        var that = this;
        var state = getInternalState(that);
        var entry = getEntry(that, key);
        var frozen, last;
        if (entry) {
          var next = entry.next;
          var prev = entry.previous;
          if (entry.index !== 'F') delete state.index[entry.index];
          else {
            // move the last frozen entry to the place of the removed one
            frozen = state.index.F;
            last = frozen[frozen.length - 1];
            frozen[last.frozenIndex = entry.frozenIndex] = last;
            frozen.length--;
          }
          entry.removed = true;
          if (prev) prev.next = next;
          if (next) next.previous = prev;
          if (state.first === entry) state.first = next;
          if (state.last === entry) state.last = prev;
          if (DESCRIPTORS) state.size--;
          else that.size--;
        } return !!entry;
      },
      // `{ Map, Set }.prototype.forEach(callbackfn, thisArg = undefined)` methods
      // https://tc39.es/ecma262/#sec-map.prototype.foreach
      // https://tc39.es/ecma262/#sec-set.prototype.foreach
      forEach: function forEach(callbackfn /* , that = undefined */) {
        var state = getInternalState(this);
        var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
        var entry;
        while (entry = entry ? entry.next : state.first) {
          boundFunction(entry.value, entry.key, this);
          // revert to the last existing entry
          while (entry && entry.removed) entry = entry.previous;
        }
      },
      // `{ Map, Set}.prototype.has(key)` methods
      // https://tc39.es/ecma262/#sec-map.prototype.has
      // https://tc39.es/ecma262/#sec-set.prototype.has
      has: function has(key) {
        return !!getEntry(this, key);
      }
    });

    defineBuiltIns(Prototype, IS_MAP ? {
      // `Map.prototype.get(key)` method
      // https://tc39.es/ecma262/#sec-map.prototype.get
      get: function get(key) {
        var entry = getEntry(this, key);
        return entry && entry.value;
      },
      // `Map.prototype.set(key, value)` method
      // https://tc39.es/ecma262/#sec-map.prototype.set
      set: function set(key, value) {
        return define(this, key === 0 ? 0 : key, value);
      }
    } : {
      // `Set.prototype.add(value)` method
      // https://tc39.es/ecma262/#sec-set.prototype.add
      add: function add(value) {
        return define(this, value = value === 0 ? 0 : value, value);
      }
    });
    if (DESCRIPTORS) defineBuiltInAccessor(Prototype, 'size', {
      configurable: true,
      get: function () {
        return getInternalState(this).size;
      }
    });
    return Constructor;
  },
  setStrong: function (Constructor, CONSTRUCTOR_NAME, IS_MAP) {
    var ITERATOR_NAME = CONSTRUCTOR_NAME + ' Iterator';
    var getInternalCollectionState = internalStateGetterFor(CONSTRUCTOR_NAME);
    var getInternalIteratorState = internalStateGetterFor(ITERATOR_NAME);
    // `{ Map, Set }.prototype.{ keys, values, entries, @@iterator }()` methods
    // https://tc39.es/ecma262/#sec-map.prototype.entries
    // https://tc39.es/ecma262/#sec-map.prototype.keys
    // https://tc39.es/ecma262/#sec-map.prototype.values
    // https://tc39.es/ecma262/#sec-map.prototype-%symbol.iterator%
    // https://tc39.es/ecma262/#sec-set.prototype.entries
    // https://tc39.es/ecma262/#sec-set.prototype.keys
    // https://tc39.es/ecma262/#sec-set.prototype.values
    // https://tc39.es/ecma262/#sec-set.prototype-%symbol.iterator%
    defineIterator(Constructor, CONSTRUCTOR_NAME, function (iterated, kind) {
      setInternalState(this, {
        type: ITERATOR_NAME,
        target: iterated,
        state: getInternalCollectionState(iterated),
        kind: kind,
        last: null
      });
    }, function next() {
      var state = getInternalIteratorState(this);
      var kind = state.kind;
      var entry = state.last;
      // revert to the last existing entry
      while (entry && entry.removed) entry = entry.previous;
      // get next entry
      if (!state.target || !(state.last = entry = entry ? entry.next : state.state.first)) {
        // or finish the iteration
        state.target = null;
        return createIterResultObject(undefined, true);
      }
      // return step by kind
      if (kind === 'keys') return createIterResultObject(entry.key, false);
      if (kind === 'values') return createIterResultObject(entry.value, false);
      return createIterResultObject([entry.key, entry.value], false);
    }, IS_MAP ? 'entries' : 'values', !IS_MAP, true);

    // `{ Map, Set }.prototype[@@species]` accessors
    // https://tc39.es/ecma262/#sec-get-map-%symbol.species%
    // https://tc39.es/ecma262/#sec-get-set-%symbol.species%
    setSpecies(CONSTRUCTOR_NAME);
  }
};


/***/ }),
/* 371 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var IS_PURE = __webpack_require__(15);
var FunctionName = __webpack_require__(54);
var isCallable = __webpack_require__(29);
var createIteratorConstructor = __webpack_require__(364);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var setToStringTag = __webpack_require__(165);
var defineProperty = __webpack_require__(24).f;
var defineBuiltIn = __webpack_require__(52);
var wellKnownSymbol = __webpack_require__(12);
var Iterators = __webpack_require__(104);
var IteratorsCore = __webpack_require__(162);

var PROPER_FUNCTION_NAME = FunctionName.PROPER;
var CONFIGURABLE_FUNCTION_NAME = FunctionName.CONFIGURABLE;
var IteratorPrototype = IteratorsCore.IteratorPrototype;
var BUGGY_SAFARI_ITERATORS = IteratorsCore.BUGGY_SAFARI_ITERATORS;
var ITERATOR = wellKnownSymbol('iterator');
var KEYS = 'keys';
var VALUES = 'values';
var ENTRIES = 'entries';

var returnThis = function () { return this; };

module.exports = function (Iterable, NAME, IteratorConstructor, next, DEFAULT, IS_SET, FORCED) {
  createIteratorConstructor(IteratorConstructor, NAME, next);

  var getIterationMethod = function (KIND) {
    if (KIND === DEFAULT && defaultIterator) return defaultIterator;
    if (!BUGGY_SAFARI_ITERATORS && KIND && KIND in IterablePrototype) return IterablePrototype[KIND];

    switch (KIND) {
      case KEYS: return function keys() { return new IteratorConstructor(this, KIND); };
      case VALUES: return function values() { return new IteratorConstructor(this, KIND); };
      case ENTRIES: return function entries() { return new IteratorConstructor(this, KIND); };
    }

    return function () { return new IteratorConstructor(this); };
  };

  var TO_STRING_TAG = NAME + ' Iterator';
  var INCORRECT_VALUES_NAME = false;
  var IterablePrototype = Iterable.prototype;
  var nativeIterator = IterablePrototype[ITERATOR]
    || IterablePrototype['@@iterator']
    || DEFAULT && IterablePrototype[DEFAULT];
  var defaultIterator = !BUGGY_SAFARI_ITERATORS && nativeIterator || getIterationMethod(DEFAULT);
  var anyNativeIterator = NAME === 'Array' ? IterablePrototype.entries || nativeIterator : nativeIterator;
  var CurrentIteratorPrototype, methods, KEY;

  // fix native
  if (anyNativeIterator) {
    CurrentIteratorPrototype = getPrototypeOf(anyNativeIterator.call(new Iterable()));
    if (CurrentIteratorPrototype !== Object.prototype && CurrentIteratorPrototype.next) {
      if (!IS_PURE && getPrototypeOf(CurrentIteratorPrototype) !== IteratorPrototype) {
        if (setPrototypeOf) {
          setPrototypeOf(CurrentIteratorPrototype, IteratorPrototype);
        } else if (!isCallable(CurrentIteratorPrototype[ITERATOR])) {
          defineBuiltIn(CurrentIteratorPrototype, ITERATOR, returnThis);
        }
      }
      // Set @@toStringTag to native iterators
      setToStringTag(CurrentIteratorPrototype, TO_STRING_TAG, true, true);
      if (IS_PURE) Iterators[TO_STRING_TAG] = returnThis;
    }
  }

  // fix Array.prototype.{ values, @@iterator }.name in V8 / FF
  if (PROPER_FUNCTION_NAME && DEFAULT === VALUES && nativeIterator && nativeIterator.name !== VALUES) {
    if (!IS_PURE && CONFIGURABLE_FUNCTION_NAME) {
      try {
        defineProperty(nativeIterator, 'name', { value: VALUES });
      } catch (error) { /* empty */ }
    }
    if (IS_PURE || nativeIterator.name !== VALUES) {
      INCORRECT_VALUES_NAME = true;
      defaultIterator = function values() { return call(nativeIterator, this); };
    }
  }

  // export additional methods
  if (DEFAULT) {
    methods = {
      values: getIterationMethod(VALUES),
      keys: IS_SET ? defaultIterator : getIterationMethod(KEYS),
      entries: getIterationMethod(ENTRIES)
    };
    if (FORCED) for (KEY in methods) {
      if (BUGGY_SAFARI_ITERATORS || INCORRECT_VALUES_NAME || !(KEY in IterablePrototype)) {
        defineBuiltIn(IterablePrototype, KEY, methods[KEY]);
      }
    } else $({ target: NAME, proto: true, forced: BUGGY_SAFARI_ITERATORS || INCORRECT_VALUES_NAME }, methods);
  }

  // define iterator
  if ((!IS_PURE || FORCED) && IterablePrototype[ITERATOR] !== defaultIterator) {
    defineBuiltIn(IterablePrototype, ITERATOR, defaultIterator, { name: DEFAULT });
  }
  Iterators[NAME] = defaultIterator;

  return methods;
};


/***/ }),
/* 372 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var defineBuiltInAccessor = __webpack_require__(142);
var wellKnownSymbol = __webpack_require__(12);
var DESCRIPTORS = __webpack_require__(25);

var SPECIES = wellKnownSymbol('species');

module.exports = function (CONSTRUCTOR_NAME) {
  var Constructor = getBuiltIn(CONSTRUCTOR_NAME);

  if (DESCRIPTORS && Constructor && !Constructor[SPECIES]) {
    defineBuiltInAccessor(Constructor, SPECIES, {
      configurable: true,
      get: function () { return this; }
    });
  }
};


/***/ }),
/* 373 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's replaced to module below
__webpack_require__(374);


/***/ }),
/* 374 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var FREEZING = __webpack_require__(212);
var globalThis = __webpack_require__(2);
var uncurryThis = __webpack_require__(6);
var defineBuiltIns = __webpack_require__(159);
var InternalMetadataModule = __webpack_require__(227);
var collection = __webpack_require__(369);
var collectionWeak = __webpack_require__(375);
var isObject = __webpack_require__(28);
var InternalStateModule = __webpack_require__(56);
var fails = __webpack_require__(8);
var NATIVE_WEAK_MAP = __webpack_require__(57);

var $Object = Object;
// eslint-disable-next-line es/no-object-isextensible -- safe
var isExtensible = $Object.isExtensible;
// eslint-disable-next-line es/no-object-isfrozen -- safe
var isFrozen = $Object.isFrozen;
// eslint-disable-next-line es/no-object-issealed -- safe
var isSealed = $Object.isSealed;
// eslint-disable-next-line es/no-object-freeze -- safe
var freeze = $Object.freeze;
// eslint-disable-next-line es/no-object-seal -- safe
var seal = $Object.seal;

var IS_IE11 = !globalThis.ActiveXObject && 'ActiveXObject' in globalThis;
var InternalWeakMap;

var wrapper = function (init) {
  return function WeakMap() {
    return init(this, arguments.length ? arguments[0] : undefined);
  };
};

// `WeakMap` constructor
// https://tc39.es/ecma262/#sec-weakmap-constructor
var $WeakMap = collection('WeakMap', wrapper, collectionWeak);
var WeakMapPrototype = $WeakMap.prototype;
var nativeSet = uncurryThis(WeakMapPrototype.set);

// Chakra Edge bug: adding frozen arrays to WeakMap unfreeze them
var hasMSEdgeFreezingBug = function () {
  return FREEZING && fails(function () {
    var frozenArray = freeze([]);
    nativeSet(new $WeakMap(), frozenArray, 1);
    return !isFrozen(frozenArray);
  });
};

// IE11 WeakMap frozen keys fix
// We can't use feature detection because it crash some old IE builds
// https://github.com/zloirock/core-js/issues/485
if (NATIVE_WEAK_MAP) if (IS_IE11) {
  InternalWeakMap = collectionWeak.getConstructor(wrapper, 'WeakMap', true);
  InternalMetadataModule.enable();
  var nativeDelete = uncurryThis(WeakMapPrototype['delete']);
  var nativeHas = uncurryThis(WeakMapPrototype.has);
  var nativeGet = uncurryThis(WeakMapPrototype.get);
  var hasInternalState = InternalStateModule.has;
  var enforceInternalState = InternalStateModule.enforce;
  // IE11 also loses the internal state of a non-extensible instance,
  // so such an instance without the state keeps the store in itself under an extensible key
  var FROZEN_KEYS = {};
  var getFrozenStore = function (that, create) {
    var state, store;
    if (hasInternalState(that) || isExtensible(that)) {
      state = enforceInternalState(that);
      if (!state.frozen && create) state.frozen = new InternalWeakMap();
      return state.frozen;
    }
    store = nativeGet(that, FROZEN_KEYS);
    if (!store && create) nativeSet(that, FROZEN_KEYS, store = new InternalWeakMap());
    return store;
  };
  defineBuiltIns(WeakMapPrototype, {
    'delete': function (key) {
      var store;
      if (isObject(key) && !isExtensible(key)) {
        return nativeDelete(this, key) || !!(store = getFrozenStore(this)) && store['delete'](key);
      } return nativeDelete(this, key);
    },
    has: function has(key) {
      var store;
      if (isObject(key) && !isExtensible(key)) {
        return nativeHas(this, key) || !!(store = getFrozenStore(this)) && store.has(key);
      } return nativeHas(this, key);
    },
    get: function get(key) {
      var store;
      if (isObject(key) && !isExtensible(key)) {
        if (nativeHas(this, key)) return nativeGet(this, key);
        store = getFrozenStore(this);
        return store ? store.get(key) : undefined;
      } return nativeGet(this, key);
    },
    set: function set(key, value) {
      if (isObject(key) && !isExtensible(key)) {
        nativeHas(this, key) ? nativeSet(this, key, value) : getFrozenStore(this, true).set(key, value);
      } else nativeSet(this, key, value);
      return this;
    }
  });
// Chakra Edge frozen keys fix
} else if (hasMSEdgeFreezingBug()) {
  defineBuiltIns(WeakMapPrototype, {
    set: function set(key, value) {
      var check, restore;
      // not only arrays: functions, `arguments`, wrappers, errors and objects with indices or deleted keys
      if (isObject(key) && !isExtensible(key)) {
        if (isFrozen(key)) {
          check = isFrozen;
          restore = freeze;
        } else if (isSealed(key)) {
          check = isSealed;
          restore = seal;
        }
      }
      nativeSet(this, key, value);
      // only if the native `set` has reset it: a proxy key can refuse it
      if (restore && !check(key)) restore(key);
      return this;
    }
  });
}


/***/ }),
/* 375 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var defineBuiltIns = __webpack_require__(159);
var getWeakData = __webpack_require__(227).getWeakData;
var anInstance = __webpack_require__(158);
var anObject = __webpack_require__(31);
var isNullOrUndefined = __webpack_require__(10);
var isObject = __webpack_require__(28);
var iterate = __webpack_require__(100);
var ArrayIterationModule = __webpack_require__(328);
var hasOwn = __webpack_require__(5);
var InternalStateModule = __webpack_require__(56);

var setInternalState = InternalStateModule.set;
var internalStateGetterFor = InternalStateModule.getterFor;
var find = ArrayIterationModule.find;
var findIndex = ArrayIterationModule.findIndex;
var push = uncurryThis([].push);
var splice = uncurryThis([].splice);
var id = 0;

// fallback for uncaught frozen keys
var uncaughtFrozenStore = function (state) {
  return state.frozen || (state.frozen = new UncaughtFrozenStore());
};

var UncaughtFrozenStore = function () {
  this.entries = [];
};

var findUncaughtFrozen = function (store, key) {
  return find(store.entries, function (it) {
    return it[0] === key;
  });
};

UncaughtFrozenStore.prototype = {
  get: function (key) {
    var entry = findUncaughtFrozen(this, key);
    if (entry) return entry[1];
  },
  has: function (key) {
    return !!findUncaughtFrozen(this, key);
  },
  set: function (key, value) {
    var entry = findUncaughtFrozen(this, key);
    if (entry) entry[1] = value;
    else push(this.entries, [key, value]);
  },
  'delete': function (key) {
    var index = findIndex(this.entries, function (it) {
      return it[0] === key;
    });
    if (~index) splice(this.entries, index, 1);
    return !!~index;
  }
};

module.exports = {
  getConstructor: function (wrapper, CONSTRUCTOR_NAME, IS_MAP, ADDER) {
    var Constructor = wrapper(function (that, iterable) {
      anInstance(that, Prototype);
      setInternalState(that, {
        type: CONSTRUCTOR_NAME,
        id: id++,
        frozen: null
      });
      if (!isNullOrUndefined(iterable)) iterate(iterable, that[ADDER], { that: that, AS_ENTRIES: IS_MAP });
    });

    var Prototype = Constructor.prototype;

    var getInternalState = internalStateGetterFor(CONSTRUCTOR_NAME);

    var define = function (that, key, value) {
      var state = getInternalState(that);
      var data = getWeakData(anObject(key), true);
      if (data === true) uncaughtFrozenStore(state).set(key, value);
      else data[state.id] = value;
      return that;
    };

    defineBuiltIns(Prototype, {
      // `{ WeakMap, WeakSet }.prototype.delete(key)` methods
      // https://tc39.es/ecma262/#sec-weakmap.prototype.delete
      // https://tc39.es/ecma262/#sec-weakset.prototype.delete
      'delete': function (key) {
        var state = getInternalState(this);
        if (!isObject(key)) return false;
        var data = getWeakData(key);
        if (data === true) return uncaughtFrozenStore(state)['delete'](key);
        return data && hasOwn(data, state.id) && delete data[state.id];
      },
      // `{ WeakMap, WeakSet }.prototype.has(key)` methods
      // https://tc39.es/ecma262/#sec-weakmap.prototype.has
      // https://tc39.es/ecma262/#sec-weakset.prototype.has
      has: function has(key) {
        var state = getInternalState(this);
        if (!isObject(key)) return false;
        var data = getWeakData(key);
        if (data === true) return uncaughtFrozenStore(state).has(key);
        return data && hasOwn(data, state.id);
      }
    });

    defineBuiltIns(Prototype, IS_MAP ? {
      // `WeakMap.prototype.get(key)` method
      // https://tc39.es/ecma262/#sec-weakmap.prototype.get
      get: function get(key) {
        var state = getInternalState(this);
        if (isObject(key)) {
          var data = getWeakData(key);
          if (data === true) return uncaughtFrozenStore(state).get(key);
          if (data) return data[state.id];
        }
      },
      // `WeakMap.prototype.set(key, value)` method
      // https://tc39.es/ecma262/#sec-weakmap.prototype.set
      set: function set(key, value) {
        return define(this, key, value);
      }
    } : {
      // `WeakSet.prototype.add(value)` method
      // https://tc39.es/ecma262/#sec-weakset.prototype.add
      add: function add(value) {
        return define(this, value, true);
      }
    });

    return Constructor;
  }
};


/***/ }),
/* 376 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getCompositeKeyNode = __webpack_require__(366);
var getBuiltIn = __webpack_require__(36);
var apply = __webpack_require__(75);

// https://github.com/tc39/proposal-richer-keys/tree/master/compositeKey
$({ global: true, forced: true }, {
  compositeSymbol: function compositeSymbol() {
    if (arguments.length === 1 && typeof arguments[0] == 'string') return getBuiltIn('Symbol')['for'](arguments[0]);
    return apply(getCompositeKeyNode, null, arguments).get('symbol', getBuiltIn('Symbol'));
  }
});


/***/ }),
/* 377 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);

// eslint-disable-next-line es/no-typed-arrays -- safe
var getUint8 = uncurryThis(DataView.prototype.getUint8);

// `DataView.prototype.getUint8Clamped` method
// https://github.com/tc39/proposal-dataview-get-set-uint8clamped
$({ target: 'DataView', proto: true, forced: true }, {
  getUint8Clamped: function getUint8Clamped(byteOffset) {
    return getUint8(this, byteOffset);
  }
});


/***/ }),
/* 378 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var aDataView = __webpack_require__(137);
var toIndex = __webpack_require__(138);
var toUint8Clamped = __webpack_require__(379);

// eslint-disable-next-line es/no-typed-arrays -- safe
var setUint8 = uncurryThis(DataView.prototype.setUint8);

// `DataView.prototype.setUint8Clamped` method
// https://github.com/tc39/proposal-dataview-get-set-uint8clamped
$({ target: 'DataView', proto: true, forced: true }, {
  setUint8Clamped: function setUint8Clamped(byteOffset, value) {
    setUint8(
      aDataView(this),
      toIndex(byteOffset),
      toUint8Clamped(value)
    );
  }
});


/***/ }),
/* 379 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var floor = Math.floor;

// https://tc39.es/ecma262/#sec-touint8clamp
module.exports = function (it) {
  var number = +it;
  // eslint-disable-next-line no-self-compare -- NaN check
  if (number !== number || number <= 0) return 0;
  if (number >= 0xFF) return 0xFF;
  var f = floor(number);
  if (f + 0.5 < number) return f + 1;
  if (number < f + 0.5) return f;
  // round-half-to-even (banker's rounding)
  return f % 2 === 0 ? f : f + 1;
};


/***/ }),
/* 380 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var demethodize = __webpack_require__(381);

// `Function.prototype.demethodize` method
// https://github.com/js-choi/proposal-function-demethodize
$({ target: 'Function', proto: true, forced: true }, {
  demethodize: demethodize
});


/***/ }),
/* 381 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var aCallable = __webpack_require__(39);

module.exports = function demethodize() {
  return uncurryThis(aCallable(this));
};


/***/ }),
/* 382 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var $isCallable = __webpack_require__(29);
var inspectSource = __webpack_require__(55);
var hasOwn = __webpack_require__(5);
var DESCRIPTORS = __webpack_require__(25);

// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
var classRegExp = /^\s*class\b/;
var exec = uncurryThis(classRegExp.exec);

var isClassConstructor = function (argument) {
  try {
    // `Function#toString` throws on some built-it function in some legacy engines
    // (for example, `DOMQuad` and similar in FF41-)
    if (!DESCRIPTORS || !exec(classRegExp, inspectSource(argument))) return false;
  } catch (error) { /* empty */ }
  var prototype = getOwnPropertyDescriptor(argument, 'prototype');
  return !!prototype && hasOwn(prototype, 'writable') && !prototype.writable;
};

// `Function.isCallable` method
// https://github.com/caitp/TC39-Proposals/blob/trunk/tc39-reflect-isconstructor-iscallable.md
$({ target: 'Function', stat: true, sham: true, forced: true }, {
  isCallable: function isCallable(argument) {
    return $isCallable(argument) && !isClassConstructor(argument);
  }
});


/***/ }),
/* 383 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isConstructor = __webpack_require__(122);

// `Function.isConstructor` method
// https://github.com/caitp/TC39-Proposals/blob/trunk/tc39-reflect-isconstructor-iscallable.md
$({ target: 'Function', stat: true, forced: true }, {
  isConstructor: isConstructor
});


/***/ }),
/* 384 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var wellKnownSymbol = __webpack_require__(12);
var defineProperty = __webpack_require__(24).f;

var METADATA = wellKnownSymbol('metadata');
var FunctionPrototype = Function.prototype;

// Function.prototype[@@metadata]
// https://github.com/tc39/proposal-decorator-metadata
if (FunctionPrototype[METADATA] === undefined) {
  defineProperty(FunctionPrototype, METADATA, {
    value: null
  });
}


/***/ }),
/* 385 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var demethodize = __webpack_require__(381);

// `Function.prototype.unThis` method
// https://github.com/js-choi/proposal-function-demethodize
// TODO: Remove from `core-js@4`
$({ target: 'Function', proto: true, forced: true, name: 'demethodize' }, {
  unThis: demethodize
});


/***/ }),
/* 386 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var indexed = __webpack_require__(387);

// `Iterator.prototype.asIndexedPairs` method
// https://github.com/tc39/proposal-iterator-helpers
$({ target: 'Iterator', name: 'indexed', proto: true, real: true, forced: true }, {
  asIndexedPairs: indexed
});


/***/ }),
/* 387 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

__webpack_require__(191);
var call = __webpack_require__(34);
var map = __webpack_require__(162).IteratorPrototype.map;

var callback = function (value, counter) {
  return [counter, value];
};

// `Iterator.prototype.indexed` method
// https://github.com/tc39/proposal-iterator-helpers
module.exports = function indexed() {
  return call(map, this, callback);
};


/***/ }),
/* 388 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var indexed = __webpack_require__(387);

// `Iterator.prototype.indexed` method
// https://github.com/tc39/proposal-iterator-helpers
$({ target: 'Iterator', proto: true, real: true, forced: true }, {
  indexed: indexed
});


/***/ }),
/* 389 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

/* eslint-disable es/no-bigint -- safe */
var $ = __webpack_require__(50);
var NumericRangeIterator = __webpack_require__(363);

var $TypeError = TypeError;

// `Iterator.range` method
// https://github.com/tc39/proposal-iterator.range
$({ target: 'Iterator', stat: true, forced: true }, {
  range: function range(start, end, option) {
    if (typeof start == 'number') return new NumericRangeIterator(start, end, option, 'number', 0, 1);
    if (typeof start == 'bigint') return new NumericRangeIterator(start, end, option, 'bigint', BigInt(0), BigInt(1));
    throw new $TypeError('Incorrect Iterator.range arguments');
  }
});


/***/ }),
/* 390 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var iteratorWindow = __webpack_require__(197);

// `Iterator.prototype.sliding` method
// https://github.com/tc39/proposal-iterator-chunking
$({ target: 'Iterator', proto: true, real: true, forced: true }, {
  sliding: function sliding(windowSize) {
    return iteratorWindow(this, windowSize, 'allow-partial');
  }
});


/***/ }),
/* 391 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var anObject = __webpack_require__(31);
var AsyncFromSyncIterator = __webpack_require__(247);
var WrapAsyncIterator = __webpack_require__(355);
var getIteratorDirect = __webpack_require__(169);

// `Iterator.prototype.toAsync` method
// https://github.com/tc39/proposal-async-iterator-helpers
$({ target: 'Iterator', proto: true, real: true, forced: true }, {
  toAsync: function toAsync() {
    return new WrapAsyncIterator(getIteratorDirect(new AsyncFromSyncIterator(getIteratorDirect(anObject(this)))));
  }
});


/***/ }),
/* 392 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aMap = __webpack_require__(393);
var remove = __webpack_require__(216).remove;

// `Map.prototype.deleteAll` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  deleteAll: function deleteAll(/* ...elements */) {
    var collection = aMap(this);
    var allDeleted = true;
    var wasDeleted;
    for (var k = 0, len = arguments.length; k < len; k++) {
      wasDeleted = remove(collection, arguments[k]);
      allDeleted = allDeleted && wasDeleted;
    } return !!allDeleted;
  }
});


/***/ }),
/* 393 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var has = __webpack_require__(216).has;

// Perform ? RequireInternalSlot(M, [[MapData]])
module.exports = function (it) {
  has(it);
  return it;
};


/***/ }),
/* 394 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aMap = __webpack_require__(393);
var MapHelpers = __webpack_require__(216);

var get = MapHelpers.get;
var has = MapHelpers.has;
var set = MapHelpers.set;

// `Map.prototype.emplace` method
// https://github.com/tc39/proposal-upsert
$({ target: 'Map', proto: true, real: true, forced: true }, {
  emplace: function emplace(key, handler) {
    var map = aMap(this);
    var value, inserted;
    if (has(map, key)) {
      value = get(map, key);
      if ('update' in handler) {
        value = handler.update(value, key, map);
        set(map, key, value);
      } return value;
    }
    inserted = handler.insert(key, map);
    set(map, key, inserted);
    return inserted;
  }
});


/***/ }),
/* 395 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

// `Map.prototype.every` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  every: function every(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    return iterate(map, function (value, key) {
      if (!boundFunction(value, key, map)) return false;
    }, true) !== false;
  }
});


/***/ }),
/* 396 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var MapHelpers = __webpack_require__(216);
var iterate = __webpack_require__(341);

var Map = MapHelpers.Map;
var set = MapHelpers.set;

// `Map.prototype.filter` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  filter: function filter(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var newMap = new Map();
    iterate(map, function (value, key) {
      if (boundFunction(value, key, map)) set(newMap, key, value);
    });
    return newMap;
  }
});


/***/ }),
/* 397 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

// `Map.prototype.find` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  find: function find(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var result = iterate(map, function (value, key) {
      if (boundFunction(value, key, map)) return { value: value };
    }, true);
    return result && result.value;
  }
});


/***/ }),
/* 398 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

// `Map.prototype.findKey` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  findKey: function findKey(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var result = iterate(map, function (value, key) {
      if (boundFunction(value, key, map)) return { key: key };
    }, true);
    return result && result.key;
  }
});


/***/ }),
/* 399 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var MapHelpers = __webpack_require__(216);
var createCollectionFrom = __webpack_require__(400);

// `Map.from` method
// https://tc39.es/proposal-setmap-offrom/#sec-map.from
$({ target: 'Map', stat: true, forced: true }, {
  from: createCollectionFrom(MapHelpers.Map, MapHelpers.set, true)
});


/***/ }),
/* 400 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://tc39.es/proposal-setmap-offrom/
var bind = __webpack_require__(101);
var anObject = __webpack_require__(31);
var toObject = __webpack_require__(46);
var iterate = __webpack_require__(100);

module.exports = function (C, adder, ENTRY) {
  return function from(source /* , mapFn, thisArg */) {
    var O = toObject(source);
    var length = arguments.length;
    var mapFn = length > 1 ? arguments[1] : undefined;
    var mapping = mapFn !== undefined;
    var boundFunction = mapping ? bind(mapFn, length > 2 ? arguments[2] : undefined) : undefined;
    var result = new C();
    var n = 0;
    iterate(O, function (nextItem) {
      var entry = mapping ? boundFunction(nextItem, n++) : nextItem;
      if (ENTRY) adder(result, anObject(entry)[0], entry[1]);
      else adder(result, entry);
    });
    return result;
  };
};


/***/ }),
/* 401 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var sameValueZero = __webpack_require__(189);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

// `Map.prototype.includes` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  includes: function includes(searchElement) {
    return iterate(aMap(this), function (value) {
      if (sameValueZero(value, searchElement)) return true;
    }, true) === true;
  }
});


/***/ }),
/* 402 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var iterate = __webpack_require__(100);
var isCallable = __webpack_require__(29);
var aCallable = __webpack_require__(39);
var Map = __webpack_require__(216).Map;

// `Map.keyBy` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', stat: true, forced: true }, {
  keyBy: function keyBy(iterable, keyDerivative) {
    var C = isCallable(this) ? this : Map;
    var newMap = new C();
    aCallable(keyDerivative);
    var setter = aCallable(newMap.set);
    iterate(iterable, function (element) {
      call(setter, newMap, keyDerivative(element), element);
    });
    return newMap;
  }
});


/***/ }),
/* 403 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

// `Map.prototype.keyOf` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  keyOf: function keyOf(searchElement) {
    var result = iterate(aMap(this), function (value, key) {
      if (value === searchElement) return { key: key };
    }, true);
    return result && result.key;
  }
});


/***/ }),
/* 404 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var MapHelpers = __webpack_require__(216);
var iterate = __webpack_require__(341);

var Map = MapHelpers.Map;
var set = MapHelpers.set;

// `Map.prototype.mapKeys` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  mapKeys: function mapKeys(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var newMap = new Map();
    iterate(map, function (value, key) {
      set(newMap, boundFunction(value, key, map), value);
    });
    return newMap;
  }
});


/***/ }),
/* 405 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var MapHelpers = __webpack_require__(216);
var iterate = __webpack_require__(341);

var Map = MapHelpers.Map;
var set = MapHelpers.set;

// `Map.prototype.mapValues` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  mapValues: function mapValues(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var newMap = new Map();
    iterate(map, function (value, key) {
      set(newMap, key, boundFunction(value, key, map));
    });
    return newMap;
  }
});


/***/ }),
/* 406 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(100);
var set = __webpack_require__(216).set;

// `Map.prototype.merge` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, arity: 1, forced: true }, {
  // eslint-disable-next-line no-unused-vars -- required for `.length`
  merge: function merge(iterable /* ...iterables */) {
    var map = aMap(this);
    var argumentsLength = arguments.length;
    var i = 0;
    while (i < argumentsLength) {
      iterate(arguments[i++], function (key, value) {
        set(map, key, value);
      }, { AS_ENTRIES: true });
    }
    return map;
  }
});


/***/ }),
/* 407 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var MapHelpers = __webpack_require__(216);
var createCollectionOf = __webpack_require__(408);

// `Map.of` method
// https://tc39.es/proposal-setmap-offrom/#sec-map.of
$({ target: 'Map', stat: true, forced: true }, {
  of: createCollectionOf(MapHelpers.Map, MapHelpers.set, true)
});


/***/ }),
/* 408 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var anObject = __webpack_require__(31);

// https://tc39.es/proposal-setmap-offrom/
module.exports = function (C, adder, ENTRY) {
  return function of() {
    var result = new C();
    var length = arguments.length;
    for (var index = 0; index < length; index++) {
      var entry = arguments[index];
      if (ENTRY) adder(result, anObject(entry)[0], entry[1]);
      else adder(result, entry);
    } return result;
  };
};


/***/ }),
/* 409 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

var $TypeError = TypeError;

// `Map.prototype.reduce` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  reduce: function reduce(callbackfn /* , initialValue */) {
    var map = aMap(this);
    var noInitial = arguments.length < 2;
    var accumulator = noInitial ? undefined : arguments[1];
    aCallable(callbackfn);
    iterate(map, function (value, key) {
      if (noInitial) {
        noInitial = false;
        accumulator = value;
      } else {
        accumulator = callbackfn(accumulator, value, key, map);
      }
    });
    if (noInitial) throw new $TypeError('Reduce of empty map with no initial value');
    return accumulator;
  }
});


/***/ }),
/* 410 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aMap = __webpack_require__(393);
var iterate = __webpack_require__(341);

// `Map.prototype.some` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  some: function some(callbackfn /* , thisArg */) {
    var map = aMap(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    return iterate(map, function (value, key) {
      if (boundFunction(value, key, map)) return true;
    }, true) === true;
  }
});


/***/ }),
/* 411 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var aMap = __webpack_require__(393);
var MapHelpers = __webpack_require__(216);

var $TypeError = TypeError;
var get = MapHelpers.get;
var has = MapHelpers.has;
var set = MapHelpers.set;

// `Map.prototype.update` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Map', proto: true, real: true, forced: true }, {
  update: function update(key, callback /* , thunk */) {
    var map = aMap(this);
    var length = arguments.length;
    aCallable(callback);
    var isPresentInMap = has(map, key);
    if (!isPresentInMap && length < 3) {
      throw new $TypeError('Updating absent value');
    }
    var value = isPresentInMap ? get(map, key) : aCallable(length > 2 ? arguments[2] : undefined)(key, map);
    set(map, key, callback(value, key, map));
    return map;
  }
});


/***/ }),
/* 412 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var clamp = __webpack_require__(413);

// TODO: Remove from `core-js@4`
// `Math.clamp` method
// https://github.com/tc39/proposal-math-clamp
$({ target: 'Math', stat: true, forced: true }, {
  clamp: clamp
});


/***/ }),
/* 413 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var aNumber = __webpack_require__(414);

var $min = Math.min;
var $max = Math.max;

module.exports = function clamp(value, min, max) {
  return $min($max(aNumber(value), aNumber(min)), aNumber(max));
};


/***/ }),
/* 414 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $TypeError = TypeError;

module.exports = function (argument) {
  if (typeof argument == 'number') return argument;
  throw new $TypeError('Argument is not a number');
};


/***/ }),
/* 415 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);

// `Math.DEG_PER_RAD` constant
// https://rwaldron.github.io/proposal-math-extensions/
$({ target: 'Math', stat: true, nonConfigurable: true, nonWritable: true }, {
  DEG_PER_RAD: Math.PI / 180
});


/***/ }),
/* 416 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);

var RAD_PER_DEG = 180 / Math.PI;

// `Math.degrees` method
// https://rwaldron.github.io/proposal-math-extensions/
$({ target: 'Math', stat: true, forced: true }, {
  degrees: function degrees(radians) {
    return radians * RAD_PER_DEG;
  }
});


/***/ }),
/* 417 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);

var scale = __webpack_require__(418);
var fround = __webpack_require__(419);

// `Math.fscale` method
// https://rwaldron.github.io/proposal-math-extensions/
$({ target: 'Math', stat: true, forced: true }, {
  fscale: function fscale(x, inLow, inHigh, outLow, outHigh) {
    return fround(scale(x, inLow, inHigh, outLow, outHigh));
  }
});


/***/ }),
/* 418 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// `Math.scale` method implementation
// https://rwaldron.github.io/proposal-math-extensions/
module.exports = function scale(x, inLow, inHigh, outLow, outHigh) {
  var nx = +x;
  var nInLow = +inLow;
  var nInHigh = +inHigh;
  var nOutLow = +outLow;
  var nOutHigh = +outHigh;
  // eslint-disable-next-line no-self-compare -- NaN check
  if (nx !== nx || nInLow !== nInLow || nInHigh !== nInHigh || nOutLow !== nOutLow || nOutHigh !== nOutHigh) return NaN;
  if (nx === Infinity || nx === -Infinity) return nx;
  return (nx - nInLow) * (nOutHigh - nOutLow) / (nInHigh - nInLow) + nOutLow;
};


/***/ }),
/* 419 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var floatRound = __webpack_require__(220);

var FLOAT32_EPSILON = 1.1920928955078125e-7; // 2 ** -23;
var FLOAT32_MAX_VALUE = 3.4028234663852886e+38; // 2 ** 128 - 2 ** 104
var FLOAT32_MIN_VALUE = 1.1754943508222875e-38; // 2 ** -126;

// `Math.fround` method implementation
// https://tc39.es/ecma262/#sec-math.fround
// eslint-disable-next-line es/no-math-fround -- safe
module.exports = Math.fround || function fround(x) {
  return floatRound(x, FLOAT32_EPSILON, FLOAT32_MAX_VALUE, FLOAT32_MIN_VALUE);
};


/***/ }),
/* 420 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);

// `Math.RAD_PER_DEG` constant
// https://rwaldron.github.io/proposal-math-extensions/
$({ target: 'Math', stat: true, nonConfigurable: true, nonWritable: true }, {
  RAD_PER_DEG: 180 / Math.PI
});


/***/ }),
/* 421 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);

var DEG_PER_RAD = Math.PI / 180;

// `Math.radians` method
// https://rwaldron.github.io/proposal-math-extensions/
$({ target: 'Math', stat: true, forced: true }, {
  radians: function radians(degrees) {
    return degrees * DEG_PER_RAD;
  }
});


/***/ }),
/* 422 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var scale = __webpack_require__(418);

// `Math.scale` method
// https://rwaldron.github.io/proposal-math-extensions/
$({ target: 'Math', stat: true, forced: true }, {
  scale: scale
});


/***/ }),
/* 423 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);

// `Math.signbit` method
// https://github.com/tc39/proposal-Math.signbit
$({ target: 'Math', stat: true, forced: true }, {
  signbit: function signbit(x) {
    var n = +x;
    // eslint-disable-next-line no-self-compare -- NaN check
    return n === n && n === 0 ? 1 / n === -Infinity : n < 0;
  }
});


/***/ }),
/* 424 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var $clamp = __webpack_require__(413);
var thisNumberValue = __webpack_require__(214);

// `Number.prototype.clamp` method
// https://github.com/tc39/proposal-math-clamp
$({ target: 'Number', proto: true, forced: true }, {
  clamp: function clamp(min, max) {
    return $clamp(thisNumberValue(this), min, max);
  }
});


/***/ }),
/* 425 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var toIntegerOrInfinity = __webpack_require__(68);

var INVALID_NUMBER_REPRESENTATION = 'Invalid number representation';
var INVALID_RADIX = 'Invalid radix';
var $RangeError = RangeError;
var $SyntaxError = SyntaxError;
var $TypeError = TypeError;
var $parseInt = parseInt;
var pow = Math.pow;
var valid = /^[0-9a-z]+(\.[0-9a-z]+)?$/;
var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var exec = uncurryThis(valid.exec);
var numberToString = uncurryThis(1.1.toString);
var stringSlice = uncurryThis(''.slice);
var split = uncurryThis(''.split);

var validDigitForRadix = function (string, R) {
  for (var i = 0; i < string.length; i++) {
    var code = charCodeAt(string, i);
    // '.' is allowed
    if (code === 0x2E) continue;
    // '0'-'9' - digit value 0-9
    if (code >= 0x30 && code <= 0x39) {
      if (code - 0x30 >= R) return false;
    // 'a'-'z' - digit value 10-35
    } else if (code >= 0x61 && code <= 0x7A) {
      if (code - 0x61 + 10 >= R) return false;
    } else return false;
  }
  return true;
};

// `Number.fromString` method
// https://github.com/tc39/proposal-number-fromstring
$({ target: 'Number', stat: true, forced: true }, {
  fromString: function fromString(string, radix) {
    var sign = 1;
    if (typeof string != 'string') throw new $TypeError(INVALID_NUMBER_REPRESENTATION);
    if (!string.length) throw new $SyntaxError(INVALID_NUMBER_REPRESENTATION);
    if (charAt(string, 0) === '-') {
      sign = -1;
      string = stringSlice(string, 1);
      if (!string.length) throw new $SyntaxError(INVALID_NUMBER_REPRESENTATION);
    }
    var R = radix === undefined ? 10 : toIntegerOrInfinity(radix);
    if (R < 2 || R > 36) throw new $RangeError(INVALID_RADIX);
    if (!exec(valid, string) || !validDigitForRadix(string, R)) throw new $SyntaxError(INVALID_NUMBER_REPRESENTATION);
    var parts = split(string, '.');
    var mathNum = $parseInt(parts[0], R);
    if (parts.length > 1) mathNum += $parseInt(parts[1], R) / pow(R, parts[1].length);
    if (R === 10) {
      var compareString = string;
      if (parts.length > 1) {
        var fraction = parts[1];
        while (fraction.length && charAt(fraction, fraction.length - 1) === '0') {
          fraction = stringSlice(fraction, 0, -1);
        }
        compareString = fraction.length ? parts[0] + '.' + fraction : parts[0];
      }
      if (numberToString(mathNum, R) !== compareString) throw new $SyntaxError(INVALID_NUMBER_REPRESENTATION);
    }
    return sign * mathNum;
  }
});


/***/ }),
/* 426 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var NumericRangeIterator = __webpack_require__(363);

// `Number.range` method
// https://github.com/tc39/proposal-iterator.range
// TODO: Remove from `core-js@4`
$({ target: 'Number', stat: true, forced: true }, {
  range: function range(start, end, option) {
    return new NumericRangeIterator(start, end, option, 'number', 0, 1);
  }
});


/***/ }),
/* 427 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's split to modules listed below
__webpack_require__(428);
__webpack_require__(430);
__webpack_require__(431);


/***/ }),
/* 428 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// https://github.com/tc39/proposal-observable
var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var DESCRIPTORS = __webpack_require__(25);
var setSpecies = __webpack_require__(372);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var anInstance = __webpack_require__(158);
var isCallable = __webpack_require__(29);
var isNullOrUndefined = __webpack_require__(10);
var isObject = __webpack_require__(28);
var getMethod = __webpack_require__(38);
var defineBuiltIn = __webpack_require__(52);
var defineBuiltIns = __webpack_require__(159);
var defineBuiltInAccessor = __webpack_require__(142);
var hostReportErrors = __webpack_require__(429);
var wellKnownSymbol = __webpack_require__(12);
var InternalStateModule = __webpack_require__(56);

var $$OBSERVABLE = wellKnownSymbol('observable');
var OBSERVABLE = 'Observable';
var SUBSCRIPTION = 'Subscription';
var SUBSCRIPTION_OBSERVER = 'SubscriptionObserver';
var getterFor = InternalStateModule.getterFor;
var setInternalState = InternalStateModule.set;
var getObservableInternalState = getterFor(OBSERVABLE);
var getSubscriptionInternalState = getterFor(SUBSCRIPTION);
var getSubscriptionObserverInternalState = getterFor(SUBSCRIPTION_OBSERVER);

var SubscriptionState = function (observer) {
  this.observer = anObject(observer);
  this.cleanup = null;
  this.subscriptionObserver = null;
};

SubscriptionState.prototype = {
  type: SUBSCRIPTION,
  clean: function () {
    var cleanup = this.cleanup;
    if (cleanup) {
      this.cleanup = null;
      try {
        cleanup();
      } catch (error) {
        hostReportErrors(error);
      }
    }
  },
  close: function () {
    if (!DESCRIPTORS) {
      var subscription = this.facade;
      var subscriptionObserver = this.subscriptionObserver;
      subscription.closed = true;
      if (subscriptionObserver) subscriptionObserver.closed = true;
    } this.observer = null;
  },
  isClosed: function () {
    return this.observer === null;
  }
};

var Subscription = function (observer, subscriber) {
  var subscriptionState = setInternalState(this, new SubscriptionState(observer));
  var start;
  if (!DESCRIPTORS) this.closed = false;
  try {
    if ((start = getMethod(observer, 'start')) !== undefined) call(start, observer, this);
  } catch (error) {
    hostReportErrors(error);
  }
  if (subscriptionState.isClosed()) return;
  var subscriptionObserver = subscriptionState.subscriptionObserver = new SubscriptionObserver(subscriptionState);
  try {
    var cleanup = subscriber(subscriptionObserver);
    var subscription = cleanup;
    if (!isNullOrUndefined(cleanup)) subscriptionState.cleanup = isCallable(cleanup.unsubscribe)
      ? function () { subscription.unsubscribe(); }
      : aCallable(cleanup);
  } catch (error) {
    subscriptionObserver.error(error);
    return;
  } if (subscriptionState.isClosed()) subscriptionState.clean();
};

Subscription.prototype = defineBuiltIns({}, {
  unsubscribe: function unsubscribe() {
    var subscriptionState = getSubscriptionInternalState(this);
    if (!subscriptionState.isClosed()) {
      subscriptionState.close();
      subscriptionState.clean();
    }
  }
});

if (DESCRIPTORS) defineBuiltInAccessor(Subscription.prototype, 'closed', {
  configurable: true,
  get: function closed() {
    return getSubscriptionInternalState(this).isClosed();
  }
});

var SubscriptionObserver = function (subscriptionState) {
  setInternalState(this, {
    type: SUBSCRIPTION_OBSERVER,
    subscriptionState: subscriptionState
  });
  if (!DESCRIPTORS) this.closed = false;
};

SubscriptionObserver.prototype = defineBuiltIns({}, {
  next: function next(value) {
    var subscriptionState = getSubscriptionObserverInternalState(this).subscriptionState;
    if (!subscriptionState.isClosed()) {
      var observer = subscriptionState.observer;
      try {
        var nextMethod = getMethod(observer, 'next');
        if (nextMethod !== undefined) call(nextMethod, observer, value);
      } catch (error) {
        hostReportErrors(error);
      }
    }
  },
  error: function error(value) {
    var subscriptionState = getSubscriptionObserverInternalState(this).subscriptionState;
    if (!subscriptionState.isClosed()) {
      var observer = subscriptionState.observer;
      subscriptionState.close();
      try {
        var errorMethod = getMethod(observer, 'error');
        if (errorMethod !== undefined) call(errorMethod, observer, value);
        else hostReportErrors(value);
      } catch (err) {
        hostReportErrors(err);
      } subscriptionState.clean();
    }
  },
  complete: function complete() {
    var subscriptionState = getSubscriptionObserverInternalState(this).subscriptionState;
    if (!subscriptionState.isClosed()) {
      var observer = subscriptionState.observer;
      subscriptionState.close();
      try {
        var completeMethod = getMethod(observer, 'complete');
        if (completeMethod !== undefined) call(completeMethod, observer);
      } catch (error) {
        hostReportErrors(error);
      } subscriptionState.clean();
    }
  }
});

if (DESCRIPTORS) defineBuiltInAccessor(SubscriptionObserver.prototype, 'closed', {
  configurable: true,
  get: function closed() {
    return getSubscriptionObserverInternalState(this).subscriptionState.isClosed();
  }
});

var $Observable = function Observable(subscriber) {
  anInstance(this, ObservablePrototype);
  setInternalState(this, {
    type: OBSERVABLE,
    subscriber: aCallable(subscriber)
  });
};

var ObservablePrototype = $Observable.prototype;

defineBuiltIns(ObservablePrototype, {
  subscribe: function subscribe(observer) {
    var length = arguments.length;
    return new Subscription(isCallable(observer) ? {
      next: observer,
      error: length > 1 ? arguments[1] : undefined,
      complete: length > 2 ? arguments[2] : undefined
    } : isObject(observer) ? observer : {}, getObservableInternalState(this).subscriber);
  }
});

defineBuiltIn(ObservablePrototype, $$OBSERVABLE, function () { return this; });

$({ global: true, constructor: true, forced: true }, {
  Observable: $Observable
});

setSpecies(OBSERVABLE);


/***/ }),
/* 429 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = function (a, b) {
  try {
    // eslint-disable-next-line no-console -- safe
    arguments.length === 1 ? console.error(a) : console.error(a, b);
  } catch (error) { /* empty */ }
};


/***/ }),
/* 430 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var call = __webpack_require__(34);
var anObject = __webpack_require__(31);
var isConstructor = __webpack_require__(122);
var getIterator = __webpack_require__(105);
var getIteratorMethod = __webpack_require__(106);
var getMethod = __webpack_require__(38);
var iterate = __webpack_require__(100);
var wellKnownSymbol = __webpack_require__(12);

var $$OBSERVABLE = wellKnownSymbol('observable');

// `Observable.from` method
// https://github.com/tc39/proposal-observable
$({ target: 'Observable', stat: true, forced: true }, {
  from: function from(x) {
    var C = isConstructor(this) ? this : getBuiltIn('Observable');
    var observableMethod = getMethod(anObject(x), $$OBSERVABLE);
    if (observableMethod !== undefined) {
      var observable = anObject(call(observableMethod, x));
      return observable.constructor === C ? observable : new C(function (observer) {
        return observable.subscribe(observer);
      });
    }
    var iteratorMethod = getIteratorMethod(x);
    // validate that x is iterable synchronously during `from()` call
    if (iteratorMethod === undefined) getIterator(x, iteratorMethod);
    return new C(function (observer) {
      iterate(getIterator(x, iteratorMethod), function (it, stop) {
        observer.next(it);
        if (observer.closed) return stop();
      }, { IS_ITERATOR: true, INTERRUPTED: true });
      observer.complete();
    });
  }
});


/***/ }),
/* 431 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var isConstructor = __webpack_require__(122);

var Array = getBuiltIn('Array');

// `Observable.of` method
// https://github.com/tc39/proposal-observable
$({ target: 'Observable', stat: true, forced: true }, {
  of: function of() {
    var C = isConstructor(this) ? this : getBuiltIn('Observable');
    var length = arguments.length;
    var items = Array(length);
    var index = 0;
    while (index < length) items[index] = arguments[index++];
    return new C(function (observer) {
      for (var i = 0; i < length; i++) {
        observer.next(items[i]);
        if (observer.closed) return;
      } observer.complete();
    });
  }
});


/***/ }),
/* 432 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var call = __webpack_require__(34);
var createProperty = __webpack_require__(123);
var getBuiltIn = __webpack_require__(36);
var getOwnPropertyDescriptor = __webpack_require__(42);
var newPromiseCapabilityModule = __webpack_require__(236);
var perform = __webpack_require__(237);

var create = getBuiltIn('Object', 'create');
var ownKeys = getBuiltIn('Reflect', 'ownKeys');

// `Promise.allKeyed` method
// https://github.com/tc39/proposal-await-dictionary
$({ target: 'Promise', stat: true }, {
  allKeyed: function allKeyed(promises) {
    var C = this;
    var capability = newPromiseCapabilityModule.f(C);
    var resolve = capability.resolve;
    var reject = capability.reject;
    var result = perform(function () {
      var promiseResolve = aCallable(C.resolve);
      var allKeys = ownKeys(anObject(promises));
      var keys = [];
      var values = [];
      var remaining = 1;
      var counter = 0;
      var resolveResult = function () {
        var res = create(null);
        for (var j = 0; j < keys.length; j++) createProperty(res, keys[j], values[j]);
        resolve(res);
      };
      for (var i = 0; i < allKeys.length; i++) (function (key) {
        var desc = getOwnPropertyDescriptor.f(promises, key);
        if (desc && desc.enumerable) {
          var index = counter;
          var alreadyCalled = false;
          remaining++;
          keys[index] = key;
          values[index] = undefined;
          call(promiseResolve, C, promises[key]).then(function (value) {
            if (alreadyCalled) return;
            alreadyCalled = true;
            values[index] = value;
            --remaining || resolveResult();
          }, reject);
          counter++;
        }
      })(allKeys[i]);
      --remaining || resolveResult();
    });
    if (result.error) reject(result.value);
    return capability.promise;
  }
});


/***/ }),
/* 433 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var anObject = __webpack_require__(31);
var call = __webpack_require__(34);
var createProperty = __webpack_require__(123);
var getBuiltIn = __webpack_require__(36);
var getOwnPropertyDescriptor = __webpack_require__(42);
var newPromiseCapabilityModule = __webpack_require__(236);
var perform = __webpack_require__(237);

var create = getBuiltIn('Object', 'create');
var ownKeys = getBuiltIn('Reflect', 'ownKeys');

// `Promise.allSettledKeyed` method
// https://github.com/tc39/proposal-await-dictionary
$({ target: 'Promise', stat: true }, {
  allSettledKeyed: function allSettledKeyed(promises) {
    var C = this;
    var capability = newPromiseCapabilityModule.f(C);
    var resolve = capability.resolve;
    var reject = capability.reject;
    var result = perform(function () {
      var promiseResolve = aCallable(C.resolve);
      var allKeys = ownKeys(anObject(promises));
      var keys = [];
      var values = [];
      var remaining = 1;
      var counter = 0;
      var resolveResult = function () {
        var res = create(null);
        for (var j = 0; j < keys.length; j++) createProperty(res, keys[j], values[j]);
        resolve(res);
      };
      for (var i = 0; i < allKeys.length; i++) (function (key) {
        var desc = getOwnPropertyDescriptor.f(promises, key);
        if (desc && desc.enumerable) {
          var createElementResolver = function (rejection) {
            return function (value) {
              if (alreadyCalled) return;
              alreadyCalled = true;
              values[index] = rejection
                ? { status: 'rejected', reason: value }
                : { status: 'fulfilled', value: value };
              --remaining || resolveResult();
            };
          };
          var index = counter;
          var alreadyCalled = false;
          remaining++;
          keys[index] = key;
          values[index] = undefined;
          call(promiseResolve, C, promises[key]).then(createElementResolver(false), createElementResolver(true));
          counter++;
        }
      })(allKeys[i]);
      --remaining || resolveResult();
    });
    if (result.error) reject(result.value);
    return capability.promise;
  }
});


/***/ }),
/* 434 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);

var toMetadataKey = ReflectMetadataModule.toKey;
var ordinaryDefineOwnMetadata = ReflectMetadataModule.set;

// `Reflect.defineMetadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  defineMetadata: function defineMetadata(metadataKey, metadataValue, target /* , targetKey */) {
    var targetKey = arguments.length < 4 ? undefined : toMetadataKey(arguments[3]);
    ordinaryDefineOwnMetadata(metadataKey, metadataValue, anObject(target), targetKey);
  }
});


/***/ }),
/* 435 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: in core-js@4, move /modules/ dependencies to public entries for better optimization by tools like `preset-env`
__webpack_require__(367);
__webpack_require__(373);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var shared = __webpack_require__(13);

var Map = getBuiltIn('Map');
var WeakMap = getBuiltIn('WeakMap');
var $String = String;
var push = uncurryThis([].push);

var metadata = shared('metadata');
var store = metadata.store || (metadata.store = new WeakMap());

var getOrCreateMetadataMap = function (target, targetKey, create) {
  var targetMetadata = store.get(target);
  if (!targetMetadata) {
    if (!create) return;
    store.set(target, targetMetadata = new Map());
  }
  var keyMetadata = targetMetadata.get(targetKey);
  if (!keyMetadata) {
    if (!create) return;
    targetMetadata.set(targetKey, keyMetadata = new Map());
  } return keyMetadata;
};

var ordinaryHasOwnMetadata = function (MetadataKey, O, P) {
  var metadataMap = getOrCreateMetadataMap(O, P, false);
  return metadataMap === undefined ? false : metadataMap.has(MetadataKey);
};

var ordinaryGetOwnMetadata = function (MetadataKey, O, P) {
  var metadataMap = getOrCreateMetadataMap(O, P, false);
  return metadataMap === undefined ? undefined : metadataMap.get(MetadataKey);
};

var ordinaryDefineOwnMetadata = function (MetadataKey, MetadataValue, O, P) {
  getOrCreateMetadataMap(O, P, true).set(MetadataKey, MetadataValue);
};

var ordinaryOwnMetadataKeys = function (target, targetKey) {
  var metadataMap = getOrCreateMetadataMap(target, targetKey, false);
  var keys = [];
  if (metadataMap) metadataMap.forEach(function (_, key) { push(keys, key); });
  return keys;
};

var toMetadataKey = function (it) {
  return it === undefined || typeof it == 'symbol' ? it : $String(it);
};

module.exports = {
  store: store,
  getMap: getOrCreateMetadataMap,
  has: ordinaryHasOwnMetadata,
  get: ordinaryGetOwnMetadata,
  set: ordinaryDefineOwnMetadata,
  keys: ordinaryOwnMetadataKeys,
  toKey: toMetadataKey
};


/***/ }),
/* 436 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);

var toMetadataKey = ReflectMetadataModule.toKey;
var getOrCreateMetadataMap = ReflectMetadataModule.getMap;
var store = ReflectMetadataModule.store;

// `Reflect.deleteMetadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  deleteMetadata: function deleteMetadata(metadataKey, target /* , targetKey */) {
    var targetKey = arguments.length < 3 ? undefined : toMetadataKey(arguments[2]);
    var metadataMap = getOrCreateMetadataMap(anObject(target), targetKey, false);
    if (metadataMap === undefined || !metadataMap['delete'](metadataKey)) return false;
    if (metadataMap.size) return true;
    var targetMetadata = store.get(target);
    targetMetadata['delete'](targetKey);
    return !!targetMetadata.size || store['delete'](target);
  }
});


/***/ }),
/* 437 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);
var getPrototypeOf = __webpack_require__(94);

var ordinaryHasOwnMetadata = ReflectMetadataModule.has;
var ordinaryGetOwnMetadata = ReflectMetadataModule.get;
var toMetadataKey = ReflectMetadataModule.toKey;

var ordinaryGetMetadata = function (MetadataKey, O, P) {
  var hasOwn = ordinaryHasOwnMetadata(MetadataKey, O, P);
  if (hasOwn) return ordinaryGetOwnMetadata(MetadataKey, O, P);
  var parent = getPrototypeOf(O);
  return parent !== null ? ordinaryGetMetadata(MetadataKey, parent, P) : undefined;
};

// `Reflect.getMetadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  getMetadata: function getMetadata(metadataKey, target /* , targetKey */) {
    var targetKey = arguments.length < 3 ? undefined : toMetadataKey(arguments[2]);
    return ordinaryGetMetadata(metadataKey, anObject(target), targetKey);
  }
});


/***/ }),
/* 438 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);
var getPrototypeOf = __webpack_require__(94);
var $arrayUniqueBy = __webpack_require__(340);

var arrayUniqueBy = uncurryThis($arrayUniqueBy);
var concat = uncurryThis([].concat);
var ordinaryOwnMetadataKeys = ReflectMetadataModule.keys;
var toMetadataKey = ReflectMetadataModule.toKey;

var ordinaryMetadataKeys = function (O, P) {
  var oKeys = ordinaryOwnMetadataKeys(O, P);
  var parent = getPrototypeOf(O);
  if (parent === null) return oKeys;
  var pKeys = ordinaryMetadataKeys(parent, P);
  return pKeys.length ? oKeys.length ? arrayUniqueBy(concat(oKeys, pKeys)) : pKeys : oKeys;
};

// `Reflect.getMetadataKeys` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  getMetadataKeys: function getMetadataKeys(target /* , targetKey */) {
    var targetKey = arguments.length < 2 ? undefined : toMetadataKey(arguments[1]);
    return ordinaryMetadataKeys(anObject(target), targetKey);
  }
});


/***/ }),
/* 439 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);

var ordinaryGetOwnMetadata = ReflectMetadataModule.get;
var toMetadataKey = ReflectMetadataModule.toKey;

// `Reflect.getOwnMetadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  getOwnMetadata: function getOwnMetadata(metadataKey, target /* , targetKey */) {
    var targetKey = arguments.length < 3 ? undefined : toMetadataKey(arguments[2]);
    return ordinaryGetOwnMetadata(metadataKey, anObject(target), targetKey);
  }
});


/***/ }),
/* 440 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);

var ordinaryOwnMetadataKeys = ReflectMetadataModule.keys;
var toMetadataKey = ReflectMetadataModule.toKey;

// `Reflect.getOwnMetadataKeys` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  getOwnMetadataKeys: function getOwnMetadataKeys(target /* , targetKey */) {
    var targetKey = arguments.length < 2 ? undefined : toMetadataKey(arguments[1]);
    return ordinaryOwnMetadataKeys(anObject(target), targetKey);
  }
});


/***/ }),
/* 441 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);
var getPrototypeOf = __webpack_require__(94);

var ordinaryHasOwnMetadata = ReflectMetadataModule.has;
var toMetadataKey = ReflectMetadataModule.toKey;

var ordinaryHasMetadata = function (MetadataKey, O, P) {
  var hasOwn = ordinaryHasOwnMetadata(MetadataKey, O, P);
  if (hasOwn) return true;
  var parent = getPrototypeOf(O);
  return parent !== null ? ordinaryHasMetadata(MetadataKey, parent, P) : false;
};

// `Reflect.hasMetadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  hasMetadata: function hasMetadata(metadataKey, target /* , targetKey */) {
    var targetKey = arguments.length < 3 ? undefined : toMetadataKey(arguments[2]);
    return ordinaryHasMetadata(metadataKey, anObject(target), targetKey);
  }
});


/***/ }),
/* 442 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);

var ordinaryHasOwnMetadata = ReflectMetadataModule.has;
var toMetadataKey = ReflectMetadataModule.toKey;

// `Reflect.hasOwnMetadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  hasOwnMetadata: function hasOwnMetadata(metadataKey, target /* , targetKey */) {
    var targetKey = arguments.length < 3 ? undefined : toMetadataKey(arguments[2]);
    return ordinaryHasOwnMetadata(metadataKey, anObject(target), targetKey);
  }
});


/***/ }),
/* 443 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var ReflectMetadataModule = __webpack_require__(435);
var anObject = __webpack_require__(31);

var toMetadataKey = ReflectMetadataModule.toKey;
var ordinaryDefineOwnMetadata = ReflectMetadataModule.set;

// `Reflect.metadata` method
// https://github.com/rbuckton/reflect-metadata
$({ target: 'Reflect', stat: true }, {
  metadata: function metadata(metadataKey, metadataValue) {
    return function decorator(target, key) {
      ordinaryDefineOwnMetadata(metadataKey, metadataValue, anObject(target), toMetadataKey(key));
    };
  }
});


/***/ }),
/* 444 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aSet = __webpack_require__(264);
var add = __webpack_require__(265).add;

// `Set.prototype.addAll` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  addAll: function addAll(/* ...elements */) {
    var set = aSet(this);
    for (var k = 0, len = arguments.length; k < len; k++) {
      add(set, arguments[k]);
    } return set;
  }
});


/***/ }),
/* 445 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aSet = __webpack_require__(264);
var remove = __webpack_require__(265).remove;

// `Set.prototype.deleteAll` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  deleteAll: function deleteAll(/* ...elements */) {
    var collection = aSet(this);
    var allDeleted = true;
    var wasDeleted;
    for (var k = 0, len = arguments.length; k < len; k++) {
      wasDeleted = remove(collection, arguments[k]);
      allDeleted = allDeleted && wasDeleted;
    } return !!allDeleted;
  }
});


/***/ }),
/* 446 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $difference = __webpack_require__(263);

// `Set.prototype.difference` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  difference: function difference(other) {
    return call($difference, this, toSetLike(other));
  }
});


/***/ }),
/* 447 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var isCallable = __webpack_require__(29);
var isIterable = __webpack_require__(448);
var isObject = __webpack_require__(28);

var Set = getBuiltIn('Set');

var isSetLike = function (it) {
  return isObject(it)
    && typeof it.size == 'number'
    && isCallable(it.has)
    && isCallable(it.keys);
};

// fallback old -> new set methods proposal arguments
module.exports = function (it) {
  if (isSetLike(it)) return it;
  return isIterable(it) ? new Set(it) : it;
};


/***/ }),
/* 448 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var classof = __webpack_require__(22);
var wellKnownSymbol = __webpack_require__(12);

var ITERATOR = wellKnownSymbol('iterator');

module.exports = function (it) {
  return it[ITERATOR] !== undefined
    || it['@@iterator'] !== undefined
    || classof(it) === 'Arguments';
};


/***/ }),
/* 449 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aSet = __webpack_require__(264);
var iterate = __webpack_require__(267);

// `Set.prototype.every` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  every: function every(callbackfn /* , thisArg */) {
    var set = aSet(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    return iterate(set, function (value) {
      if (!boundFunction(value, value, set)) return false;
    }, true) !== false;
  }
});


/***/ }),
/* 450 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aSet = __webpack_require__(264);
var SetHelpers = __webpack_require__(265);
var iterate = __webpack_require__(267);

var Set = SetHelpers.Set;
var add = SetHelpers.add;

// `Set.prototype.filter` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  filter: function filter(callbackfn /* , thisArg */) {
    var set = aSet(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var newSet = new Set();
    iterate(set, function (value) {
      if (boundFunction(value, value, set)) add(newSet, value);
    });
    return newSet;
  }
});


/***/ }),
/* 451 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aSet = __webpack_require__(264);
var iterate = __webpack_require__(267);

// `Set.prototype.find` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  find: function find(callbackfn /* , thisArg */) {
    var set = aSet(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var result = iterate(set, function (value) {
      if (boundFunction(value, value, set)) return { value: value };
    }, true);
    return result && result.value;
  }
});


/***/ }),
/* 452 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var SetHelpers = __webpack_require__(265);
var createCollectionFrom = __webpack_require__(400);

// `Set.from` method
// https://tc39.es/proposal-setmap-offrom/#sec-set.from
$({ target: 'Set', stat: true, forced: true }, {
  from: createCollectionFrom(SetHelpers.Set, SetHelpers.add, false)
});


/***/ }),
/* 453 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $intersection = __webpack_require__(273);

// `Set.prototype.intersection` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  intersection: function intersection(other) {
    return call($intersection, this, toSetLike(other));
  }
});


/***/ }),
/* 454 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $isDisjointFrom = __webpack_require__(275);

// `Set.prototype.isDisjointFrom` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  isDisjointFrom: function isDisjointFrom(other) {
    return call($isDisjointFrom, this, toSetLike(other));
  }
});


/***/ }),
/* 455 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $isSubsetOf = __webpack_require__(277);

// `Set.prototype.isSubsetOf` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  isSubsetOf: function isSubsetOf(other) {
    return call($isSubsetOf, this, toSetLike(other));
  }
});


/***/ }),
/* 456 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $isSupersetOf = __webpack_require__(279);

// `Set.prototype.isSupersetOf` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  isSupersetOf: function isSupersetOf(other) {
    return call($isSupersetOf, this, toSetLike(other));
  }
});


/***/ }),
/* 457 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var uncurryThis = __webpack_require__(6);
var aSet = __webpack_require__(264);
var iterate = __webpack_require__(267);
var toString = __webpack_require__(84);

var arrayJoin = uncurryThis([].join);
var push = uncurryThis([].push);

// `Set.prototype.join` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  join: function join(separator) {
    var set = aSet(this);
    var sep = separator === undefined ? ',' : toString(separator);
    var array = [];
    iterate(set, function (value) {
      push(array, value);
    });
    return arrayJoin(array, sep);
  }
});


/***/ }),
/* 458 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aSet = __webpack_require__(264);
var SetHelpers = __webpack_require__(265);
var iterate = __webpack_require__(267);

var Set = SetHelpers.Set;
var add = SetHelpers.add;

// `Set.prototype.map` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  map: function map(callbackfn /* , thisArg */) {
    var set = aSet(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    var newSet = new Set();
    iterate(set, function (value) {
      add(newSet, boundFunction(value, value, set));
    });
    return newSet;
  }
});


/***/ }),
/* 459 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var SetHelpers = __webpack_require__(265);
var createCollectionOf = __webpack_require__(408);

// `Set.of` method
// https://tc39.es/proposal-setmap-offrom/#sec-set.of
$({ target: 'Set', stat: true, forced: true }, {
  of: createCollectionOf(SetHelpers.Set, SetHelpers.add, false)
});


/***/ }),
/* 460 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aCallable = __webpack_require__(39);
var aSet = __webpack_require__(264);
var iterate = __webpack_require__(267);

var $TypeError = TypeError;

// `Set.prototype.reduce` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  reduce: function reduce(callbackfn /* , initialValue */) {
    var set = aSet(this);
    var noInitial = arguments.length < 2;
    var accumulator = noInitial ? undefined : arguments[1];
    aCallable(callbackfn);
    iterate(set, function (value) {
      if (noInitial) {
        noInitial = false;
        accumulator = value;
      } else {
        accumulator = callbackfn(accumulator, value, value, set);
      }
    });
    if (noInitial) throw new $TypeError('Reduce of empty set with no initial value');
    return accumulator;
  }
});


/***/ }),
/* 461 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var bind = __webpack_require__(101);
var aSet = __webpack_require__(264);
var iterate = __webpack_require__(267);

// `Set.prototype.some` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'Set', proto: true, real: true, forced: true }, {
  some: function some(callbackfn /* , thisArg */) {
    var set = aSet(this);
    var boundFunction = bind(callbackfn, arguments.length > 1 ? arguments[1] : undefined);
    return iterate(set, function (value) {
      if (boundFunction(value, value, set)) return true;
    }, true) === true;
  }
});


/***/ }),
/* 462 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $symmetricDifference = __webpack_require__(281);

// `Set.prototype.symmetricDifference` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  symmetricDifference: function symmetricDifference(other) {
    return call($symmetricDifference, this, toSetLike(other));
  }
});


/***/ }),
/* 463 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var toSetLike = __webpack_require__(447);
var $union = __webpack_require__(284);

// `Set.prototype.union` method
// https://github.com/tc39/proposal-set-methods
// TODO: Obsolete version, remove from `core-js@4`
$({ target: 'Set', proto: true, real: true, forced: true }, {
  union: function union(other) {
    return call($union, this, toSetLike(other));
  }
});


/***/ }),
/* 464 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var cooked = __webpack_require__(465);

// `String.cooked` method
// https://github.com/tc39/proposal-string-cooked
$({ target: 'String', stat: true, forced: true }, {
  cooked: cooked
});


/***/ }),
/* 465 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var toIndexedObject = __webpack_require__(45);
var toString = __webpack_require__(84);
var lengthOfArrayLike = __webpack_require__(70);

var $TypeError = TypeError;
var push = uncurryThis([].push);
var join = uncurryThis([].join);

// `String.cooked` method
// https://tc39.es/proposal-string-cooked/
module.exports = function cooked(template /* , ...substitutions */) {
  var cookedTemplate = toIndexedObject(template);
  var literalSegments = lengthOfArrayLike(cookedTemplate);
  if (!literalSegments) return '';
  var argumentsLength = arguments.length;
  var elements = [];
  var i = 0;
  while (true) {
    var nextVal = cookedTemplate[i++];
    if (nextVal === undefined) throw new $TypeError('Incorrect template');
    push(elements, toString(nextVal));
    if (i === literalSegments) return join(elements, '');
    if (i < argumentsLength) push(elements, toString(arguments[i]));
  }
};


/***/ }),
/* 466 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var createIteratorConstructor = __webpack_require__(364);
var createIterResultObject = __webpack_require__(166);
var requireObjectCoercible = __webpack_require__(9);
var toString = __webpack_require__(84);
var InternalStateModule = __webpack_require__(56);
var StringMultibyteModule = __webpack_require__(467);

var codeAt = StringMultibyteModule.codeAt;
var charAt = StringMultibyteModule.charAt;
var STRING_ITERATOR = 'String Iterator';
var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(STRING_ITERATOR);

// TODO: unify with String#@@iterator
var $StringIterator = createIteratorConstructor(function StringIterator(string) {
  setInternalState(this, {
    type: STRING_ITERATOR,
    string: string,
    index: 0
  });
}, 'String', function next() {
  var state = getInternalState(this);
  var string = state.string;
  var index = state.index;
  var point;
  if (index >= string.length) {
    // don't keep the source string in memory
    state.string = '';
    return createIterResultObject(undefined, true);
  }
  point = charAt(string, index);
  state.index += point.length;
  return createIterResultObject({ codePoint: codeAt(point, 0), position: index }, false);
});

// `String.prototype.codePoints` method
// https://github.com/tc39/proposal-string-prototype-codepoints
$({ target: 'String', proto: true, forced: true }, {
  codePoints: function codePoints() {
    return new $StringIterator(toString(requireObjectCoercible(this)));
  }
});


/***/ }),
/* 467 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var toIntegerOrInfinity = __webpack_require__(68);
var toString = __webpack_require__(84);
var requireObjectCoercible = __webpack_require__(9);

var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var stringSlice = uncurryThis(''.slice);

var createMethod = function (CONVERT_TO_STRING) {
  return function ($this, pos) {
    var S = toString(requireObjectCoercible($this));
    var position = toIntegerOrInfinity(pos);
    var size = S.length;
    var first, second;
    if (position < 0 || position >= size) return CONVERT_TO_STRING ? '' : undefined;
    first = charCodeAt(S, position);
    return first < 0xD800 || first > 0xDBFF || position + 1 === size
      || (second = charCodeAt(S, position + 1)) < 0xDC00 || second > 0xDFFF
        ? CONVERT_TO_STRING
          ? charAt(S, position)
          : first
        : CONVERT_TO_STRING
          ? stringSlice(S, position, position + 2)
          : (first - 0xD800 << 10) + (second - 0xDC00) + 0x10000;
  };
};

module.exports = {
  // `String.prototype.codePointAt` method
  // https://tc39.es/ecma262/#sec-string.prototype.codepointat
  codeAt: createMethod(false),
  // `String.prototype.at` method
  // https://github.com/mathiasbynens/String.prototype.at
  charAt: createMethod(true)
};


/***/ }),
/* 468 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var FREEZING = __webpack_require__(212);
var $ = __webpack_require__(50);
var makeBuiltIn = __webpack_require__(53);
var uncurryThis = __webpack_require__(6);
var apply = __webpack_require__(75);
var anObject = __webpack_require__(31);
var toObject = __webpack_require__(46);
var isCallable = __webpack_require__(29);
var lengthOfArrayLike = __webpack_require__(70);
var defineProperty = __webpack_require__(24).f;
var createArrayFromList = __webpack_require__(198);
var WeakMapHelpers = __webpack_require__(323);
var cooked = __webpack_require__(465);
var parse = __webpack_require__(469);
var whitespaces = __webpack_require__(258);

var DedentMap = new WeakMapHelpers.WeakMap();
var weakMapGet = WeakMapHelpers.get;
var weakMapHas = WeakMapHelpers.has;
var weakMapSet = WeakMapHelpers.set;

var $Array = Array;
var $TypeError = TypeError;
// eslint-disable-next-line es/no-object-freeze -- safe
var freeze = Object.freeze || Object;
// eslint-disable-next-line es/no-object-isfrozen -- safe
var isFrozen = Object.isFrozen;
var min = Math.min;
var charAt = uncurryThis(''.charAt);
var stringSlice = uncurryThis(''.slice);
var exec = uncurryThis(/./.exec);

var NEW_LINE = /[\n\u2028\u2029]|\r\n?/g;
var LEADING_WHITESPACE = RegExp('^[' + whitespaces + ']*');
var NON_WHITESPACE = RegExp('[^' + whitespaces + ']');
var INVALID_TAG = 'Invalid tag';
var INVALID_OPENING_LINE = 'Invalid opening line';
var INVALID_CLOSING_LINE = 'Invalid closing line';

var dedentTemplateStringsArray = function (template) {
  var rawInput = anObject(template.raw);
  // https://github.com/tc39/proposal-string-dedent/issues/75
  if (FREEZING && !isFrozen(rawInput)) throw new $TypeError('Raw template should be frozen');
  if (weakMapHas(DedentMap, rawInput)) return weakMapGet(DedentMap, rawInput);
  var raw = dedentStringsArray(rawInput);
  var cookedArr = cookStrings(raw);
  defineProperty(cookedArr, 'raw', {
    value: freeze(raw)
  });
  freeze(cookedArr);
  weakMapSet(DedentMap, rawInput, cookedArr);
  return cookedArr;
};

var dedentStringsArray = function (template) {
  var t = toObject(template);
  var length = lengthOfArrayLike(t);
  var blocks = [];
  var dedented = [];
  var i = 0;
  var lines, common, quasi, k, match, start;

  if (!length) throw new $TypeError(INVALID_TAG);

  for (; i < length; i++) {
    var element = t[i];
    if (typeof element != 'string') throw new $TypeError(INVALID_TAG);
    lines = [];
    start = NEW_LINE.lastIndex = 0;
    while (match = exec(NEW_LINE, element)) {
      lines[lines.length] = stringSlice(element, start, match.index);
      lines[lines.length] = match[0];
      start = NEW_LINE.lastIndex;
    }
    lines[lines.length] = stringSlice(element, start);
    blocks[i] = lines;
  }

  for (i = 0; i < length; i++) {
    var lastSplit = i + 1 === length;
    lines = blocks[i];
    if (i === 0) {
      if (lines.length === 1 || lines[0].length > 0) {
        throw new $TypeError(INVALID_OPENING_LINE);
      }
      lines[1] = '';
    }
    if (lastSplit) {
      if (lines.length === 1 || exec(NON_WHITESPACE, lines[lines.length - 1])) {
        throw new $TypeError(INVALID_CLOSING_LINE);
      }
      lines[lines.length - 2] = '';
      lines[lines.length - 1] = '';
    }

    for (var j = 2; j < lines.length; j += 2) {
      var text = lines[j];
      var lineContainsTemplateExpression = j + 1 === lines.length && !lastSplit;
      var leading = exec(LEADING_WHITESPACE, text)[0];
      if (!lineContainsTemplateExpression && leading.length === text.length) {
        lines[j] = '';
        continue;
      }
      common = commonLeadingIndentation(leading, common);
    }
  }

  var count = common ? common.length : 0;

  for (i = 0; i < length; i++) {
    lines = blocks[i];
    quasi = lines[0];
    k = 1;
    for (; k < lines.length; k += 2) {
      quasi += lines[k] + stringSlice(lines[k + 1], count);
    }
    dedented[i] = quasi;
  }

  return dedented;
};

var commonLeadingIndentation = function (a, b) {
  if (b === undefined || a === b) return a;
  var i = 0;
  for (var len = min(a.length, b.length); i < len; i++) {
    if (charAt(a, i) !== charAt(b, i)) break;
  }
  return stringSlice(a, 0, i);
};

var cookStrings = function (raw) {
  var i = 0;
  var length = raw.length;
  var result = $Array(length);
  for (; i < length; i++) {
    result[i] = parse(raw[i]);
  } return result;
};

var makeDedentTag = function (tag) {
  return makeBuiltIn(function (template /* , ...substitutions */) {
    var args = createArrayFromList(arguments);
    args[0] = dedentTemplateStringsArray(anObject(template));
    return apply(tag, this, args);
  }, '');
};

var cookedDedentTag = makeDedentTag(cooked);

// `String.dedent` method
// https://github.com/tc39/proposal-string-dedent
$({ target: 'String', stat: true, forced: true }, {
  dedent: function dedent(templateOrFn /* , ...substitutions */) {
    anObject(templateOrFn);
    if (isCallable(templateOrFn)) return makeDedentTag(templateOrFn);
    return apply(cookedDedentTag, this, arguments);
  }
});


/***/ }),
/* 469 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// adapted from https://github.com/jridgewell/string-dedent
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var hexDigitToInt = __webpack_require__(316);

var fromCharCode = String.fromCharCode;
var fromCodePoint = getBuiltIn('String', 'fromCodePoint');
var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var stringIndexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);

var ZERO_CODE = 48;
var NINE_CODE = 57;

var isDigit = function (str, index) {
  var c = charCodeAt(str, index);
  return c >= ZERO_CODE && c <= NINE_CODE;
};

var parseHex = function (str, index, end) {
  if (end > str.length || index >= end) return -1;
  var n = 0;
  for (; index < end; index++) {
    var c = hexDigitToInt(charCodeAt(str, index));
    if (c === -1) return -1;
    n = n * 16 + c;
  }
  return n;
};

module.exports = function (raw) {
  var out = '';
  var start = 0;
  var i, n;
  // Normalize literal CR / CRLF before cooking, preserving escaped `\r`.
  while ((i = stringIndexOf(raw, '\r', start)) > -1) {
    out += stringSlice(raw, start, i) + '\n';
    start = i + (charAt(raw, i + 1) === '\n' ? 2 : 1);
  }
  if (start) raw = out + stringSlice(raw, start);
  out = '';
  start = i = 0;
  // We need to find every backslash escape sequence, and cook the escape into a real char.
  while ((i = stringIndexOf(raw, '\\', i)) > -1) {
    out += stringSlice(raw, start, i);
    // If the backslash is the last char of the string, then it was an invalid sequence.
    // This can't actually happen in a tagged template literal, but could happen if you manually
    // invoked the tag with an array.
    if (++i === raw.length) return;
    var next = charAt(raw, i++);
    switch (next) {
      // Escaped control codes need to be individually processed.
      case 'b':
        out += '\b';
        break;
      case 't':
        out += '\t';
        break;
      case 'n':
        out += '\n';
        break;
      case 'v':
        out += '\u000B';
        break;
      case 'f':
        out += '\f';
        break;
      case 'r':
        out += '\r';
        break;
      // Escaped line terminators just skip the char.
      case '\n':
      case '\u2028':
      case '\u2029':
        break;
      // `\0` is a null control char, but `\0` followed by another digit is an illegal octal escape.
      case '0':
        if (isDigit(raw, i)) return;
        out += '\0';
        break;
      // Hex escapes must contain 2 hex chars.
      case 'x':
        n = parseHex(raw, i, i + 2);
        if (n === -1) return;
        i += 2;
        out += fromCharCode(n);
        break;
      // Unicode escapes contain either 4 chars, or an unlimited number between `{` and `}`.
      // The hex value must not overflow 0x10FFFF.
      case 'u':
        if (i < raw.length && charAt(raw, i) === '{') {
          var end = stringIndexOf(raw, '}', ++i);
          if (end === -1) return;
          n = parseHex(raw, i, end);
          i = end + 1;
        } else {
          n = parseHex(raw, i, i + 4);
          i += 4;
        }
        if (n === -1 || n > 0x10FFFF) return;
        out += fromCodePoint(n);
        break;
      default:
        if (isDigit(next, 0)) return;
        out += next;
    }
    start = i;
  }
  return out + stringSlice(raw, start);
};


/***/ }),
/* 470 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineWellKnownSymbol = __webpack_require__(3);

// `Symbol.customMatcher` well-known symbol
// https://github.com/tc39/proposal-pattern-matching
defineWellKnownSymbol('customMatcher');


/***/ }),
/* 471 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isRegisteredSymbol = __webpack_require__(472);

// `Symbol.isRegisteredSymbol` method
// https://tc39.es/proposal-symbol-predicates/#sec-symbol-isregisteredsymbol
$({ target: 'Symbol', stat: true }, {
  isRegisteredSymbol: isRegisteredSymbol
});


/***/ }),
/* 472 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);

var Symbol = getBuiltIn('Symbol');
var keyFor = Symbol.keyFor;
var thisSymbolValue = uncurryThis(Symbol.prototype.valueOf);

// `Symbol.isRegisteredSymbol` method
// https://tc39.es/proposal-symbol-predicates/#sec-symbol-isregisteredsymbol
module.exports = Symbol.isRegisteredSymbol || function isRegisteredSymbol(value) {
  try {
    return keyFor(thisSymbolValue(value)) !== undefined;
  } catch (error) {
    return false;
  }
};


/***/ }),
/* 473 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isRegisteredSymbol = __webpack_require__(472);

// `Symbol.isRegistered` method
// obsolete version of https://tc39.es/proposal-symbol-predicates/#sec-symbol-isregisteredsymbol
$({ target: 'Symbol', stat: true, name: 'isRegisteredSymbol' }, {
  isRegistered: isRegisteredSymbol
});


/***/ }),
/* 474 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isWellKnownSymbol = __webpack_require__(475);

// `Symbol.isWellKnownSymbol` method
// https://tc39.es/proposal-symbol-predicates/#sec-symbol-iswellknownsymbol
// We should patch it for newly added well-known symbols. If it's not required, this module just will not be injected
$({ target: 'Symbol', stat: true, forced: true }, {
  isWellKnownSymbol: isWellKnownSymbol
});


/***/ }),
/* 475 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var shared = __webpack_require__(13);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var isSymbol = __webpack_require__(35);
var wellKnownSymbol = __webpack_require__(12);

var Symbol = getBuiltIn('Symbol');
var $isWellKnownSymbol = Symbol.isWellKnownSymbol;
var getOwnPropertyNames = getBuiltIn('Object', 'getOwnPropertyNames');
var thisSymbolValue = uncurryThis(Symbol.prototype.valueOf);
var WellKnownSymbolsStore = shared('wks');

for (var i = 0, symbolKeys = getOwnPropertyNames(Symbol), symbolKeysLength = symbolKeys.length; i < symbolKeysLength; i++) {
  // some old engines throws on access to some keys like `arguments` or `caller`
  try {
    var symbolKey = symbolKeys[i];
    if (isSymbol(Symbol[symbolKey])) wellKnownSymbol(symbolKey);
  } catch (error) { /* empty */ }
}

// `Symbol.isWellKnownSymbol` method
// https://tc39.es/proposal-symbol-predicates/#sec-symbol-iswellknownsymbol
// We should patch it for newly added well-known symbols. If it's not required, this module just will not be injected
module.exports = function isWellKnownSymbol(value) {
  if ($isWellKnownSymbol && $isWellKnownSymbol(value)) return true;
  try {
    var symbol = thisSymbolValue(value);
    for (var j = 0, keys = getOwnPropertyNames(WellKnownSymbolsStore), keysLength = keys.length; j < keysLength; j++) {
      // eslint-disable-next-line eqeqeq -- polyfilled symbols case
      if (WellKnownSymbolsStore[keys[j]] == symbol) return true;
    }
  } catch (error) { /* empty */ }
  return false;
};


/***/ }),
/* 476 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var isWellKnownSymbol = __webpack_require__(475);

// `Symbol.isWellKnown` method
// obsolete version of https://tc39.es/proposal-symbol-predicates/#sec-symbol-iswellknownsymbol
// We should patch it for newly added well-known symbols. If it's not required, this module just will not be injected
$({ target: 'Symbol', stat: true, name: 'isWellKnownSymbol', forced: true }, {
  isWellKnown: isWellKnownSymbol
});


/***/ }),
/* 477 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineWellKnownSymbol = __webpack_require__(3);

// `Symbol.matcher` well-known symbol
// https://github.com/tc39/proposal-pattern-matching
defineWellKnownSymbol('matcher');


/***/ }),
/* 478 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineWellKnownSymbol = __webpack_require__(3);

// `Symbol.metadata` well-known symbol
// https://github.com/tc39/proposal-decorators
defineWellKnownSymbol('metadata');


/***/ }),
/* 479 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var defineWellKnownSymbol = __webpack_require__(3);

// `Symbol.metadataKey` well-known symbol
// https://github.com/tc39/proposal-decorator-metadata
defineWellKnownSymbol('metadataKey');


/***/ }),
/* 480 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineWellKnownSymbol = __webpack_require__(3);

// `Symbol.observable` well-known symbol
// https://github.com/tc39/proposal-observable
defineWellKnownSymbol('observable');


/***/ }),
/* 481 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var getBuiltIn = __webpack_require__(36);
var aConstructor = __webpack_require__(482);
var arrayFromAsync = __webpack_require__(245);
var ArrayBufferViewCore = __webpack_require__(293);
var arrayFromConstructorAndList = __webpack_require__(306);

var aTypedArrayConstructor = ArrayBufferViewCore.aTypedArrayConstructor;
var exportTypedArrayStaticMethod = ArrayBufferViewCore.exportTypedArrayStaticMethod;

// `%TypedArray%.fromAsync` method
// https://github.com/tc39/proposal-array-from-async
exportTypedArrayStaticMethod('fromAsync', function fromAsync(asyncItems /* , mapfn = undefined, thisArg = undefined */) {
  var C = this;
  var argumentsLength = arguments.length;
  var mapfn = argumentsLength > 1 ? arguments[1] : undefined;
  var thisArg = argumentsLength > 2 ? arguments[2] : undefined;
  return new (getBuiltIn('Promise'))(function (resolve) {
    aConstructor(C);
    resolve(arrayFromAsync(asyncItems, mapfn, thisArg));
  }).then(function (list) {
    return arrayFromConstructorAndList(aTypedArrayConstructor(C), list);
  });
}, true);


/***/ }),
/* 482 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var isConstructor = __webpack_require__(122);
var tryToString = __webpack_require__(40);

var $TypeError = TypeError;

// `Assert: IsConstructor(argument) is true`
module.exports = function (argument) {
  if (isConstructor(argument)) return argument;
  throw new $TypeError(tryToString(argument) + ' is not a constructor');
};


/***/ }),
/* 483 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var ArrayBufferViewCore = __webpack_require__(293);
var $filterReject = __webpack_require__(328).filterReject;
var fromSameTypeAndList = __webpack_require__(484);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// `%TypedArray%.prototype.filterReject` method
// https://github.com/tc39/proposal-array-filtering
exportTypedArrayMethod('filterReject', function filterReject(callbackfn /* , thisArg */) {
  var list = $filterReject(aTypedArray(this), callbackfn, arguments.length > 1 ? arguments[1] : undefined);
  return fromSameTypeAndList(this, list);
}, true);


/***/ }),
/* 484 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var arrayFromConstructorAndList = __webpack_require__(306);
var getTypedArrayConstructor = __webpack_require__(293).getTypedArrayConstructor;

module.exports = function (instance, list) {
  return arrayFromConstructorAndList(getTypedArrayConstructor(instance), list);
};


/***/ }),
/* 485 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var ArrayBufferViewCore = __webpack_require__(293);
var $group = __webpack_require__(330);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;

// `%TypedArray%.prototype.groupBy` method
// https://github.com/tc39/proposal-array-grouping
exportTypedArrayMethod('groupBy', function groupBy(callbackfn /* , thisArg */) {
  var thisArg = arguments.length > 1 ? arguments[1] : undefined;
  return $group(aTypedArray(this), callbackfn, thisArg, getTypedArrayConstructor);
}, true);


/***/ }),
/* 486 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove from `core-js@4`
var ArrayBufferViewCore = __webpack_require__(293);
var lengthOfArrayLike = __webpack_require__(70);
var isBigIntArray = __webpack_require__(298);
var toAbsoluteIndex = __webpack_require__(67);
var toBigInt = __webpack_require__(308);
var toIntegerOrInfinity = __webpack_require__(68);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var max = Math.max;
var min = Math.min;

// `%TypedArray%.prototype.toSpliced` method
// https://github.com/tc39/proposal-change-array-by-copy/issues/88
exportTypedArrayMethod('toSpliced', function toSpliced(start, deleteCount /* , ...items */) {
  var O = aTypedArray(this);
  var C = getTypedArrayConstructor(O);
  var len = lengthOfArrayLike(O);
  var actualStart = toAbsoluteIndex(start, len);
  var argumentsLength = arguments.length;
  var k = 0;
  var insertCount, actualDeleteCount, thisIsBigIntArray, convertedItems, value, newLen, A;
  if (argumentsLength === 0) {
    insertCount = actualDeleteCount = 0;
  } else if (argumentsLength === 1) {
    insertCount = 0;
    actualDeleteCount = len - actualStart;
  } else {
    actualDeleteCount = min(max(toIntegerOrInfinity(deleteCount), 0), len - actualStart);
    insertCount = argumentsLength - 2;
    if (insertCount) {
      convertedItems = new C(insertCount);
      thisIsBigIntArray = isBigIntArray(convertedItems);
      for (var i = 2; i < argumentsLength; i++) {
        value = arguments[i];
        // FF30- typed arrays doesn't properly convert objects to typed array values
        convertedItems[i - 2] = thisIsBigIntArray ? toBigInt(value) : +value;
      }
    }
  }
  newLen = len + insertCount - actualDeleteCount;
  A = new C(newLen);

  for (; k < actualStart; k++) A[k] = O[k];
  for (; k < actualStart + insertCount; k++) A[k] = convertedItems[k - actualStart];
  for (; k < newLen; k++) A[k] = O[k + actualDeleteCount - insertCount];

  return A;
}, true);


/***/ }),
/* 487 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);
var ArrayBufferViewCore = __webpack_require__(293);
var arrayFromConstructorAndList = __webpack_require__(306);
var $arrayUniqueBy = __webpack_require__(340);

var aTypedArray = ArrayBufferViewCore.aTypedArray;
var getTypedArrayConstructor = ArrayBufferViewCore.getTypedArrayConstructor;
var exportTypedArrayMethod = ArrayBufferViewCore.exportTypedArrayMethod;
var arrayUniqueBy = uncurryThis($arrayUniqueBy);

// `%TypedArray%.prototype.uniqueBy` method
// https://github.com/tc39/proposal-array-unique
exportTypedArrayMethod('uniqueBy', function uniqueBy(resolver) {
  aTypedArray(this);
  return arrayFromConstructorAndList(getTypedArrayConstructor(this), arrayUniqueBy(this, resolver));
}, true);


/***/ }),
/* 488 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aWeakMap = __webpack_require__(325);
var remove = __webpack_require__(323).remove;

// `WeakMap.prototype.deleteAll` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'WeakMap', proto: true, real: true, forced: true }, {
  deleteAll: function deleteAll(/* ...elements */) {
    var collection = aWeakMap(this);
    var allDeleted = true;
    var wasDeleted;
    for (var k = 0, len = arguments.length; k < len; k++) {
      wasDeleted = remove(collection, arguments[k]);
      allDeleted = allDeleted && wasDeleted;
    } return !!allDeleted;
  }
});


/***/ }),
/* 489 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var WeakMapHelpers = __webpack_require__(323);
var createCollectionFrom = __webpack_require__(400);

// `WeakMap.from` method
// https://tc39.es/proposal-setmap-offrom/#sec-weakmap.from
$({ target: 'WeakMap', stat: true, forced: true }, {
  from: createCollectionFrom(WeakMapHelpers.WeakMap, WeakMapHelpers.set, true)
});


/***/ }),
/* 490 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var WeakMapHelpers = __webpack_require__(323);
var createCollectionOf = __webpack_require__(408);

// `WeakMap.of` method
// https://tc39.es/proposal-setmap-offrom/#sec-weakmap.of
$({ target: 'WeakMap', stat: true, forced: true }, {
  of: createCollectionOf(WeakMapHelpers.WeakMap, WeakMapHelpers.set, true)
});


/***/ }),
/* 491 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aWeakMap = __webpack_require__(325);
var WeakMapHelpers = __webpack_require__(323);

var get = WeakMapHelpers.get;
var has = WeakMapHelpers.has;
var set = WeakMapHelpers.set;

// `WeakMap.prototype.emplace` method
// https://github.com/tc39/proposal-upsert
$({ target: 'WeakMap', proto: true, real: true, forced: true }, {
  emplace: function emplace(key, handler) {
    var map = aWeakMap(this);
    var value, inserted;
    if (has(map, key)) {
      value = get(map, key);
      if ('update' in handler) {
        value = handler.update(value, key, map);
        set(map, key, value);
      } return value;
    }
    inserted = handler.insert(key, map);
    set(map, key, inserted);
    return inserted;
  }
});


/***/ }),
/* 492 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aWeakSet = __webpack_require__(493);
var add = __webpack_require__(494).add;

// `WeakSet.prototype.addAll` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'WeakSet', proto: true, real: true, forced: true }, {
  addAll: function addAll(/* ...elements */) {
    var set = aWeakSet(this);
    for (var k = 0, len = arguments.length; k < len; k++) {
      add(set, arguments[k]);
    } return set;
  }
});


/***/ }),
/* 493 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var has = __webpack_require__(494).has;

// Perform ? RequireInternalSlot(M, [[WeakSetData]])
module.exports = function (it) {
  has(it);
  return it;
};


/***/ }),
/* 494 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(6);

// eslint-disable-next-line es/no-weak-set -- safe
var WeakSetPrototype = WeakSet.prototype;

module.exports = {
  // eslint-disable-next-line es/no-weak-set -- safe
  WeakSet: WeakSet,
  add: uncurryThis(WeakSetPrototype.add),
  has: uncurryThis(WeakSetPrototype.has),
  remove: uncurryThis(WeakSetPrototype['delete'])
};


/***/ }),
/* 495 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var aWeakSet = __webpack_require__(493);
var remove = __webpack_require__(494).remove;

// `WeakSet.prototype.deleteAll` method
// https://github.com/tc39/proposal-collection-methods
$({ target: 'WeakSet', proto: true, real: true, forced: true }, {
  deleteAll: function deleteAll(/* ...elements */) {
    var collection = aWeakSet(this);
    var allDeleted = true;
    var wasDeleted;
    for (var k = 0, len = arguments.length; k < len; k++) {
      wasDeleted = remove(collection, arguments[k]);
      allDeleted = allDeleted && wasDeleted;
    } return !!allDeleted;
  }
});


/***/ }),
/* 496 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var WeakSetHelpers = __webpack_require__(494);
var createCollectionFrom = __webpack_require__(400);

// `WeakSet.from` method
// https://tc39.es/proposal-setmap-offrom/#sec-weakset.from
$({ target: 'WeakSet', stat: true, forced: true }, {
  from: createCollectionFrom(WeakSetHelpers.WeakSet, WeakSetHelpers.add, false)
});


/***/ }),
/* 497 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var WeakSetHelpers = __webpack_require__(494);
var createCollectionOf = __webpack_require__(408);

// `WeakSet.of` method
// https://tc39.es/proposal-setmap-offrom/#sec-weakset.of
$({ target: 'WeakSet', stat: true, forced: true }, {
  of: createCollectionOf(WeakSetHelpers.WeakSet, WeakSetHelpers.add, false)
});


/***/ }),
/* 498 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var call = __webpack_require__(34);
var fails = __webpack_require__(8);
var toString = __webpack_require__(84);
var validateArgumentsLength = __webpack_require__(499);
var c2i = __webpack_require__(311).c2i;

var disallowed = /[^\d+/a-z]/i;
var whitespaces = /[\t\n\f\r ]+/g;
var finalEq = /[=]{1,2}$/;

var $atob = getBuiltIn('atob');
var $Array = Array;
var fromCharCode = String.fromCharCode;
var charAt = uncurryThis(''.charAt);
var replace = uncurryThis(''.replace);
var join = uncurryThis([].join);
var exec = uncurryThis(disallowed.exec);

var BASIC = !!$atob && !fails(function () {
  return $atob('aGk=') !== 'hi';
});

var NO_SPACES_IGNORE = BASIC && fails(function () {
  return $atob(' ') !== '';
});

// The vertical tab is ignored as a whitespace in Safari < 14
var VERTICAL_TAB_IGNORE = BASIC && !fails(function () {
  $atob('\u000B');
});

// Incorrect error in Deno < 1.7 / Bun < 0.5.9 / Hermes
var INCORRECT_ENCODING = BASIC && fails(function () {
  try {
    $atob('a');
  } catch (error) {
    return error.name !== 'InvalidCharacterError';
  }
  return true;
});

// Incorrect padding is accepted in NodeJS < 18.11
var INCORRECT_PADDING = BASIC && (!fails(function () {
  $atob('ab=c');
}) || !fails(function () {
  $atob('YQ=');
}));

var NO_ARG_RECEIVING_CHECK = BASIC && fails(function () {
  try {
    $atob();
  } catch (error) {
    return !(error instanceof TypeError);
  }
  return true;
});

var WRONG_ARITY = BASIC && $atob.length !== 1;

var CORRECT_DECODING = BASIC && !NO_SPACES_IGNORE && !VERTICAL_TAB_IGNORE && !INCORRECT_ENCODING && !INCORRECT_PADDING;

var FORCED = !CORRECT_DECODING || NO_ARG_RECEIVING_CHECK || WRONG_ARITY;

// `atob` method
// https://html.spec.whatwg.org/multipage/webappapis.html#dom-atob
$({ global: true, bind: true, enumerable: true, forced: FORCED }, {
  atob: function atob(data) {
    validateArgumentsLength(arguments.length, 1);
    // `webpack` dev server bug on IE global methods - use call(fn, global, ...)
    if (CORRECT_DECODING) return call($atob, globalThis, data);
    var string = replace(toString(data), whitespaces, '');
    var position = 0;
    var bc = 0;
    var length, chr, bs;
    if (!(string.length & 3)) {
      string = replace(string, finalEq, '');
    }
    length = string.length;
    var lenmod = length & 3;
    if (lenmod === 1 || exec(disallowed, string)) {
      throw new (getBuiltIn('DOMException'))('The string is not correctly encoded', 'InvalidCharacterError');
    }
    // (length >> 2) is equivalent for length / 4 floored; * 3 then multiplies the
    // number of bytes for full quanta
    // lenmod is length % 4; if there's 2 or 3 bytes it's 1 or 2 bytes of extra output
    // respectively, so -1, however use a ternary to ensure 0 does not get -1 onto length
    var output = new $Array((length >> 2) * 3 + (lenmod ? lenmod - 1 : 0));
    var outputIndex = 0;
    while (position < length) {
      chr = charAt(string, position++);
      bs = bc & 3 ? (bs << 6) + c2i[chr] : c2i[chr];
      if (bc++ & 3) output[outputIndex++] = fromCharCode(255 & bs >> (-2 * bc & 6));
    }
    return join(output, '');
  }
});


/***/ }),
/* 499 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $TypeError = TypeError;

module.exports = function (passed, required) {
  if (passed < required) throw new $TypeError('Not enough arguments');
  return passed;
};


/***/ }),
/* 500 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var call = __webpack_require__(34);
var fails = __webpack_require__(8);
var toString = __webpack_require__(84);
var validateArgumentsLength = __webpack_require__(499);
var i2c = __webpack_require__(311).i2c;

var $btoa = getBuiltIn('btoa');
var $Array = Array;
var join = uncurryThis([].join);
var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);

var BASIC = !!$btoa && !fails(function () {
  return $btoa('hi') !== 'aGk=';
});

// Deno < 1.7.5 and Bun < 0.5.9 throw an incorrect error
var INCORRECT_ENCODING = BASIC && fails(function () {
  try {
    $btoa('\u0100');
  } catch (error) {
    return error.name !== 'InvalidCharacterError';
  }
  return true;
});

var NO_ARG_RECEIVING_CHECK = BASIC && !fails(function () {
  $btoa();
});

var WRONG_ARG_CONVERSION = BASIC && fails(function () {
  return $btoa(null) !== 'bnVsbA==';
});

var WRONG_ARITY = BASIC && $btoa.length !== 1;

var FORCED = !BASIC || INCORRECT_ENCODING || NO_ARG_RECEIVING_CHECK || WRONG_ARG_CONVERSION || WRONG_ARITY;

// `btoa` method
// https://html.spec.whatwg.org/multipage/webappapis.html#dom-btoa
$({ global: true, bind: true, enumerable: true, forced: FORCED }, {
  btoa: function btoa(data) {
    validateArgumentsLength(arguments.length, 1);
    // `webpack` dev server bug on IE global methods - use call(fn, global, ...)
    if (BASIC && !INCORRECT_ENCODING) return call($btoa, globalThis, toString(data));
    var string = toString(data);
    // (string.length + 2) / 3) and then truncating to integer
    // does the ceil automatically.  << 2 will truncate the integer
    // while also doing *4.  ceil(length / 3) quanta, 4 bytes output
    // per quanta for base64.
    var output = new $Array((string.length + 2) / 3 << 2);
    var outputIndex = 0;
    var position = 0;
    var map = i2c;
    var block, charCode;
    while (charAt(string, position) || (map = '=', position % 1)) {
      charCode = charCodeAt(string, position += 3 / 4);
      if (charCode > 0xFF) {
        throw new (getBuiltIn('DOMException'))('The string contains characters outside of the Latin1 range', 'InvalidCharacterError');
      }
      block = block << 8 | charCode;
      output[outputIndex++] = charAt(map, 63 & block >> 8 - position % 1 * 8);
    } return join(output, '');
  }
});


/***/ }),
/* 501 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var postMessage = __webpack_require__(146);
var fails = __webpack_require__(8);
var create = __webpack_require__(96);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var createPropertyDescriptor = __webpack_require__(44);
var defineProperty = __webpack_require__(24).f;
var defineBuiltIn = __webpack_require__(52);
var defineBuiltInAccessor = __webpack_require__(142);
var hasOwn = __webpack_require__(5);
var anInstance = __webpack_require__(158);
var anObject = __webpack_require__(31);
var errorToString = __webpack_require__(502);
var normalizeStringArgument = __webpack_require__(83);
var DOMExceptionConstants = __webpack_require__(503);
var clearErrorStack = __webpack_require__(87);
var ERROR_STACK_INSTALLABLE = __webpack_require__(88);
var InternalStateModule = __webpack_require__(56);
var DESCRIPTORS = __webpack_require__(25);
var IS_PURE = __webpack_require__(15);

var DOM_EXCEPTION = 'DOMException';
var DATA_CLONE_ERR = 'DATA_CLONE_ERR';
var DATA_CLONE_ERROR = 'DataCloneError';
var Error = clearErrorStack.UnwrappedError || getBuiltIn('Error');
var isError = globalThis.Error && globalThis.Error.isError;
var USE_ERROR = !!(setPrototypeOf && isError && !isError.sham);
// NodeJS < 17.0 does not expose `DOMException` to global
var NativeDOMException = getBuiltIn(DOM_EXCEPTION) || (function () {
  try {
    // eslint-disable-next-line es/no-weak-map -- safe
    postMessage(new WeakMap());
  } catch (error) {
    if (error.name === DATA_CLONE_ERROR && error.code === 25) return error.constructor;
  }
})();
var NativeDOMExceptionPrototype = NativeDOMException && NativeDOMException.prototype;
var ErrorPrototype = Error.prototype;
var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(DOM_EXCEPTION);

var codeFor = function (name) {
  return hasOwn(DOMExceptionConstants, name) && DOMExceptionConstants[name].m ? DOMExceptionConstants[name].c : 0;
};

var $DOMException = function DOMException() {
  anInstance(this, DOMExceptionPrototype);
  var argumentsLength = arguments.length;
  var message = normalizeStringArgument(argumentsLength < 1 ? undefined : arguments[0]);
  var name = normalizeStringArgument(argumentsLength < 2 ? undefined : arguments[1], 'Error');
  var code = codeFor(name);
  var that = USE_ERROR ? setPrototypeOf(new Error(), getPrototypeOf(this)) : this;
  setInternalState(that, {
    type: DOM_EXCEPTION,
    name: name,
    message: message,
    code: code
  });
  if (!DESCRIPTORS) {
    that.name = name;
    that.message = message;
    that.code = code;
  } else if (USE_ERROR && hasOwn(that, 'message')) {
    // Safari 5.1 creates an own `message` property on `new Error()` that shadows the prototype getter
    delete that.message;
  }
  if (ERROR_STACK_INSTALLABLE) {
    var error = new Error(message);
    error.name = name;
    // V8 5.4-11.4 formats the existing lazy `stack` on `defineProperty`, invoking subclass `name`/`message` getters
    if (USE_ERROR) delete that.stack;
    defineProperty(that, 'stack', createPropertyDescriptor(1, clearErrorStack(error.stack, 1, name + message)));
  }
  return that;
};

var DOMExceptionPrototype = $DOMException.prototype = create(ErrorPrototype);

var createGetterDescriptor = function (get) {
  return { enumerable: true, configurable: true, get: get };
};

var getterFor = function (key) {
  return createGetterDescriptor(function () {
    return getInternalState(this)[key];
  });
};

if (DESCRIPTORS) {
  // `DOMException.prototype.code` getter
  defineBuiltInAccessor(DOMExceptionPrototype, 'code', getterFor('code'));
  // `DOMException.prototype.message` getter
  defineBuiltInAccessor(DOMExceptionPrototype, 'message', getterFor('message'));
  // `DOMException.prototype.name` getter
  defineBuiltInAccessor(DOMExceptionPrototype, 'name', getterFor('name'));
}

defineProperty(DOMExceptionPrototype, 'constructor', createPropertyDescriptor(1, $DOMException));

// FF36- DOMException is a function, but can't be constructed
var INCORRECT_CONSTRUCTOR = fails(function () {
  return !(new NativeDOMException() instanceof Error);
});

// Safari 10.1 / Chrome 32- / IE8- DOMException.prototype.toString bugs
var INCORRECT_TO_STRING = INCORRECT_CONSTRUCTOR || fails(function () {
  return ErrorPrototype.toString !== errorToString || String(new NativeDOMException(1, 2)) !== '2: 1';
});

// Deno 1.6.3- DOMException.prototype.code just missed
var INCORRECT_CODE = INCORRECT_CONSTRUCTOR || fails(function () {
  return new NativeDOMException(1, DATA_CLONE_ERROR).code !== 25;
});

// Deno 1.6.3- DOMException constants just missed
var MISSED_CONSTANTS = INCORRECT_CONSTRUCTOR
  || NativeDOMException[DATA_CLONE_ERR] !== 25
  || NativeDOMExceptionPrototype[DATA_CLONE_ERR] !== 25;

var FORCED_CONSTRUCTOR = IS_PURE ? INCORRECT_TO_STRING || INCORRECT_CODE || MISSED_CONSTANTS : INCORRECT_CONSTRUCTOR;
// not read back from the global after the export: Safari 26 can still return the replaced native there
var PolyfilledDOMException = FORCED_CONSTRUCTOR ? $DOMException : NativeDOMException;

// `DOMException` constructor
// https://webidl.spec.whatwg.org/#idl-DOMException
$({ global: true, constructor: true, forced: FORCED_CONSTRUCTOR }, {
  DOMException: PolyfilledDOMException
});

var PolyfilledDOMExceptionPrototype = PolyfilledDOMException.prototype;

if (INCORRECT_TO_STRING && (IS_PURE || NativeDOMException === PolyfilledDOMException)) {
  defineBuiltIn(PolyfilledDOMExceptionPrototype, 'toString', errorToString);
}

if (INCORRECT_CODE && DESCRIPTORS && NativeDOMException === PolyfilledDOMException) {
  defineBuiltInAccessor(PolyfilledDOMExceptionPrototype, 'code', createGetterDescriptor(function () {
    return codeFor(anObject(this).name);
  }));
}

// `DOMException` constants
for (var key in DOMExceptionConstants) if (hasOwn(DOMExceptionConstants, key)) {
  var constant = DOMExceptionConstants[key];
  var constantName = constant.s;
  var descriptor = createPropertyDescriptor(6, constant.c);
  if (!hasOwn(PolyfilledDOMException, constantName)) {
    defineProperty(PolyfilledDOMException, constantName, descriptor);
  }
  if (!hasOwn(PolyfilledDOMExceptionPrototype, constantName)) {
    defineProperty(PolyfilledDOMExceptionPrototype, constantName, descriptor);
  }
}


/***/ }),
/* 502 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);
var anObject = __webpack_require__(31);
var normalizeStringArgument = __webpack_require__(83);

var nativeErrorToString = Error.prototype.toString;

var INCORRECT_TO_STRING = fails(function () {
  if (DESCRIPTORS) {
    // Chrome 32- incorrectly call accessor
    // eslint-disable-next-line es/no-object-create, es/no-object-defineproperty -- safe
    var object = Object.create(Object.defineProperty({}, 'name', { get: function () {
      return this === object;
    } }));
    if (nativeErrorToString.call(object) !== 'true') return true;
  }
  // FF10- does not properly handle non-strings
  return nativeErrorToString.call({ message: 1, name: 2 }) !== '2: 1'
    // IE8 does not properly handle defaults
    || nativeErrorToString.call({}) !== 'Error';
});

module.exports = INCORRECT_TO_STRING ? function toString() {
  var O = anObject(this);
  var name = normalizeStringArgument(O.name, 'Error');
  var message = normalizeStringArgument(O.message);
  return !name ? message : !message ? name : name + ': ' + message;
} : nativeErrorToString;


/***/ }),
/* 503 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

module.exports = {
  IndexSizeError: { s: 'INDEX_SIZE_ERR', c: 1, m: 1 },
  DOMStringSizeError: { s: 'DOMSTRING_SIZE_ERR', c: 2, m: 0 },
  HierarchyRequestError: { s: 'HIERARCHY_REQUEST_ERR', c: 3, m: 1 },
  WrongDocumentError: { s: 'WRONG_DOCUMENT_ERR', c: 4, m: 1 },
  InvalidCharacterError: { s: 'INVALID_CHARACTER_ERR', c: 5, m: 1 },
  NoDataAllowedError: { s: 'NO_DATA_ALLOWED_ERR', c: 6, m: 0 },
  NoModificationAllowedError: { s: 'NO_MODIFICATION_ALLOWED_ERR', c: 7, m: 1 },
  NotFoundError: { s: 'NOT_FOUND_ERR', c: 8, m: 1 },
  NotSupportedError: { s: 'NOT_SUPPORTED_ERR', c: 9, m: 1 },
  InUseAttributeError: { s: 'INUSE_ATTRIBUTE_ERR', c: 10, m: 1 },
  InvalidStateError: { s: 'INVALID_STATE_ERR', c: 11, m: 1 },
  SyntaxError: { s: 'SYNTAX_ERR', c: 12, m: 1 },
  InvalidModificationError: { s: 'INVALID_MODIFICATION_ERR', c: 13, m: 1 },
  NamespaceError: { s: 'NAMESPACE_ERR', c: 14, m: 1 },
  InvalidAccessError: { s: 'INVALID_ACCESS_ERR', c: 15, m: 1 },
  ValidationError: { s: 'VALIDATION_ERR', c: 16, m: 0 },
  TypeMismatchError: { s: 'TYPE_MISMATCH_ERR', c: 17, m: 1 },
  SecurityError: { s: 'SECURITY_ERR', c: 18, m: 1 },
  NetworkError: { s: 'NETWORK_ERR', c: 19, m: 1 },
  AbortError: { s: 'ABORT_ERR', c: 20, m: 1 },
  URLMismatchError: { s: 'URL_MISMATCH_ERR', c: 21, m: 1 },
  QuotaExceededError: { s: 'QUOTA_EXCEEDED_ERR', c: 22, m: 1 },
  TimeoutError: { s: 'TIMEOUT_ERR', c: 23, m: 1 },
  InvalidNodeTypeError: { s: 'INVALID_NODE_TYPE_ERR', c: 24, m: 1 },
  DataCloneError: { s: 'DATA_CLONE_ERR', c: 25, m: 1 }
};


/***/ }),
/* 504 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var createPropertyDescriptor = __webpack_require__(44);
var defineProperty = __webpack_require__(24).f;
var hasOwn = __webpack_require__(5);
var anInstance = __webpack_require__(158);
var inheritIfRequired = __webpack_require__(82);
var normalizeStringArgument = __webpack_require__(83);
var DOMExceptionConstants = __webpack_require__(503);
var clearErrorStack = __webpack_require__(87);
var DESCRIPTORS = __webpack_require__(25);
var IS_PURE = __webpack_require__(15);

var DOM_EXCEPTION = 'DOMException';
var Error = clearErrorStack.UnwrappedError || getBuiltIn('Error');
var NativeDOMException = getBuiltIn(DOM_EXCEPTION);

var $DOMException = function DOMException() {
  anInstance(this, DOMExceptionPrototype);
  var argumentsLength = arguments.length;
  var message = normalizeStringArgument(argumentsLength < 1 ? undefined : arguments[0]);
  var name = normalizeStringArgument(argumentsLength < 2 ? undefined : arguments[1], 'Error');
  var that = new NativeDOMException(message, name);
  var error = new Error(message);
  error.name = name;
  defineProperty(that, 'stack', createPropertyDescriptor(1, clearErrorStack(error.stack, 1, name + message)));
  inheritIfRequired(that, this, $DOMException);
  return that;
};

var DOMExceptionPrototype = $DOMException.prototype = NativeDOMException.prototype;

var ERROR_HAS_STACK = 'stack' in new Error(DOM_EXCEPTION);
var DOM_EXCEPTION_HAS_STACK = 'stack' in new NativeDOMException(1, 2);

// eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
var descriptor = DESCRIPTORS && Object.getOwnPropertyDescriptor(globalThis, DOM_EXCEPTION);

// Bun ~ 0.1.1 DOMException have incorrect descriptor and we can't redefine it
// https://github.com/oven-sh/bun/issues/399
var BUGGY_DESCRIPTOR = !!descriptor && !(descriptor.writable && descriptor.configurable);

var FORCED_CONSTRUCTOR = ERROR_HAS_STACK && !BUGGY_DESCRIPTOR && !DOM_EXCEPTION_HAS_STACK;
// not read back from the global after the export: Safari 26 can still return the replaced native there
var PolyfilledDOMException = FORCED_CONSTRUCTOR ? $DOMException : NativeDOMException;

// `DOMException` constructor patch for `.stack` where it's required
// https://webidl.spec.whatwg.org/#es-DOMException-specialness
$({ global: true, constructor: true, forced: IS_PURE || FORCED_CONSTRUCTOR }, { // TODO: fix export logic
  DOMException: PolyfilledDOMException
});

var PolyfilledDOMExceptionPrototype = PolyfilledDOMException.prototype;

if (PolyfilledDOMExceptionPrototype.constructor !== PolyfilledDOMException) {
  if (!IS_PURE) {
    defineProperty(PolyfilledDOMExceptionPrototype, 'constructor', createPropertyDescriptor(1, PolyfilledDOMException));
  }

  for (var key in DOMExceptionConstants) if (hasOwn(DOMExceptionConstants, key)) {
    var constant = DOMExceptionConstants[key];
    var constantName = constant.s;
    if (!hasOwn(PolyfilledDOMException, constantName)) {
      defineProperty(PolyfilledDOMException, constantName, createPropertyDescriptor(6, constant.c));
    }
  }
}


/***/ }),
/* 505 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var setToStringTag = __webpack_require__(165);

var DOM_EXCEPTION = 'DOMException';

// `DOMException.prototype[@@toStringTag]` property
setToStringTag(getBuiltIn(DOM_EXCEPTION), DOM_EXCEPTION);


/***/ }),
/* 506 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's split to modules listed below
__webpack_require__(507);
__webpack_require__(510);


/***/ }),
/* 507 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var clearImmediate = __webpack_require__(508).clear;

// `clearImmediate` method
// http://w3c.github.io/setImmediate/#si-clearImmediate
$({ global: true, bind: true, enumerable: true, forced: globalThis.clearImmediate !== clearImmediate }, {
  clearImmediate: clearImmediate
});


/***/ }),
/* 508 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var apply = __webpack_require__(75);
var bind = __webpack_require__(101);
var isCallable = __webpack_require__(29);
var hasOwn = __webpack_require__(5);
var fails = __webpack_require__(8);
var html = __webpack_require__(99);
var arraySlice = __webpack_require__(198);
var createElement = __webpack_require__(27);
var validateArgumentsLength = __webpack_require__(499);
var IS_IOS = __webpack_require__(509);
var IS_NODE = __webpack_require__(148);

var set = globalThis.setImmediate;
var clear = globalThis.clearImmediate;
// A context can have `navigator` of NodeJS without its `process`, like a `vm` context
var process = IS_NODE && globalThis.process;
var Dispatch = globalThis.Dispatch;
var Function = globalThis.Function;
var MessageChannel = globalThis.MessageChannel;
var String = globalThis.String;
var counter = 0;
var queue = {};
var ONREADYSTATECHANGE = 'onreadystatechange';
var $location, defer, channel, port;

fails(function () {
  // Deno throws a ReferenceError on `location` access without `--location` flag
  $location = globalThis.location;
});

var run = function (id) {
  if (hasOwn(queue, id)) {
    var fn = queue[id];
    delete queue[id];
    fn();
  }
};

var runner = function (id) {
  return function () {
    run(id);
  };
};

var eventListener = function (event) {
  run(event.data);
};

var globalPostMessageDefer = function (id) {
  // old engines have not location.origin
  globalThis.postMessage(String(id), $location.protocol + '//' + $location.host);
};

// Node.js 0.9+ & IE10+ has setImmediate, otherwise:
if (!set || !clear) {
  set = function setImmediate(handler) {
    validateArgumentsLength(arguments.length, 1);
    var fn = isCallable(handler) ? handler : Function(handler);
    var args = arraySlice(arguments, 1);
    queue[++counter] = function () {
      apply(fn, undefined, args);
    };
    defer(counter);
    return counter;
  };
  clear = function clearImmediate(id) {
    delete queue[id];
  };
  // Node.js 0.8-
  if (process && isCallable(process.nextTick)) {
    defer = function (id) {
      process.nextTick(runner(id));
    };
  // Sphere (JS game engine) Dispatch API
  } else if (Dispatch && Dispatch.now) {
    defer = function (id) {
      Dispatch.now(runner(id));
    };
  // Browsers with MessageChannel, includes WebWorkers
  // except iOS - https://github.com/zloirock/core-js/issues/624
  // and NodeJS, where an active port keeps the process alive
  } else if (MessageChannel && !IS_IOS && !IS_NODE) {
    channel = new MessageChannel();
    port = channel.port2;
    channel.port1.onmessage = eventListener;
    defer = bind(port.postMessage, port);
  // Browsers with postMessage, skip WebWorkers
  // IE8 has postMessage, but it's sync & typeof its postMessage is 'object'
  } else if (
    globalThis.addEventListener &&
    isCallable(globalThis.postMessage) &&
    !globalThis.importScripts &&
    $location && $location.protocol !== 'file:' &&
    !fails(globalPostMessageDefer)
  ) {
    defer = globalPostMessageDefer;
    globalThis.addEventListener('message', eventListener, false);
  // IE8-
  } else if (ONREADYSTATECHANGE in createElement('script')) {
    defer = function (id) {
      html.appendChild(createElement('script'))[ONREADYSTATECHANGE] = function () {
        html.removeChild(this);
        run(id);
      };
    };
  // Rest old browsers
  } else {
    defer = function (id) {
      // eslint-disable-next-line no-restricted-globals -- use the host timer as a last resort
      setTimeout(runner(id), 0);
    };
  }
}

module.exports = {
  set: set,
  clear: clear
};


/***/ }),
/* 509 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var userAgent = __webpack_require__(20);

module.exports = /ipad|iphone|ipod/i.test(userAgent) && /applewebkit/i.test(userAgent);


/***/ }),
/* 510 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var setTask = __webpack_require__(508).set;
var schedulersFix = __webpack_require__(511);

// https://github.com/oven-sh/bun/issues/1633
var setImmediate = globalThis.setImmediate ? schedulersFix(setTask, false) : setTask;

// `setImmediate` method
// http://w3c.github.io/setImmediate/#si-setImmediate
$({ global: true, bind: true, enumerable: true, forced: globalThis.setImmediate !== setImmediate }, {
  setImmediate: setImmediate
});


/***/ }),
/* 511 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var apply = __webpack_require__(75);
var isCallable = __webpack_require__(29);
var ENVIRONMENT = __webpack_require__(21);
var USER_AGENT = __webpack_require__(20);
var arraySlice = __webpack_require__(229);
var validateArgumentsLength = __webpack_require__(499);

var Function = globalThis.Function;
// dirty IE9- and Bun 0.3.0- checks
// The environment can be detected by a user agent in a context without the global of this runtime, like a `vm` context
var Bun = ENVIRONMENT === 'BUN' && globalThis.Bun;
var bunVersion = Bun && Bun.version;
var WRAP = /MSIE .\./.test(USER_AGENT) || typeof bunVersion == 'string' && (function () {
  var version = bunVersion.split('.');
  return version.length < 3 || version[0] === '0' && (version[1] < 3 || version[1] === '3' && version[2] === '0');
})();

// IE9- / Bun 0.3.0- setTimeout / setInterval / setImmediate additional parameters fix
// https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers
// https://github.com/oven-sh/bun/issues/1633
module.exports = function (scheduler, hasTimeArg) {
  var firstParamIndex = hasTimeArg ? 2 : 1;
  return WRAP ? function (handler, timeout /* , ...arguments */) {
    var boundArgs = validateArgumentsLength(arguments.length, 1) > firstParamIndex;
    var fn = isCallable(handler) ? handler : Function(handler);
    var params = boundArgs ? arraySlice(arguments, firstParamIndex) : [];
    var callback = boundArgs ? function () {
      apply(fn, this, params);
    } : fn;
    return hasTimeArg ? scheduler(callback, timeout) : scheduler(callback);
  } : scheduler;
};


/***/ }),
/* 512 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var microtaskModule = __webpack_require__(513);
var aCallable = __webpack_require__(39);
var validateArgumentsLength = __webpack_require__(499);

var microtask = microtaskModule.enqueue;

// `queueMicrotask` method
// https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#dom-queuemicrotask
$({ global: true, enumerable: true, dontCallGetSet: true, forced: microtaskModule.forced }, {
  queueMicrotask: function queueMicrotask(fn) {
    validateArgumentsLength(arguments.length, 1);
    microtask(aCallable(fn));
  }
});


/***/ }),
/* 513 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var globalThis = __webpack_require__(2);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var call = __webpack_require__(34);
var bind = __webpack_require__(101);
var isCallable = __webpack_require__(29);
var macrotask = __webpack_require__(508).set;
var Queue = __webpack_require__(514);
var DESCRIPTORS = __webpack_require__(25);
var IS_PURE = __webpack_require__(15);
var IS_IOS = __webpack_require__(509);
var IS_IOS_PEBBLE = __webpack_require__(515);
var IS_WEBOS_WEBKIT = __webpack_require__(516);
var IS_NODE = __webpack_require__(148);

var MutationObserver = globalThis.MutationObserver || globalThis.WebKitMutationObserver;
var document = globalThis.document;
var navigator = globalThis.navigator;
// A context can have `navigator` of NodeJS without its `process`, like a `vm` context
var process = IS_NODE && globalThis.process;
var Promise = globalThis.Promise;
var microtask, notify, toggle, node, promise, then, $setTimeout;

// React Native installs the native queue lazily. Reading its legacy JS shim
// would expose it to older copies of core-js that use it to schedule Promise reactions.
var RN_NATIVE_QUEUE = !IS_NODE && (globalThis.RN$Bridgeless === true || globalThis.RN$enableMicrotasksInReact === true);
var IS_REACT_NATIVE = RN_NATIVE_QUEUE || !IS_NODE && navigator && navigator.product === 'ReactNative';

if (DESCRIPTORS && !RN_NATIVE_QUEUE) {
  // Workers inherit `queueMicrotask`. Stop at accessors to avoid the Node.js 11 warning.
  // eslint-disable-next-line es/no-object-getprototypeof -- safe
  var getPrototypeOf = Object.getPrototypeOf;
  var object = globalThis;
  var descriptor;
  while (object && object !== Object.prototype) {
    descriptor = getOwnPropertyDescriptor(object, 'queueMicrotask');
    if (descriptor || !getPrototypeOf) break;
    object = getPrototypeOf(object);
  }
  microtask = descriptor && descriptor.value;
} else microtask = globalThis.queueMicrotask;

var nativeQueueMicrotask = microtask;

// React Native's JS shim has a prototype and would recurse if we replaced the global Promise.
if (typeof microtask != 'function' || !IS_PURE && IS_REACT_NATIVE && 'prototype' in microtask) {
  var queue = new Queue();

  var flush = function () {
    var parent;
    if (process && (parent = process.domain)) parent.exit();
    while (queue.head) try {
      queue.get()();
    } catch (error) {
      if (queue.head) notify();
      // Throwing from `flush` would reject the promise returned by `then`.
      // In React Native, `setImmediate` can put the throw back on this queue.
      if (typeof $setTimeout != 'function') throw error;
      call($setTimeout, globalThis, function () { throw error; }, 0);
      break;
    }
    if (parent) parent.enter();
  };

  // browsers with MutationObserver, except iOS - https://github.com/zloirock/core-js/issues/339
  // also except WebOS Webkit https://github.com/zloirock/core-js/issues/898
  if (!IS_IOS && !IS_NODE && !IS_WEBOS_WEBKIT && MutationObserver && document) {
    toggle = true;
    node = document.createTextNode('');
    new MutationObserver(flush).observe(node, { characterData: true });
    notify = function () {
      node.data = toggle = !toggle;
    };
  // environments with maybe non-completely correct, but existent Promise
  } else if (!IS_IOS_PEBBLE && Promise && Promise.resolve) {
    $setTimeout = globalThis.setTimeout;
    // Promise.resolve without an argument throws an error in LG WebOS 2
    promise = Promise.resolve(undefined);
    // workaround of WebKit ~ iOS Safari 10.1 bug
    promise.constructor = Promise;
    then = bind(promise.then, promise);
    notify = function () {
      then(flush);
    };
  // Node.js without promises
  } else if (process && isCallable(process.nextTick)) {
    notify = function () {
      process.nextTick(flush);
    };
  // for other environments - macrotask based on:
  // - setImmediate
  // - MessageChannel
  // - window.postMessage
  // - onreadystatechange
  // - setTimeout
  } else {
    // `webpack` dev server bug on IE global methods - use bind(fn, global)
    macrotask = bind(macrotask, globalThis);
    notify = function () {
      macrotask(flush);
    };
  }

  microtask = function (fn) {
    if (!queue.head) notify();
    queue.add(fn);
  };
}

module.exports = {
  enqueue: microtask,
  // Bun < 1.4.0 bug
  // https://github.com/oven-sh/bun/issues/9249
  forced: nativeQueueMicrotask !== microtask || nativeQueueMicrotask.length !== 1
};


/***/ }),
/* 514 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var Queue = function () {
  this.head = null;
  this.tail = null;
};

Queue.prototype = {
  add: function (item) {
    var entry = { item: item, next: null };
    var tail = this.tail;
    if (tail) tail.next = entry;
    else this.head = entry;
    this.tail = entry;
  },
  get: function () {
    var entry = this.head;
    if (entry) {
      var next = this.head = entry.next;
      if (next === null) this.tail = null;
      return entry.item;
    }
  }
};

module.exports = Queue;


/***/ }),
/* 515 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var userAgent = __webpack_require__(20);

module.exports = /ipad|iphone|ipod/i.test(userAgent) && typeof Pebble != 'undefined';


/***/ }),
/* 516 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var userAgent = __webpack_require__(20);

module.exports = /web0s(?!.*chrome)/i.test(userAgent);


/***/ }),
/* 517 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var call = __webpack_require__(34);
var defineBuiltInAccessor = __webpack_require__(142);
var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);

var $TypeError = TypeError;
// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;
var INCORRECT_VALUE = globalThis.self !== globalThis;
var selfGlobalReceiver;

var validateReceiver = function (receiver) {
  if (receiver === undefined || receiver === null || receiver === selfGlobalReceiver) return globalThis;
  // approximate foreign globals by their Math
  if (receiver === globalThis || typeof receiver.Math == 'object') return receiver;
  throw new $TypeError('Illegal invocation');
};

// `self` getter
// https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-self
try {
  if (DESCRIPTORS) {
    // eslint-disable-next-line es/no-object-getownpropertydescriptor -- safe
    var descriptor = Object.getOwnPropertyDescriptor(globalThis, 'self');
    // some engines have `self`, but with incorrect descriptor or receiver checks
    // https://github.com/denoland/deno/issues/15765
    if (INCORRECT_VALUE || !descriptor || !descriptor.get || !descriptor.enumerable || !fails(function () {
      // Bun and Deno getters accept invalid receivers
      // https://github.com/oven-sh/bun/issues/47793
      // https://github.com/denoland/deno/issues/37119
      call(descriptor.get, {});
    })) {
      defineBuiltInAccessor(globalThis, 'self', {
        get: function self() {
          if (selfGlobalReceiver === undefined) selfGlobalReceiver = this;
          return validateReceiver(this);
        },
        set: function self(value) {
          var target = validateReceiver(this);
          // FF < 12 overwrites the property replaced in its own setter with the setter result, unless the setter deletes it
          delete target.self;
          defineProperty(target, 'self', {
            value: value,
            writable: true,
            configurable: true,
            enumerable: true
          });
        },
        configurable: true,
        enumerable: true
      });
      // Node vm contexts may pass a different receiver; capture it during initialization
      // the assignment preserves the read when minifying
      selfGlobalReceiver = globalThis.self && selfGlobalReceiver;
    }
  } else $({ global: true, enumerable: true, forced: INCORRECT_VALUE }, {
    self: globalThis
  });
} catch (error) { /* empty */ }


/***/ }),
/* 518 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var IS_PURE = __webpack_require__(15);
var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var getBuiltInPrototypeMethod = __webpack_require__(132);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(102);
var uncurryThisAccessor = __webpack_require__(78);
var getPrototypeOf = __webpack_require__(94);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var fails = __webpack_require__(8);
var uid = __webpack_require__(17);
var isCallable = __webpack_require__(29);
var isConstructor = __webpack_require__(122);
var isNullOrUndefined = __webpack_require__(10);
var isObject = __webpack_require__(28);
var isRawJSON = __webpack_require__(207);
var isSymbol = __webpack_require__(35);
var getIteratorRecord = __webpack_require__(201);
var iterateSimple = __webpack_require__(268);
var anObject = __webpack_require__(31);
var classof = __webpack_require__(90);
var InternalStateModule = __webpack_require__(56);
var hasOwn = __webpack_require__(5);
var createProperty = __webpack_require__(123);
var createNonEnumerableProperty = __webpack_require__(51);
var defineProperty = __webpack_require__(24).f;
var lengthOfArrayLike = __webpack_require__(70);
var validateArgumentsLength = __webpack_require__(499);
var getRegExpFlags = __webpack_require__(289);
var getRegExpSource = __webpack_require__(519);
var MapHelpers = __webpack_require__(216);
var SetHelpers = __webpack_require__(265);
var mapIterate = __webpack_require__(341);
var setIterate = __webpack_require__(267);
var detachTransferable = __webpack_require__(154);
var isDetached = __webpack_require__(145);
var arrayBufferByteLength = __webpack_require__(143);
var copyBytes = __webpack_require__(153);
var ENVIRONMENT = __webpack_require__(21);
var ERROR_STACK_INSTALLABLE = __webpack_require__(88);
var PROPER_STRUCTURED_CLONE_TRANSFER = __webpack_require__(149);

var Object = globalThis.Object;
var Array = globalThis.Array;
var Date = globalThis.Date;
var Error = globalThis.Error;
var TypeError = globalThis.TypeError;
var PerformanceMark = globalThis.PerformanceMark;
var DOMException = getBuiltIn('DOMException');
var Map = MapHelpers.Map;
var mapHas = MapHelpers.has;
var mapGet = MapHelpers.get;
var mapSet = MapHelpers.set;
var mapRemove = MapHelpers.remove;
var Set = SetHelpers.Set;
var setAdd = SetHelpers.add;
var setHas = SetHelpers.has;
var setRemove = SetHelpers.remove;
var objectKeys = getBuiltIn('Object', 'keys');
var push = uncurryThis([].push);
var thisBooleanValue = uncurryThis(true.valueOf);
var thisNumberValue = uncurryThis(1.1.valueOf);
var thisStringValue = uncurryThis(''.valueOf);
var thisTimeValue = uncurryThis(Date.prototype.getTime);
var PERFORMANCE_MARK = uid('structuredClone');
var DATA_CLONE_ERROR = 'DataCloneError';
var TRANSFERRING = 'Transferring';
var TRANSFER_BUFFERS = {};
var SHARED_OBJECTS = {};
// Native validation finishes before serialization reaches this getter, without transferring anything.
var transferCheck = PROPER_STRUCTURED_CLONE_TRANSFER && defineProperty({}, 'value', {
  enumerable: true,
  get: function () { throw transferCheck; }
});

var checkBasicSemantic = function (structuredCloneImplementation) {
  return !fails(function () {
    var set1 = new globalThis.Set([7]);
    var set2 = structuredCloneImplementation(set1);
    var number = structuredCloneImplementation(Object(7));
    return set2 === set1 || !set2.has(7) || !isObject(number) || +number !== 7;
  }) && structuredCloneImplementation;
};

var checkErrorsCloning = function (structuredCloneImplementation, $Error) {
  return !fails(function () {
    var error = new $Error();
    var test = structuredCloneImplementation({ a: error, b: error });
    return !(test && test.a === test.b && test.a instanceof $Error && test.a.stack === error.stack);
  });
};

// https://github.com/whatwg/html/pull/5749
var checkNewErrorsCloningSemantic = function (structuredCloneImplementation) {
  return !fails(function () {
    var test = structuredCloneImplementation(new globalThis.AggregateError([1], PERFORMANCE_MARK, { cause: 3 }));
    return test.name !== 'AggregateError' || test.errors[0] !== 1 || test.message !== PERFORMANCE_MARK || test.cause !== 3;
  });
};

// FF94+, Safari 15.4+, Chrome 98+, NodeJS 17.0+, Deno 1.13+
// FF<103 and Safari implementations can't clone errors
// https://bugzilla.mozilla.org/show_bug.cgi?id=1556604
// FF103 can clone errors, but `.stack` of clone is an empty string
// https://bugzilla.mozilla.org/show_bug.cgi?id=1778762
// FF104+ fixed it on usual errors, but not on DOMExceptions
// https://bugzilla.mozilla.org/show_bug.cgi?id=1777321
// Chrome <102 returns `null` if cloned object contains multiple references to one error
// https://issues.chromium.org/issues/42202488
// NodeJS implementation can't clone DOMExceptions
// https://github.com/nodejs/node/issues/41038
// only FF103+ supports new (html/5749) error cloning semantic
var nativeStructuredClone = globalThis.structuredClone;
var nativeRestrictedStructuredClone = checkBasicSemantic(nativeStructuredClone);
// modern engines trust any `structuredClone` with transfers, but not one that fails basic cloning
var PROPER_TRANSFER = PROPER_STRUCTURED_CLONE_TRANSFER && !!nativeRestrictedStructuredClone;
// Deno 1.13 can transfer MessagePorts even though ArrayBuffer transfer is unavailable.
// https://github.com/denoland/deno/pull/11840
var NATIVE_TRANSFER = PROPER_TRANSFER || ENVIRONMENT === 'DENO' && !!nativeRestrictedStructuredClone;
// Native preflight relies on transfer-list validation preceding serialization.
// Deno validates non-buffer entries after serialization, so the sentinel getter
// hides invalid entries; newer Deno also detaches ArrayBuffers before the getter.
// Deno 1.13 additionally wraps getter exceptions in DataCloneError, losing the sentinel.
// Probe with a harmless invalid entry and record getter access without throwing.
// If serialization starts, skip native preflight and use the type checks below.
var PROPER_TRANSFER_VALIDATION = PROPER_TRANSFER && !fails(function () {
  var serialized = false;
  var value = defineProperty({}, 'value', { enumerable: true, get: function () { serialized = true; } });
  try {
    nativeStructuredClone(value, { transfer: [{}] });
  } catch (error) { /* empty */ }
  return serialized;
});

var FORCED_REPLACEMENT = IS_PURE
  // Cloudflare Workers cannot clone files and accept duplicate buffers in the transfer list.
  // A direct test with a duplicate buffer detaches it and can invalidate a V8 protector.
  || ENVIRONMENT === 'CLOUDFLARE'
  || !nativeRestrictedStructuredClone
  || !checkErrorsCloning(nativeStructuredClone, Error)
  || !checkErrorsCloning(nativeStructuredClone, DOMException)
  || !checkNewErrorsCloningSemantic(nativeStructuredClone);

// Chrome 82+, Safari 14.1+, Deno 1.11+
// Chrome 78-81 implementation swaps `.name` and `.message` of cloned `DOMException`
// Chrome returns `null` if cloned object contains multiple references to one error
// Safari 14.1 implementation doesn't clone some `RegExp` flags, so requires a workaround
// Safari implementation can't clone errors
// Deno 1.2-1.10 implementations too naive
// NodeJS 16.0+ does not have `PerformanceMark` constructor
// NodeJS <17.2 structured cloning implementation from `performance.mark` is too naive
// and can't clone, for example, `RegExp` or some boxed primitives
// https://github.com/nodejs/node/issues/40840
// no one of those implementations supports new (html/5749) error cloning semantic
var structuredCloneFromMark = !nativeStructuredClone && checkBasicSemantic(function (value) {
  return new PerformanceMark(PERFORMANCE_MARK, { detail: value }).detail;
});

nativeRestrictedStructuredClone = nativeRestrictedStructuredClone || structuredCloneFromMark;

// before Deno 2.8.2 ImageData has no toStringTag
// https://github.com/denoland/deno/pull/33777
var getUntaggedImageDataWidth = ENVIRONMENT === 'DENO' && typeof ImageData == 'function'
  && classof(ImageData.prototype) === 'Object' && uncurryThisAccessor(ImageData.prototype, 'width', 'get');

var throwUncloneable = function (type) {
  throw new DOMException('Uncloneable type: ' + type, DATA_CLONE_ERROR);
};

var throwUnpolyfillable = function (type, action) {
  throw new DOMException((action || 'Cloning') + ' of ' + type + ' cannot be properly polyfilled in this engine', DATA_CLONE_ERROR);
};

var tryNativeRestrictedStructuredClone = function (value, type) {
  if (!nativeRestrictedStructuredClone) throwUnpolyfillable(type);
  return nativeRestrictedStructuredClone(value);
};

var createDataTransfer = function () {
  var dataTransfer;
  try {
    dataTransfer = new globalThis.DataTransfer();
  } catch (error) {
    try {
      dataTransfer = new globalThis.ClipboardEvent('').clipboardData;
    } catch (error2) { /* empty */ }
  }
  return dataTransfer && dataTransfer.items && dataTransfer.files ? dataTransfer : null;
};

// look up getters at call time, including those inherited from `%TypedArray%.prototype`
var getBufferGetter = function (prototype, key) {
  while (prototype && !hasOwn(prototype, key)) prototype = getPrototypeOf(prototype);
  return prototype && uncurryThisAccessor(prototype, key, 'get');
};

var getBufferOption = function (prototype, key, buffer) {
  var get = getBufferGetter(prototype, key);
  return get ? get(buffer) : prototype && prototype[key];
};

// ES2027 `DataView#byteLength` returns 0 on out-of-bounds views, while `getUint8` throws `TypeError`
// (and `RangeError`, possibly from another realm, for an in-bounds empty view)
var isOutOfBoundsDataView = function (prototype, view) {
  try {
    call(prototype.getUint8, view, 0);
    return false;
  } catch (error) {
    return !(error && error.name === 'RangeError');
  }
};

// In Safari 7.1 - 9.1 views of a new or sliced ArrayBuffer expose a different wrapper for the same memory.
// Keep both wrappers distinct while sharing a single copy of the bytes.
// https://bugs.webkit.org/show_bug.cgi?id=154982
var INCORRECT_VIEW_BUFFER = FORCED_REPLACEMENT && !fails(function () {
  var buffer = new globalThis.ArrayBuffer(1);
  return new globalThis.DataView(buffer).buffer === buffer;
});

var cloneBuffer = function (value, map, $type) {
  if (mapHas(map, value)) return mapGet(map, value);

  var type = $type || classof(value);
  var clone, source, target, exposed;

  if (type === 'SharedArrayBuffer') {
    if (nativeRestrictedStructuredClone) try {
      clone = nativeRestrictedStructuredClone(value);
    } catch (error) {
      // browsers reject it without cross-origin isolation, the `PerformanceMark` fallback of Deno 1.11 - always
      if (ENVIRONMENT !== 'DENO') throw error;
    }
    // SharedArrayBuffer should use shared memory, we can't polyfill it, so return the original
    if (!clone || classof(clone) !== 'SharedArrayBuffer') clone = value;
  } else {
    // detached buffers throw in `DataView` and `.slice`, but not in every engine
    if (isDetached(value)) {
      var buffers = mapGet(map, TRANSFER_BUFFERS);
      // A listed buffer will throw during transfer, after the rest of the graph has been serialized.
      if (buffers && setHas(buffers, value)) return null;
      throw new DOMException('ArrayBuffer is detached', DATA_CLONE_ERROR);
    }
    var ArrayBuffer = globalThis.ArrayBuffer;
    if (!ArrayBuffer) throwUnpolyfillable(type);
    var prototype = ArrayBuffer.prototype;
    var resizable = getBufferOption(prototype, 'resizable', value);
    if (INCORRECT_VIEW_BUFFER) {
      // cloneView already passes the buffer exposed by a view.
      if ($type) source = new globalThis.DataView(value);
      exposed = source ? source.buffer : value;
      if (exposed !== value && mapHas(map, exposed)) {
        clone = mapGet(map, mapGet(map, exposed));
        if (clone !== exposed && classof(clone) === type) return clone;
        exposed = null;
      }
    }
    // Allocate directly since `ArrayBuffer#slice` can invoke a user-defined @@species constructor.
    var getByteLength = getBufferGetter(prototype, 'byteLength');
    var length = getByteLength ? getByteLength(value) : arrayBufferByteLength(value);
    var options = resizable ? { maxByteLength: getBufferOption(prototype, 'maxByteLength', value) } : undefined;
    clone = new ArrayBuffer(length, options);
    if (length && fails(function () {
      // Avoid per-index descriptors in polyfilled views and missing prototype methods in old NodeJS.
      var Uint8Array = globalThis.Uint8Array;
      if (!Uint8Array || Uint8Array.sham || !Uint8Array.prototype.set) return true;
      // Older V8 allows fixed buffers larger than a single typed array.
      copyBytes(value, clone, length);
    })) {
      // NodeJS < 0.11.4 rejects empty buffers and defines the methods on each `DataView` instance.
      var DataView = globalThis.DataView;
      if (!DataView) throwUnpolyfillable(type);
      if (!source) source = new DataView(value);
      target = new DataView(clone);
      for (var i = 0; i < length; i++) target.setUint8(i, source.getUint8(i));
    }
    if (exposed) {
      var viewBuffer = (target || new globalThis.DataView(clone)).buffer;
      if (exposed !== value) mapSet(map, exposed, viewBuffer);
      else {
        // The view was cloned first. Keep the original wrapper of the copy for a later buffer reference.
        mapSet(map, viewBuffer, clone);
        clone = viewBuffer;
      }
    }
  }

  mapSet(map, value, clone);

  return clone;
};

var cloneView = function (value, type, map) {
  var C = globalThis[type];
  // in some old engines like Safari 9, typeof C is 'object'
  // on Uint8ClampedArray or some other constructors
  if (!isObject(C)) throwUnpolyfillable(type);
  var prototype = C.prototype;
  var isDataView = type === 'DataView';
  var getViewProperty = function (key) {
    var get = getBufferGetter(prototype, key);
    if (get) return get(value);
    if (isDataView && hasOwn(value, key) && prototype && key in prototype) {
      // Rhino < 1.8 defines data properties on both the view and its prototype.
      // In FF15 an own property shadows the native field and prototype descriptor lookup throws.
      // https://bugzilla.mozilla.org/show_bug.cgi?id=734215
      var descriptor = getOwnPropertyDescriptor(value, key);
      if (!hasOwn(descriptor, 'value') || fails(function () {
        return !hasOwn(getOwnPropertyDescriptor(prototype, key), 'value');
      })) throwUnpolyfillable(type);
      return descriptor.value;
    }
    // these are own properties on `DataView` instances in IE10 and on typed arrays in IE10-11
    return value[key];
  };
  var buffer = getViewProperty('buffer');
  // Old WebKit can return null for the buffer of a detached view.
  // Validate the view even if its buffer has already been cloned.
  if (!buffer || isDetached(buffer)) throw new DOMException('ArrayBuffer is detached', DATA_CLONE_ERROR);
  var bufferType = classof(buffer);
  var isShared = bufferType === 'SharedArrayBuffer';
  var resizable = getBufferOption(getBuiltIn(bufferType, 'prototype'), isShared ? 'growable' : 'resizable', buffer);
  var size = isDataView ? 'byteLength' : 'length';
  var offset, length, cloned, clonedBuffer, byteLength, shared, sharedClone;

  if (nativeRestrictedStructuredClone && resizable) {
    // native cloning validates the view and preserves its length-tracking mode
    cloned = nativeRestrictedStructuredClone(value);
    clonedBuffer = cloned.buffer;
    // older WebKit clones a growable `SharedArrayBuffer` as a resizable `ArrayBuffer` with separate storage
    // https://bugs.webkit.org/show_bug.cgi?id=312016
    sharedClone = isShared && clonedBuffer.growable;
    if (sharedClone) {
      shared = mapGet(map, SHARED_OBJECTS);
      if (!shared) mapSet(map, SHARED_OBJECTS, shared = []);
      push(shared, value);
      push(shared, buffer);
    }
    if ((!isShared || sharedClone) && !mapHas(map, buffer)) {
      mapSet(map, buffer, clonedBuffer);
      return cloned;
    }
    if (sharedClone) return cloned;
    offset = cloned.byteOffset;
    length = cloned[size];
    // probe a temporary copy, never the source or the buffer shared by cloned views
    // nonempty fixed views become out of bounds; empty tracking views grow by one element
    // a copy that cannot be resized hides the mode, like without native cloning the view becomes fixed-length
    byteLength = offset + (length ? 0 : C.BYTES_PER_ELEMENT || 1);
    if (clonedBuffer.resizable && byteLength <= clonedBuffer.maxByteLength) {
      call(getBuiltInPrototypeMethod('ArrayBuffer', 'resize'), clonedBuffer, byteLength);
      if (!fails(function () {
        // polyfilled typed array methods may accept out-of-bounds views
        if (isDataView) {
          if (isOutOfBoundsDataView(prototype, cloned)) return true;
        } else nativeRestrictedStructuredClone(cloned);
        return cloned.byteLength === 0 && length === 0;
      })) length = undefined;
    }
  } else {
    // like native cloning, reject out-of-bounds views: the probe above relies on it when pure core-js uses this polyfill
    // out-of-bounds data views throw `TypeError` on `getUint8`, out-of-bounds typed arrays - on copying
    if (!isShared && resizable && fails(function () {
      if (isDataView) return isOutOfBoundsDataView(prototype, value);
      // eslint-disable-next-line no-new -- thrower
      new C(value);
    })) throw new DOMException(type + ' is out of bounds', DATA_CLONE_ERROR);
    // without native cloning, length-tracking views are cloned as fixed-length views
    offset = getViewProperty('byteOffset');
    length = getViewProperty(size);
  }

  return new C(cloneBuffer(buffer, map), offset, length);
};

var structuredCloneInternal = function (value, map) {
  if (isSymbol(value)) throwUncloneable('Symbol');
  if (!isObject(value)) return value;
  // effectively preserves circular references
  if (mapHas(map, value)) return mapGet(map, value);

  var type = classof(value);
  var C, name, cloned, dataTransfer, i, length, keys, key, entries;

  if (getUntaggedImageDataWidth && type === 'Object') try {
    if (value instanceof ImageData) {
      getUntaggedImageDataWidth(value);
      type = 'ImageData';
    }
  } catch (error) { /* empty */ }

  switch (type) {
    case 'WeakMap':
    case 'WeakSet':
    case 'MessagePort':
    case 'URL':
    case 'URLSearchParams':
      throwUncloneable(type);
      break;
    case 'Array':
      cloned = Array(lengthOfArrayLike(value));
      break;
    case 'Object':
      // raw JSON objects have no tag, so they reach this branch, but their `[[IsRawJSON]]` internal slot makes them
      // not serializable
      if (isRawJSON(value)) throwUncloneable('RawJSON');
      // the global object has `[object Object]` tag in Bun, NodeJS `vm` contexts, IE8- and Safari <= 4
      // eslint-disable-next-line eqeqeq -- IE7-8 `window` and `self` / `globalThis` proxies differ under `===`
      if (value == globalThis) throwUncloneable('global');
      cloned = {};
      break;
    case 'Map':
      cloned = new Map();
      break;
    case 'Set':
      cloned = new Set();
      break;
    case 'RegExp':
      // in this block because of a Safari 14.1 bug
      // old FF does not clone regexes passed to the constructor, so get the source and flags directly
      cloned = new RegExp(getRegExpSource(value), getRegExpFlags(value));
      break;
    case 'Error':
      name = value.name;
      switch (name) {
        case 'AggregateError':
          cloned = new (getBuiltIn(name))([]);
          break;
        case 'EvalError':
        case 'RangeError':
        case 'ReferenceError':
        case 'SuppressedError':
        case 'SyntaxError':
        case 'TypeError':
        case 'URIError':
          cloned = new (getBuiltIn(name))();
          break;
        case 'CompileError':
        case 'LinkError':
        case 'RuntimeError':
          cloned = new (getBuiltIn('WebAssembly', name))();
          break;
        default:
          cloned = new Error();
      }
      break;
    case 'DOMException':
      cloned = new DOMException(value.message, value.name);
      break;
    case 'ArrayBuffer':
    case 'SharedArrayBuffer':
      cloned = cloneBuffer(value, map, type);
      break;
    case 'DataView':
    case 'Int8Array':
    case 'Uint8Array':
    case 'Uint8ClampedArray':
    case 'Int16Array':
    case 'Uint16Array':
    case 'Int32Array':
    case 'Uint32Array':
    case 'Float16Array':
    case 'Float32Array':
    case 'Float64Array':
    case 'BigInt64Array':
    case 'BigUint64Array':
      cloned = cloneView(value, type, map);
      break;
    case 'DOMPoint':
    case 'DOMPointReadOnly':
      try {
        // in Deno 2.8-2.9 native cloning returns plain objects for DOM points
        // https://github.com/denoland/deno/issues/37106
        C = globalThis[type];
        var point = C.prototype.toJSON ? call(C.prototype.toJSON, value) : value;
        cloned = C.fromPoint
          ? C.fromPoint(point)
          : new C(point.x, point.y, point.z, point.w);
      } catch (error) {
        cloned = tryNativeRestrictedStructuredClone(value, type);
      } break;
    case 'DOMQuad':
      try {
        cloned = new DOMQuad(
          structuredCloneInternal(value.p1, map),
          structuredCloneInternal(value.p2, map),
          structuredCloneInternal(value.p3, map),
          structuredCloneInternal(value.p4, map)
        );
      } catch (error) {
        cloned = tryNativeRestrictedStructuredClone(value, type);
      }
      break;
    case 'File':
      if (nativeRestrictedStructuredClone) try {
        cloned = nativeRestrictedStructuredClone(value);
        // NodeJS 20.0.0 bug, https://github.com/nodejs/node/issues/47612
        if (classof(cloned) !== type) cloned = undefined;
      } catch (error) { /* empty */ }
      if (!cloned) try {
        cloned = new File([value], value.name, value);
      } catch (error) { /* empty */ }
      if (!cloned) throwUnpolyfillable(type);
      break;
    case 'FileList':
      // Ladybird `DataTransfer#files` resets `File#lastModified` to the current time
      // https://github.com/LadybirdBrowser/ladybird/issues/16837
      if (nativeRestrictedStructuredClone) try {
        cloned = nativeRestrictedStructuredClone(value);
        if (classof(cloned) === type) break;
      } catch (error) {
        cloned = undefined;
      }
      dataTransfer = createDataTransfer();
      if (dataTransfer) {
        for (i = 0, length = lengthOfArrayLike(value); i < length; i++) {
          dataTransfer.items.add(structuredCloneInternal(value[i], map));
        }
        cloned = dataTransfer.files;
      } else if (!cloned) throwUnpolyfillable(type);
      break;
    case 'ImageData':
      // detached pixel data must throw before the native fallback
      var data = structuredCloneInternal(value.data, map);
      // in Safari 9 ImageData is a constructor, but typeof ImageData is 'object'
      try {
        // the source supplies both colorSpace and pixelFormat
        cloned = new ImageData(data, value.width, value.height, value);
      } catch (error) {
        cloned = tryNativeRestrictedStructuredClone(value, type);
      } break;
    default:
      // native cloning sees objects with polyfilled internal slots as ordinary objects
      if (nativeRestrictedStructuredClone && !(InternalStateModule.has(value) && InternalStateModule.get(value).type)) {
        cloned = nativeRestrictedStructuredClone(value);
      } else switch (type) {
        case 'BigInt':
          // can be a 3rd party polyfill
          cloned = Object(value.valueOf());
          break;
        case 'Boolean':
          cloned = Object(thisBooleanValue(value));
          break;
        case 'Number':
          cloned = Object(thisNumberValue(value));
          break;
        case 'String':
          cloned = Object(thisStringValue(value));
          break;
        case 'Date':
          cloned = new Date(thisTimeValue(value));
          break;
        case 'Blob':
          try {
            cloned = value.slice(0, value.size, value.type);
          } catch (error) {
            throwUnpolyfillable(type);
          } break;
        case 'DOMRect':
        case 'DOMRectReadOnly':
          C = globalThis[type];
          try {
            cloned = C.fromRect
              ? C.fromRect(value)
              : new C(value.x, value.y, value.width, value.height);
          } catch (error) {
            throwUnpolyfillable(type);
          } break;
        case 'DOMMatrix':
        case 'DOMMatrixReadOnly':
          C = globalThis[type];
          try {
            cloned = C.fromMatrix
              ? C.fromMatrix(value)
              : new C(value);
          } catch (error) {
            throwUnpolyfillable(type);
          } break;
        case 'AudioData':
        case 'VideoFrame':
          if (!isCallable(value.clone)) throwUnpolyfillable(type);
          try {
            cloned = value.clone();
          } catch (error) {
            throwUncloneable(type);
          } break;
        case 'CropTarget':
        case 'CryptoKey':
        case 'FileSystemDirectoryHandle':
        case 'FileSystemFileHandle':
        case 'FileSystemHandle':
        case 'GPUCompilationInfo':
        case 'GPUCompilationMessage':
        case 'ImageBitmap':
        case 'RTCCertificate':
        case 'WebAssembly.Module':
          throwUnpolyfillable(type);
          // break omitted
        default:
          throwUncloneable(type);
      }
  }

  mapSet(map, value, cloned);

  switch (type) {
    case 'Array':
    case 'Object':
      keys = objectKeys(value);
      for (i = 0, length = lengthOfArrayLike(keys); i < length; i++) {
        key = keys[i];
        if (hasOwn(value, key)) createProperty(cloned, key, structuredCloneInternal(value[key], map));
      } break;
    case 'Map':
      entries = [];
      value.forEach(function (v, k) {
        push(entries, [k, v]);
      });
      for (i = 0; i < entries.length; i++) {
        mapSet(cloned, structuredCloneInternal(entries[i][0], map), structuredCloneInternal(entries[i][1], map));
      } break;
    case 'Set':
      entries = [];
      value.forEach(function (v) {
        push(entries, v);
      });
      for (i = 0; i < entries.length; i++) {
        setAdd(cloned, structuredCloneInternal(entries[i], map));
      } break;
    case 'Error':
      // in old FF, an own property check is needed to resolve a lazy Error#message
      hasOwn(value, 'message');
      createNonEnumerableProperty(cloned, 'message', structuredCloneInternal(value.message, map));
      if (hasOwn(value, 'cause')) {
        createNonEnumerableProperty(cloned, 'cause', structuredCloneInternal(value.cause, map));
      }
      if (name === 'AggregateError') {
        cloned.errors = structuredCloneInternal(value.errors, map);
      } else if (name === 'SuppressedError') {
        cloned.error = structuredCloneInternal(value.error, map);
        cloned.suppressed = structuredCloneInternal(value.suppressed, map);
      } // break omitted
    case 'DOMException':
      if (ERROR_STACK_INSTALLABLE) {
        createNonEnumerableProperty(cloned, 'stack', structuredCloneInternal(value.stack, map));
      }
  }

  return cloned;
};

// only references in our completed clones are updated; source getters are not revisited
var replaceReferences = function (map, replacements, clone) {
  var replace = function (value) {
    return mapHas(replacements, value) ? mapGet(replacements, value) : value;
  };
  mapIterate(map, function (cloned, original) {
    if (original === SHARED_OBJECTS || original === TRANSFER_BUFFERS) return;
    var type = classof(cloned);
    var entries, keys, key, value, j;
    if (type === 'Map') {
      entries = [];
      mapIterate(cloned, function (v, k) {
        push(entries, [replace(k), replace(v)]);
        mapRemove(cloned, k);
      });
      for (j = 0; j < entries.length; j++) mapSet(cloned, entries[j][0], entries[j][1]);
    } else if (type === 'Set') {
      entries = [];
      setIterate(cloned, function (v) {
        push(entries, replace(v));
        setRemove(cloned, v);
      });
      for (j = 0; j < entries.length; j++) setAdd(cloned, entries[j]);
    } else {
      if (type === 'Array' || type === 'Object') keys = objectKeys(cloned);
      else if (type === 'Error' || type === 'DOMException') keys = ['message', 'cause', 'errors', 'error', 'suppressed', 'stack'];
      if (keys) for (j = 0; j < keys.length; j++) {
        key = keys[j];
        if (hasOwn(cloned, key)) {
          value = cloned[key];
          if (mapHas(replacements, value)) cloned[key] = mapGet(replacements, value);
        }
      }
    }
  });
  return replace(clone);
};

// shared memory has no byte snapshot to take before visiting later properties
var resolveSharedClones = function (map, replacements) {
  var shared = mapGet(map, SHARED_OBJECTS);
  var copies = nativeRestrictedStructuredClone(shared);
  for (var i = 0; i < copies.length; i++) mapSet(replacements, mapGet(map, shared[i]), copies[i]);
};

var prepareTransfer = function (rawTransfer, map) {
  if (!isObject(rawTransfer)) throw new TypeError('Transfer option cannot be converted to a sequence');

  var transfer = [];

  // Web IDL sequence conversion leaves the iterator open if an element cannot be converted.
  iterateSimple(getIteratorRecord(rawTransfer), function (value) {
    push(transfer, anObject(value));
  });

  var i = 0;
  var length = lengthOfArrayLike(transfer);
  var buffers = new Set();
  var nativeTransfer = [];
  var hasObjects = false;
  var value, type, isMedia;

  while (i < length) {
    value = transfer[i++];
    type = classof(value);

    if (type === 'ArrayBuffer' ? setHas(buffers, value) : mapHas(map, value)) {
      throw new DOMException('Duplicate transferable', DATA_CLONE_ERROR);
    }

    if (type === 'ArrayBuffer') {
      if (!(detachTransferable && detachTransferable.isSupported()) && !isCallable(getBuiltInPrototypeMethod('ArrayBuffer', 'transfer'))) {
        throwUnpolyfillable(type, TRANSFERRING);
      }
      setAdd(buffers, value);
      // Keep attached host buffers in mixed-list validation, e.g. Node's untransferable buffer pool.
      if (PROPER_TRANSFER_VALIDATION && length > 1 && !isDetached(value)) push(nativeTransfer, value);
      continue;
    }

    // Native buffer transfer does not imply support for AudioData / VideoFrame transfer.
    isMedia = type === 'AudioData' || type === 'VideoFrame';
    // Deno validates transferables after serialization; WebKit does so for shared buffers.
    if (isMedia || !PROPER_TRANSFER_VALIDATION || type === 'SharedArrayBuffer') switch (type) {
      case 'ImageBitmap':
        if (NATIVE_TRANSFER) break;
        if (!isConstructor(globalThis.OffscreenCanvas)) throwUnpolyfillable(type, TRANSFERRING);
        break;
      case 'AudioData':
      case 'VideoFrame':
        if (!isCallable(value.clone) || !isCallable(value.close)) throwUnpolyfillable(type, TRANSFERRING);
        break;
      case 'MediaSourceHandle':
      case 'MessagePort':
      case 'MIDIAccess':
      case 'OffscreenCanvas':
      case 'ReadableStream':
      case 'RTCDataChannel':
      case 'TransformStream':
      case 'WebTransportReceiveStream':
      case 'WebTransportSendStream':
      case 'WritableStream':
        if (NATIVE_TRANSFER) break;
        throwUnpolyfillable(type, TRANSFERRING);
        // break omitted
      default:
        throw new DOMException('This object cannot be transferred: ' + type, DATA_CLONE_ERROR);
    }

    if (PROPER_TRANSFER_VALIDATION && !isMedia) push(nativeTransfer, value);
    hasObjects = true;
    mapSet(map, value, { type: type });
  }

  if (hasObjects && nativeTransfer.length) {
    try {
      nativeStructuredClone(transferCheck, { transfer: nativeTransfer });
    } catch (error) {
      if (error !== transferCheck) throw error;
    }
  }

  return { list: transfer, buffers: buffers, hasObjects: hasObjects };
};

// Keep the transfer-list order, including buffers, if a later transfer fails.
var performTransfer = function (transfer, map, replacements) {
  var list = transfer.list;
  var value, placeholder, type, transferred, C, canvas, context;
  for (var i = 0; i < list.length; i++) {
    value = list[i];
    if (setHas(transfer.buffers, value)) {
      detachBuffer(value);
      continue;
    }
    placeholder = mapGet(map, value);
    type = placeholder.type;
    transferred = undefined;
    if (NATIVE_TRANSFER && type !== 'AudioData' && type !== 'VideoFrame') {
      transferred = nativeStructuredClone(value, { transfer: [value] });
    } else {
      switch (type) {
        case 'ImageBitmap':
          C = globalThis.OffscreenCanvas;
          try {
            canvas = new C(value.width, value.height);
            context = canvas.getContext('bitmaprenderer');
            context.transferFromImageBitmap(value);
            transferred = canvas.transferToImageBitmap();
          } catch (error) { /* empty */ }
          break;
        case 'AudioData':
        case 'VideoFrame':
          try {
            transferred = value.clone();
            value.close();
          } catch (error) { /* empty */ }
      }
    }
    if (transferred === undefined) throw new DOMException('This object cannot be transferred: ' + type, DATA_CLONE_ERROR);
    mapSet(replacements, placeholder, transferred);
  }
};

var detachBuffer = function (buffer) {
  if (isDetached(buffer)) throw new DOMException('ArrayBuffer is detached', DATA_CLONE_ERROR);
  if (detachTransferable && detachTransferable.isSupported()) {
    detachTransferable(buffer);
  } else {
    var transfer = getBuiltInPrototypeMethod('ArrayBuffer', 'transfer');
    if (!isCallable(transfer)) throwUnpolyfillable('ArrayBuffer', TRANSFERRING);
    call(transfer, buffer);
  }
  if (!isDetached(buffer)) throw new TypeError('ArrayBuffer is not detachable');
};

// `structuredClone` method
// https://html.spec.whatwg.org/multipage/structured-data.html#dom-structuredclone
$({ global: true, enumerable: true, sham: !PROPER_TRANSFER, forced: FORCED_REPLACEMENT }, {
  structuredClone: function structuredClone(value /* , { transfer } */) {
    var options = validateArgumentsLength(arguments.length, 1) > 1 && !isNullOrUndefined(arguments[1]) ? anObject(arguments[1]) : undefined;
    var transfer = options ? options.transfer : undefined;
    var map = isObject(value) ? new Map() : undefined;
    var transfers, replacements;

    if (transfer !== undefined) {
      if (!map) map = new Map();
      transfers = prepareTransfer(transfer, map);
      mapSet(map, TRANSFER_BUFFERS, transfers.buffers);
    }

    var clone = structuredCloneInternal(value, map);
    if (map && mapHas(map, SHARED_OBJECTS)) {
      replacements = new Map();
      resolveSharedClones(map, replacements);
    }

    // Transfer after cloning so views of transferred buffers can be cloned.
    // https://github.com/zloirock/core-js/issues/1265
    if (transfers) {
      if (transfers.hasObjects && !replacements) replacements = new Map();
      performTransfer(transfers, map, replacements);
    }

    return replacements ? replaceReferences(map, replacements, clone) : clone;
  }
});


/***/ }),
/* 519 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getInternalState = __webpack_require__(56).get;
var nativeSource = __webpack_require__(520);

var RegExpPrototype = RegExp.prototype;

// The native matcher only knows the translated pattern when named groups are emulated.
module.exports = function (it) {
  var rawSource = getInternalState(it).rawSource;
  if (rawSource) return rawSource;
  if (nativeSource && it !== RegExpPrototype) try {
    return nativeSource(it);
  } catch (error) { /* RegExp-like object */ }
  return it.source;
};


/***/ }),
/* 520 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var defineProperty = __webpack_require__(24).f;
var fails = __webpack_require__(8);
var uncurryThis = __webpack_require__(6);
var uncurryThisAccessor = __webpack_require__(78);

var RegExpPrototype = RegExp.prototype;
var getSource = uncurryThisAccessor(RegExpPrototype, 'source', 'get');
var toSource;

// Rhino accepts an own getter, and its native toSource still reads the current matcher after compile.
if (!getSource && DESCRIPTORS && !fails(function () {
  var re = /a/;
  defineProperty(re, 'source', { configurable: true, get: function () { return 'b'; } });
  // eslint-disable-next-line es/no-nonstandard-regexp-prototype-properties -- Rhino's native matcher
  toSource = uncurryThis(RegExpPrototype.toSource);
  return re.source !== 'b' || toSource(re) !== '/a/';
})) {
  var slice = uncurryThis(''.slice);
  var lastIndexOf = uncurryThis(''.lastIndexOf);
  getSource = function (re) {
    var literal = toSource(re);
    return slice(literal, 1, lastIndexOf(literal, '/'));
  };
}

module.exports = getSource;


/***/ }),
/* 521 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's replaced to module below
__webpack_require__(522);


/***/ }),
/* 522 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);
var USE_NATIVE_URL = __webpack_require__(523);
var ENVIRONMENT = __webpack_require__(21);
var globalThis = __webpack_require__(2);
var bind = __webpack_require__(101);
var uncurryThis = __webpack_require__(6);
var uncurryThisAccessor = __webpack_require__(78);
var defineBuiltIn = __webpack_require__(52);
var defineBuiltInAccessor = __webpack_require__(142);
var anInstance = __webpack_require__(158);
var hasOwn = __webpack_require__(5);
var assign = __webpack_require__(524);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var arraySlice = __webpack_require__(198);
var multibyte = __webpack_require__(467);
var domainToASCII = __webpack_require__(527);
var percentCoding = __webpack_require__(531);
var $toString = __webpack_require__(84);
var toUSVString = __webpack_require__(533);
var setToStringTag = __webpack_require__(165);
var validateArgumentsLength = __webpack_require__(499);
var URLSearchParamsState = __webpack_require__(534);
var InternalStateModule = __webpack_require__(56);

var setInternalState = InternalStateModule.set;
var hasInternalState = InternalStateModule.has;
var getInternalURLState = InternalStateModule.getterFor('URL');
var percentDecode = percentCoding.decode;
var percentEncode = percentCoding.encode;
var codeAt = multibyte.codeAt;
var charAtMultibyte = multibyte.charAt;

var NativeURL = globalThis.URL;
var NativeURLPrototype = NativeURL && NativeURL.prototype;
var TypeError = globalThis.TypeError;
var parseInt = globalThis.parseInt;
var floor = Math.floor;
var pow = Math.pow;
var charAt = uncurryThis(''.charAt);
var exec = uncurryThis(/./.exec);
var join = uncurryThis([].join);
var numberToString = uncurryThis(1.1.toString);
var pop = uncurryThis([].pop);
var push = uncurryThis([].push);
var replace = uncurryThis(''.replace);
var split = uncurryThis(''.split);
var stringSlice = uncurryThis(''.slice);
var toLowerCase = uncurryThis(''.toLowerCase);
var unshift = uncurryThis([].unshift);

var INVALID_AUTHORITY = 'Invalid authority';
var INVALID_SCHEME = 'Invalid scheme';
var INVALID_HOST = 'Invalid host';
var INVALID_PORT = 'Invalid port';

var ALPHA = /[a-z]/i;
var ALPHANUMERIC_PLUS_MINUS_DOT = /[\d+\-.a-z]/i;
var DIGIT = /\d/;
var HEX_START = /^0x/i;
var OCT = /^[0-7]+$/;
var DEC = /^\d+$/;
var HEX = /^[\da-f]+$/i;
/* eslint-disable regexp/no-control-character -- safe */
// https://url.spec.whatwg.org/#forbidden-domain-code-point
var FORBIDDEN_DOMAIN_CODE_POINT = /[\u0000-\u0020#%/:<>?@[\\\]^|\u007F]/;
// https://url.spec.whatwg.org/#forbidden-host-code-point
var FORBIDDEN_HOST_CODE_POINT = /[\0\t\n\r #/:<>?@[\\\]^|]/;
var LEADING_C0_CONTROL_OR_SPACE = /^[\u0000-\u0020]+/;
var TRAILING_C0_CONTROL_OR_SPACE = /(^|[^\u0000-\u0020])[\u0000-\u0020]+$/;
var TAB_AND_NEW_LINE = /[\t\n\r]/g;
/* eslint-enable regexp/no-control-character -- safe */
// eslint-disable-next-line no-unassigned-vars -- expected `undefined` value
var EOF;

// the state of the native object for a URL that the native parser rejects
var NATIVE_FALLBACK = 'about:blank';
// Deno, Bun and Node take only native `URL` objects in their APIs: some of them look for the native prototype
// in the prototype chain of an object, some read the internal state of a native object. There, an instance is
// a native object that inherits from the polyfill and whose internal state follows the state of the polyfill.
// Browsers have no APIs that tell a native `URL` object from any other one.
var nativeSetHref = setPrototypeOf && (ENVIRONMENT === 'DENO' || ENVIRONMENT === 'BUN' || ENVIRONMENT === 'NODE') && !fails(function () {
  // an object with an internal state is an instance of the polyfill of another copy of core-js
  return hasInternalState(new NativeURL(NATIVE_FALLBACK));
}) && uncurryThisAccessor(NativeURLPrototype, 'href', 'set');

var stringToCodePoints = function (string) {
  var result = [];
  var index = 0;
  var chr;
  while (index < string.length) {
    chr = charAtMultibyte(string, index);
    push(result, chr);
    index += chr.length;
  }
  return result;
};

// https://url.spec.whatwg.org/#ends-in-a-number-checker
var endsInNumber = function (input) {
  var parts = split(input, '.');
  var last, hexPart;
  if (parts[parts.length - 1] === '') {
    if (parts.length === 1) return false;
    parts.length--;
  }
  last = parts[parts.length - 1];
  if (exec(DEC, last)) return true;
  if (exec(HEX_START, last)) {
    hexPart = stringSlice(last, 2);
    return hexPart === '' || !!exec(HEX, hexPart);
  }
  return false;
};

// https://url.spec.whatwg.org/#concept-ipv4-parser
var parseIPv4 = function (input) {
  var parts = split(input, '.');
  var partsLength, numbers, index, part, radix, number, ipv4;
  if (parts.length && parts[parts.length - 1] === '') {
    parts.length--;
  }
  partsLength = parts.length;
  if (partsLength > 4) return null;
  numbers = [];
  for (index = 0; index < partsLength; index++) {
    part = parts[index];
    if (part === '') return null;
    radix = 10;
    if (part.length > 1 && charAt(part, 0) === '0') {
      radix = exec(HEX_START, part) ? 16 : 8;
      part = stringSlice(part, radix === 8 ? 1 : 2);
    }
    if (part === '') {
      number = 0;
    } else {
      if (!exec(radix === 10 ? DEC : radix === 8 ? OCT : HEX, part)) return null;
      number = parseInt(part, radix);
    }
    push(numbers, number);
  }
  for (index = 0; index < partsLength; index++) {
    number = numbers[index];
    if (index === partsLength - 1) {
      if (number >= pow(256, 5 - partsLength)) return null;
    } else if (number > 255) return null;
  }
  ipv4 = pop(numbers);
  for (index = 0; index < numbers.length; index++) {
    ipv4 += numbers[index] * pow(256, 3 - index);
  }
  return ipv4;
};

// https://url.spec.whatwg.org/#concept-ipv6-parser
// eslint-disable-next-line max-statements -- TODO
var parseIPv6 = function (input) {
  var address = [0, 0, 0, 0, 0, 0, 0, 0];
  var pieceIndex = 0;
  var compress = null;
  var pointer = 0;
  var value, length, numbersSeen, ipv4Piece, number, swaps, swap;

  var chr = function () {
    return charAt(input, pointer);
  };

  if (chr() === ':') {
    if (charAt(input, 1) !== ':') return;
    pointer += 2;
    pieceIndex++;
    compress = pieceIndex;
  }
  while (chr()) {
    if (pieceIndex === 8) return;
    if (chr() === ':') {
      if (compress !== null) return;
      pointer++;
      pieceIndex++;
      compress = pieceIndex;
      continue;
    }
    value = length = 0;
    while (length < 4 && exec(HEX, chr())) {
      value = value * 16 + parseInt(chr(), 16);
      pointer++;
      length++;
    }
    if (chr() === '.') {
      if (length === 0) return;
      pointer -= length;
      if (pieceIndex > 6) return;
      numbersSeen = 0;
      while (chr()) {
        ipv4Piece = null;
        if (numbersSeen > 0) {
          if (chr() === '.' && numbersSeen < 4) pointer++;
          else return;
        }
        if (!exec(DIGIT, chr())) return;
        while (exec(DIGIT, chr())) {
          number = parseInt(chr(), 10);
          if (ipv4Piece === null) ipv4Piece = number;
          else if (ipv4Piece === 0) return;
          else ipv4Piece = ipv4Piece * 10 + number;
          if (ipv4Piece > 255) return;
          pointer++;
        }
        address[pieceIndex] = address[pieceIndex] * 256 + ipv4Piece;
        numbersSeen++;
        if (numbersSeen === 2 || numbersSeen === 4) pieceIndex++;
      }
      if (numbersSeen !== 4) return;
      break;
    }
    if (chr() === ':') {
      pointer++;
      if (!chr()) return;
    } else if (chr()) return;
    address[pieceIndex++] = value;
  }
  if (compress !== null) {
    swaps = pieceIndex - compress;
    pieceIndex = 7;
    while (pieceIndex !== 0 && swaps > 0) {
      swap = address[pieceIndex];
      address[pieceIndex--] = address[compress + swaps - 1];
      address[compress + --swaps] = swap;
    }
  } else if (pieceIndex !== 8) return;
  return address;
};

var findLongestZeroSequence = function (ipv6) {
  var maxIndex = null;
  var maxLength = 1;
  var currStart = null;
  var currLength = 0;
  var index = 0;
  for (; index < 8; index++) {
    if (ipv6[index] !== 0) {
      if (currLength > maxLength) {
        maxIndex = currStart;
        maxLength = currLength;
      }
      currStart = null;
      currLength = 0;
    } else {
      if (currStart === null) currStart = index;
      ++currLength;
    }
  }
  return currLength > maxLength ? currStart : maxIndex;
};

// https://url.spec.whatwg.org/#host-serializing
var serializeHost = function (host) {
  var result, index, compress, ignore0;

  // ipv4
  if (typeof host == 'number') {
    result = [];
    for (index = 0; index < 4; index++) {
      unshift(result, host % 256);
      host = floor(host / 256);
    }
    return join(result, '.');
  }

  // ipv6
  if (typeof host == 'object') {
    result = '';
    compress = findLongestZeroSequence(host);
    for (index = 0; index < 8; index++) {
      if (ignore0 && host[index] === 0) continue;
      if (ignore0) ignore0 = false;
      if (compress === index) {
        result += index ? ':' : '::';
        ignore0 = true;
      } else {
        result += numberToString(host[index], 16);
        if (index < 7) result += ':';
      }
    }
    return '[' + result + ']';
  }

  return host;
};

// https://url.spec.whatwg.org/#c0-control-percent-encode-set
// empty because the set is the code points outside U+0020..U+007E, which the range
// check below already covers; the sets extending it only add code points inside it
var C0ControlPercentEncodeSet = {};
var queryPercentEncodeSet = assign({}, C0ControlPercentEncodeSet, { ' ': 1, '"': 1, '#': 1, '<': 1, '>': 1 });
var specialQueryPercentEncodeSet = assign({}, queryPercentEncodeSet, { "'": 1 });
var fragmentPercentEncodeSet = assign({}, C0ControlPercentEncodeSet, { ' ': 1, '"': 1, '<': 1, '>': 1, '`': 1 });
var pathPercentEncodeSet = assign({}, fragmentPercentEncodeSet, { '#': 1, '?': 1, '{': 1, '}': 1, '^': 1 });
var userinfoPercentEncodeSet = assign(
  {},
  pathPercentEncodeSet,
  { '/': 1, ':': 1, ';': 1, '=': 1, '@': 1, '[': 1, '\\': 1, ']': 1, '^': 1, '|': 1 }
);

// https://url.spec.whatwg.org/#string-utf-8-percent-encode
var utf8PercentEncode = function (chr, set) {
  var code = codeAt(chr, 0);
  // percent-encoding leaves ' alone, but it belongs to the special-query percent-encode set
  return code >= 0x20 && code < 0x7F && !hasOwn(set, chr) ? chr : chr === "'" && hasOwn(set, chr) ? '%27' : percentEncode(chr);
};

// https://url.spec.whatwg.org/#special-scheme
var specialSchemes = {
  ftp: 21,
  file: null,
  http: 80,
  https: 443,
  ws: 80,
  wss: 443
};

// https://url.spec.whatwg.org/#windows-drive-letter
var isWindowsDriveLetter = function (string, normalized) {
  var second;
  return string.length === 2 && exec(ALPHA, charAt(string, 0))
    && ((second = charAt(string, 1)) === ':' || (!normalized && second === '|'));
};

// https://url.spec.whatwg.org/#start-with-a-windows-drive-letter
var startsWithWindowsDriveLetter = function (string) {
  var third;
  return string.length > 1 && isWindowsDriveLetter(stringSlice(string, 0, 2)) && (
    string.length === 2 ||
    ((third = charAt(string, 2)) === '/' || third === '\\' || third === '?' || third === '#')
  );
};

// https://url.spec.whatwg.org/#single-dot-path-segment
var isSingleDot = function (segment) {
  return segment === '.' || toLowerCase(segment) === '%2e';
};

// https://url.spec.whatwg.org/#double-dot-path-segment
var isDoubleDot = function (segment) {
  segment = toLowerCase(segment);
  return segment === '..' || segment === '%2e.' || segment === '.%2e' || segment === '%2e%2e';
};

// States:
var SCHEME_START = {};
var SCHEME = {};
var NO_SCHEME = {};
var SPECIAL_RELATIVE_OR_AUTHORITY = {};
var PATH_OR_AUTHORITY = {};
var RELATIVE = {};
var RELATIVE_SLASH = {};
var SPECIAL_AUTHORITY_SLASHES = {};
var SPECIAL_AUTHORITY_IGNORE_SLASHES = {};
var AUTHORITY = {};
var HOST = {};
var HOSTNAME = {};
var PORT = {};
var FILE = {};
var FILE_SLASH = {};
var FILE_HOST = {};
var PATH_START = {};
var PATH = {};
var CANNOT_BE_A_BASE_URL_PATH = {};
var QUERY = {};
var FRAGMENT = {};

var URLState = function (url, parseOnly, base) {
  var urlString = $toString(url);
  var baseState, failure, searchParams;
  if (parseOnly) {
    failure = this.parse(urlString);
    if (failure) throw new TypeError(failure);
    this.searchParams = null;
  } else {
    if (base !== undefined) baseState = new URLState(base, true);
    failure = this.parse(urlString, null, baseState);
    if (failure) throw new TypeError(failure);
    searchParams = new URLSearchParamsState();
    searchParams.bindURL(this);
    this.searchParams = searchParams;
  }
};

URLState.prototype = {
  type: 'URL',
  // https://url.spec.whatwg.org/#url-parsing
  // eslint-disable-next-line max-statements -- TODO
  parse: function (input, stateOverride, base) {
    var url = this;
    var state = stateOverride || SCHEME_START;
    var pointer = 0;
    var buffer = '';
    var seenAt = false;
    var seenBracket = false;
    var seenPasswordToken = false;
    var codePoints, chr, bufferCodePoints, failure;

    // Normalize lone surrogates before removing tabs and newlines can join them.
    input = toUSVString(input);

    if (!stateOverride) {
      url.scheme = '';
      url.username = '';
      url.password = '';
      url.host = null;
      url.port = null;
      url.path = [];
      url.query = null;
      url.fragment = null;
      url.cannotBeABaseURL = false;
      input = replace(input, LEADING_C0_CONTROL_OR_SPACE, '');
      input = replace(input, TRAILING_C0_CONTROL_OR_SPACE, '$1');
    }

    input = replace(input, TAB_AND_NEW_LINE, '');

    codePoints = stringToCodePoints(input);

    while (pointer <= codePoints.length) {
      chr = codePoints[pointer];
      switch (state) {
        case SCHEME_START:
          if (chr && exec(ALPHA, chr)) {
            buffer += toLowerCase(chr);
            state = SCHEME;
          } else if (!stateOverride) {
            state = NO_SCHEME;
            continue;
          } else return INVALID_SCHEME;
          break;

        case SCHEME:
          if (chr && exec(ALPHANUMERIC_PLUS_MINUS_DOT, chr)) {
            buffer += toLowerCase(chr);
          } else if (chr === ':') {
            if (stateOverride && (
              (url.isSpecial() !== hasOwn(specialSchemes, buffer)) ||
              (buffer === 'file' && (url.includesCredentials() || url.port !== null)) ||
              (url.scheme === 'file' && url.host === '')
            )) return;
            url.scheme = buffer;
            if (stateOverride) {
              if (url.isSpecial() && specialSchemes[url.scheme] === url.port) url.port = null;
              return;
            }
            buffer = '';
            if (url.scheme === 'file') {
              state = FILE;
            } else if (url.isSpecial() && base && base.scheme === url.scheme) {
              state = SPECIAL_RELATIVE_OR_AUTHORITY;
            } else if (url.isSpecial()) {
              state = SPECIAL_AUTHORITY_SLASHES;
            } else if (codePoints[pointer + 1] === '/') {
              state = PATH_OR_AUTHORITY;
              pointer++;
            } else {
              url.cannotBeABaseURL = true;
              push(url.path, '');
              state = CANNOT_BE_A_BASE_URL_PATH;
            }
          } else if (!stateOverride) {
            buffer = '';
            state = NO_SCHEME;
            pointer = 0;
            continue;
          } else return INVALID_SCHEME;
          break;

        case NO_SCHEME:
          if (!base || (base.cannotBeABaseURL && chr !== '#')) return INVALID_SCHEME;
          if (base.cannotBeABaseURL && chr === '#') {
            url.scheme = base.scheme;
            url.path = arraySlice(base.path);
            url.query = base.query;
            url.fragment = '';
            url.cannotBeABaseURL = true;
            state = FRAGMENT;
            break;
          }
          state = base.scheme === 'file' ? FILE : RELATIVE;
          continue;

        case SPECIAL_RELATIVE_OR_AUTHORITY:
          if (chr === '/' && codePoints[pointer + 1] === '/') {
            state = SPECIAL_AUTHORITY_IGNORE_SLASHES;
            pointer++;
          } else {
            state = RELATIVE;
            continue;
          } break;

        case PATH_OR_AUTHORITY:
          if (chr === '/') {
            state = AUTHORITY;
            break;
          }
          state = PATH;
          continue;

        case RELATIVE:
          url.scheme = base.scheme;
          if (chr === EOF) {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            url.path = arraySlice(base.path);
            url.query = base.query;
          } else if (chr === '/' || (chr === '\\' && url.isSpecial())) {
            state = RELATIVE_SLASH;
          } else if (chr === '?') {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            url.path = arraySlice(base.path);
            url.query = '';
            state = QUERY;
          } else if (chr === '#') {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            url.path = arraySlice(base.path);
            url.query = base.query;
            url.fragment = '';
            state = FRAGMENT;
          } else {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            url.path = arraySlice(base.path);
            if (url.path.length) url.path.length--;
            state = PATH;
            continue;
          } break;

        case RELATIVE_SLASH:
          if (url.isSpecial() && (chr === '/' || chr === '\\')) {
            state = SPECIAL_AUTHORITY_IGNORE_SLASHES;
          } else if (chr === '/') {
            state = AUTHORITY;
          } else {
            url.username = base.username;
            url.password = base.password;
            url.host = base.host;
            url.port = base.port;
            state = PATH;
            continue;
          } break;

        case SPECIAL_AUTHORITY_SLASHES:
          state = SPECIAL_AUTHORITY_IGNORE_SLASHES;
          if (chr !== '/' || codePoints[pointer + 1] !== '/') continue;
          pointer++;
          break;

        case SPECIAL_AUTHORITY_IGNORE_SLASHES:
          if (chr !== '/' && chr !== '\\') {
            state = AUTHORITY;
            continue;
          } break;

        case AUTHORITY:
          if (chr === '@') {
            if (seenAt) buffer = '%40' + buffer;
            seenAt = true;
            bufferCodePoints = stringToCodePoints(buffer);
            for (var i = 0; i < bufferCodePoints.length; i++) {
              var codePoint = bufferCodePoints[i];
              if (codePoint === ':' && !seenPasswordToken) {
                seenPasswordToken = true;
                continue;
              }
              var encodedCodePoints = utf8PercentEncode(codePoint, userinfoPercentEncodeSet);
              if (seenPasswordToken) url.password += encodedCodePoints;
              else url.username += encodedCodePoints;
            }
            buffer = '';
          } else if (
            chr === EOF || chr === '/' || chr === '?' || chr === '#' ||
            (chr === '\\' && url.isSpecial())
          ) {
            if (seenAt && buffer === '') return INVALID_AUTHORITY;
            pointer -= stringToCodePoints(buffer).length + 1;
            buffer = '';
            state = HOST;
          } else buffer += chr;
          break;

        case HOST:
        case HOSTNAME:
          if (stateOverride && url.scheme === 'file') {
            state = FILE_HOST;
            continue;
          }
          if (chr === ':' && !seenBracket) {
            if (buffer === '') return INVALID_HOST;
            if (stateOverride === HOSTNAME) return;
            failure = url.parseHost(buffer);
            if (failure) return failure;
            buffer = '';
            state = PORT;
          } else if (
            chr === EOF || chr === '/' || chr === '?' || chr === '#' ||
            (chr === '\\' && url.isSpecial())
          ) {
            if (url.isSpecial() && buffer === '') return INVALID_HOST;
            if (stateOverride && buffer === '' && (url.includesCredentials() || url.port !== null)) return;
            failure = url.parseHost(buffer);
            if (failure) return failure;
            buffer = '';
            state = PATH_START;
            if (stateOverride) return;
            continue;
          } else {
            if (chr === '[') seenBracket = true;
            else if (chr === ']') seenBracket = false;
            buffer += chr;
          } break;

        case PORT:
          if (exec(DIGIT, chr)) {
            buffer += chr;
          } else if (
            chr === EOF || chr === '/' || chr === '?' || chr === '#' ||
            (chr === '\\' && url.isSpecial()) ||
            stateOverride
          ) {
            if (buffer !== '') {
              var port = parseInt(buffer, 10);
              if (port > 0xFFFF) return INVALID_PORT;
              url.port = (url.isSpecial() && port === specialSchemes[url.scheme]) ? null : port;
              buffer = '';
            }
            if (stateOverride) return;
            state = PATH_START;
            continue;
          } else return INVALID_PORT;
          break;

        case FILE:
          url.scheme = 'file';
          url.host = '';
          if (chr === '/' || chr === '\\') state = FILE_SLASH;
          else if (base && base.scheme === 'file') {
            switch (chr) {
              case EOF:
                url.host = base.host;
                url.path = arraySlice(base.path);
                url.query = base.query;
                break;
              case '?':
                url.host = base.host;
                url.path = arraySlice(base.path);
                url.query = '';
                state = QUERY;
                break;
              case '#':
                url.host = base.host;
                url.path = arraySlice(base.path);
                url.query = base.query;
                url.fragment = '';
                state = FRAGMENT;
                break;
              default:
                url.host = base.host;
                if (!startsWithWindowsDriveLetter(join(arraySlice(codePoints, pointer), ''))) {
                  url.path = arraySlice(base.path);
                  url.shortenPath();
                }
                state = PATH;
                continue;
            }
          } else {
            state = PATH;
            continue;
          } break;

        case FILE_SLASH:
          if (chr === '/' || chr === '\\') {
            state = FILE_HOST;
            break;
          }
          if (base && base.scheme === 'file') {
            url.host = base.host;
            if (!startsWithWindowsDriveLetter(join(arraySlice(codePoints, pointer), ''))
              && isWindowsDriveLetter(base.path[0], true)) push(url.path, base.path[0]);
          }
          state = PATH;
          continue;

        case FILE_HOST:
          if (chr === EOF || chr === '/' || chr === '\\' || chr === '?' || chr === '#') {
            if (!stateOverride && isWindowsDriveLetter(buffer)) {
              state = PATH;
            } else if (buffer === '') {
              url.host = '';
              if (stateOverride) return;
              state = PATH_START;
            } else {
              failure = url.parseHost(buffer);
              if (failure) return failure;
              if (url.host === 'localhost') url.host = '';
              if (stateOverride) return;
              buffer = '';
              state = PATH_START;
            } continue;
          }
          buffer += chr;
          break;

        case PATH_START:
          if (url.isSpecial()) {
            state = PATH;
            if (chr !== '/' && chr !== '\\') continue;
          } else if (!stateOverride && chr === '?') {
            url.query = '';
            state = QUERY;
          } else if (!stateOverride && chr === '#') {
            url.fragment = '';
            state = FRAGMENT;
          } else if (chr !== EOF) {
            state = PATH;
            if (chr !== '/') continue;
          } else if (stateOverride && url.host === null) {
            push(url.path, '');
          } break;

        case PATH:
          if (
            chr === EOF || chr === '/' ||
            (chr === '\\' && url.isSpecial()) ||
            (!stateOverride && (chr === '?' || chr === '#'))
          ) {
            if (isDoubleDot(buffer)) {
              url.shortenPath();
              if (chr !== '/' && !(chr === '\\' && url.isSpecial())) {
                push(url.path, '');
              }
            } else if (isSingleDot(buffer)) {
              if (chr !== '/' && !(chr === '\\' && url.isSpecial())) {
                push(url.path, '');
              }
            } else {
              if (url.scheme === 'file' && !url.path.length && isWindowsDriveLetter(buffer)) {
                buffer = charAt(buffer, 0) + ':'; // normalize windows drive letter
              }
              push(url.path, buffer);
            }
            buffer = '';
            if (chr === '?') {
              url.query = '';
              state = QUERY;
            } else if (chr === '#') {
              url.fragment = '';
              state = FRAGMENT;
            }
          } else {
            buffer += utf8PercentEncode(chr, pathPercentEncodeSet);
          } break;

        case CANNOT_BE_A_BASE_URL_PATH:
          if (chr === '?') {
            url.query = '';
            state = QUERY;
          } else if (chr === '#') {
            url.fragment = '';
            state = FRAGMENT;
          } else if (chr !== EOF) {
            if (chr === ' ') {
              url.path[0] += codePoints[pointer + 1] === '?' || codePoints[pointer + 1] === '#' ? '%20' : ' ';
            } else {
              url.path[0] += utf8PercentEncode(chr, C0ControlPercentEncodeSet);
            }
          } break;

        case QUERY:
          if (!stateOverride && chr === '#') {
            url.fragment = '';
            state = FRAGMENT;
          } else if (chr !== EOF) {
            url.query += utf8PercentEncode(chr, url.isSpecial() ? specialQueryPercentEncodeSet : queryPercentEncodeSet);
          } break;

        case FRAGMENT:
          if (chr !== EOF) url.fragment += utf8PercentEncode(chr, fragmentPercentEncodeSet);
          break;
      }

      pointer++;
    }
  },
  // https://url.spec.whatwg.org/#host-parsing
  parseHost: function (input) {
    var result, codePoints, index;
    if (charAt(input, 0) === '[') {
      if (charAt(input, input.length - 1) !== ']') return INVALID_HOST;
      result = parseIPv6(stringSlice(input, 1, -1));
      if (!result) return INVALID_HOST;
      this.host = result;
    // opaque host
    } else if (!this.isSpecial()) {
      if (exec(FORBIDDEN_HOST_CODE_POINT, input)) return INVALID_HOST;
      result = '';
      codePoints = stringToCodePoints(input);
      for (index = 0; index < codePoints.length; index++) {
        result += utf8PercentEncode(codePoints[index], C0ControlPercentEncodeSet);
      }
      this.host = result;
    } else {
      input = domainToASCII(percentDecode(input));
      if (input === null || exec(FORBIDDEN_DOMAIN_CODE_POINT, input)) return INVALID_HOST;
      if (endsInNumber(input)) {
        result = parseIPv4(input);
        if (result === null) return INVALID_HOST;
        this.host = result;
      } else {
        this.host = input;
      }
    }
  },
  // https://url.spec.whatwg.org/#cannot-have-a-username-password-port
  cannotHaveUsernamePasswordPort: function () {
    return this.host === null || this.host === '' || this.cannotBeABaseURL || this.scheme === 'file';
  },
  // https://url.spec.whatwg.org/#include-credentials
  includesCredentials: function () {
    return this.username !== '' || this.password !== '';
  },
  // https://url.spec.whatwg.org/#is-special
  isSpecial: function () {
    return hasOwn(specialSchemes, this.scheme);
  },
  // https://url.spec.whatwg.org/#shorten-a-urls-path
  shortenPath: function () {
    var path = this.path;
    var pathSize = path.length;
    if (pathSize && (this.scheme !== 'file' || pathSize !== 1 || !isWindowsDriveLetter(path[0], true))) {
      path.length--;
    }
  },
  // https://url.spec.whatwg.org/#concept-url-serializer
  serialize: function () {
    var url = this;
    var scheme = url.scheme;
    var username = url.username;
    var password = url.password;
    var host = url.host;
    var port = url.port;
    var path = url.path;
    var query = url.query;
    var fragment = url.fragment;
    var output = scheme + ':';
    if (host !== null) {
      output += '//';
      if (url.includesCredentials()) {
        output += username + (password ? ':' + password : '') + '@';
      }
      output += serializeHost(host);
      if (port !== null) output += ':' + port;
    }
    if (host === null && !url.cannotBeABaseURL && path.length > 1 && path[0] === '') output += '/.';
    output += url.cannotBeABaseURL ? path[0] : path.length ? '/' + join(path, '/') : '';
    if (query !== null) output += '?' + query;
    if (fragment !== null) output += '#' + fragment;
    return output;
  },
  // https://url.spec.whatwg.org/#dom-url-href
  setHref: function (href) {
    var state = new URLState(href, true);
    state.searchParams = this.searchParams;
    assign(this, state);
    this.searchParams.update();
  },
  // https://url.spec.whatwg.org/#dom-url-origin
  getOrigin: function () {
    var scheme = this.scheme;
    var port = this.port;
    if (scheme === 'blob') try {
      var pathURL = new URLState(this.getPathname(), true);
      var $scheme = pathURL.scheme;
      return $scheme === 'http' || $scheme === 'https' || $scheme === 'file'
        ? pathURL.getOrigin() : 'null';
    } catch (error) {
      return 'null';
    }
    if (scheme === 'file' || !this.isSpecial()) return 'null';
    return scheme + '://' + serializeHost(this.host) + (port !== null ? ':' + port : '');
  },
  // https://url.spec.whatwg.org/#dom-url-protocol
  getProtocol: function () {
    return this.scheme + ':';
  },
  setProtocol: function (protocol) {
    this.parse($toString(protocol) + ':', SCHEME_START);
  },
  // https://url.spec.whatwg.org/#dom-url-username
  getUsername: function () {
    return this.username;
  },
  setUsername: function (username) {
    var codePoints = stringToCodePoints($toString(username));
    if (this.cannotHaveUsernamePasswordPort()) return;
    this.username = '';
    for (var i = 0; i < codePoints.length; i++) {
      this.username += utf8PercentEncode(codePoints[i], userinfoPercentEncodeSet);
    }
  },
  // https://url.spec.whatwg.org/#dom-url-password
  getPassword: function () {
    return this.password;
  },
  setPassword: function (password) {
    var codePoints = stringToCodePoints($toString(password));
    if (this.cannotHaveUsernamePasswordPort()) return;
    this.password = '';
    for (var i = 0; i < codePoints.length; i++) {
      this.password += utf8PercentEncode(codePoints[i], userinfoPercentEncodeSet);
    }
  },
  // https://url.spec.whatwg.org/#dom-url-host
  getHost: function () {
    var host = this.host;
    var port = this.port;
    return host === null ? ''
      : port === null ? serializeHost(host)
      : serializeHost(host) + ':' + port;
  },
  setHost: function (host) {
    if (this.cannotBeABaseURL) return;
    this.parse(host, HOST);
  },
  // https://url.spec.whatwg.org/#dom-url-hostname
  getHostname: function () {
    var host = this.host;
    return host === null ? '' : serializeHost(host);
  },
  setHostname: function (hostname) {
    if (this.cannotBeABaseURL) return;
    this.parse(hostname, HOSTNAME);
  },
  // https://url.spec.whatwg.org/#dom-url-port
  getPort: function () {
    var port = this.port;
    return port === null ? '' : $toString(port);
  },
  setPort: function (port) {
    if (this.cannotHaveUsernamePasswordPort()) return;
    port = $toString(port);
    if (port === '') this.port = null;
    else this.parse(port, PORT);
  },
  // https://url.spec.whatwg.org/#dom-url-pathname
  getPathname: function () {
    var path = this.path;
    return this.cannotBeABaseURL ? path[0] : path.length ? '/' + join(path, '/') : '';
  },
  setPathname: function (pathname) {
    if (this.cannotBeABaseURL) return;
    this.path = [];
    this.parse(pathname, PATH_START);
  },
  // https://url.spec.whatwg.org/#dom-url-search
  getSearch: function () {
    var query = this.query;
    return query ? '?' + query : '';
  },
  setSearch: function (search) {
    search = $toString(search);
    if (search === '') {
      this.query = null;
    } else {
      if (charAt(search, 0) === '?') search = stringSlice(search, 1);
      this.query = '';
      this.parse(search, QUERY);
    }
    this.searchParams.update();
  },
  // https://url.spec.whatwg.org/#dom-url-searchparams
  getSearchParams: function () {
    return this.searchParams.getFacade();
  },
  // https://url.spec.whatwg.org/#dom-url-hash
  getHash: function () {
    var fragment = this.fragment;
    return fragment ? '#' + fragment : '';
  },
  setHash: function (hash) {
    hash = $toString(hash);
    if (hash === '') {
      this.fragment = null;
      return;
    }
    if (charAt(hash, 0) === '#') hash = stringSlice(hash, 1);
    this.fragment = '';
    this.parse(hash, FRAGMENT);
  },
  update: function () {
    this.query = this.searchParams.serialize() || null;
    this.sync();
    if (!DESCRIPTORS) {
      this.facade.href = this.serialize();
      this.facade.search = this.getSearch();
    }
  },
  // writes the state to the native object of the instance
  sync: function () {
    if (nativeSetHref) try {
      nativeSetHref(this.facade, this.serialize());
    } catch (error) {
      nativeSetHref(this.facade, NATIVE_FALLBACK);
    }
  }
};

// `URL` constructor
// https://url.spec.whatwg.org/#url-class
var URLConstructor = function URL(url /* , base */) {
  var that = anInstance(this, URLPrototype);
  var base = validateArgumentsLength(arguments.length, 1) > 1 ? arguments[1] : undefined;
  var state = new URLState(url, false, base);
  // the prototype of the created object is kept for subclasses
  if (nativeSetHref) that = setPrototypeOf(new NativeURL(NATIVE_FALLBACK), getPrototypeOf(that));
  setInternalState(that, state);
  state.sync();
  if (!DESCRIPTORS) {
    that.href = state.serialize();
    that.origin = state.getOrigin();
    that.protocol = state.getProtocol();
    that.username = state.getUsername();
    that.password = state.getPassword();
    that.host = state.getHost();
    that.hostname = state.getHostname();
    that.port = state.getPort();
    that.pathname = state.getPathname();
    that.search = state.getSearch();
    that.searchParams = state.getSearchParams();
    that.hash = state.getHash();
  }
  return that;
};

var URLPrototype = URLConstructor.prototype;

if (nativeSetHref) setPrototypeOf(URLPrototype, NativeURLPrototype);

var accessorDescriptor = function (getter, setter) {
  return {
    get: function () {
      return getInternalURLState(this)[getter]();
    },
    set: setter && function (value) {
      var state = getInternalURLState(this);
      state[setter]($toString(value));
      state.sync();
    },
    configurable: true,
    enumerable: true
  };
};

if (DESCRIPTORS) {
  // `URL.prototype.href` accessors pair
  // https://url.spec.whatwg.org/#dom-url-href
  defineBuiltInAccessor(URLPrototype, 'href', accessorDescriptor('serialize', 'setHref'));
  // `URL.prototype.origin` getter
  // https://url.spec.whatwg.org/#dom-url-origin
  defineBuiltInAccessor(URLPrototype, 'origin', accessorDescriptor('getOrigin'));
  // `URL.prototype.protocol` accessors pair
  // https://url.spec.whatwg.org/#dom-url-protocol
  defineBuiltInAccessor(URLPrototype, 'protocol', accessorDescriptor('getProtocol', 'setProtocol'));
  // `URL.prototype.username` accessors pair
  // https://url.spec.whatwg.org/#dom-url-username
  defineBuiltInAccessor(URLPrototype, 'username', accessorDescriptor('getUsername', 'setUsername'));
  // `URL.prototype.password` accessors pair
  // https://url.spec.whatwg.org/#dom-url-password
  defineBuiltInAccessor(URLPrototype, 'password', accessorDescriptor('getPassword', 'setPassword'));
  // `URL.prototype.host` accessors pair
  // https://url.spec.whatwg.org/#dom-url-host
  defineBuiltInAccessor(URLPrototype, 'host', accessorDescriptor('getHost', 'setHost'));
  // `URL.prototype.hostname` accessors pair
  // https://url.spec.whatwg.org/#dom-url-hostname
  defineBuiltInAccessor(URLPrototype, 'hostname', accessorDescriptor('getHostname', 'setHostname'));
  // `URL.prototype.port` accessors pair
  // https://url.spec.whatwg.org/#dom-url-port
  defineBuiltInAccessor(URLPrototype, 'port', accessorDescriptor('getPort', 'setPort'));
  // `URL.prototype.pathname` accessors pair
  // https://url.spec.whatwg.org/#dom-url-pathname
  defineBuiltInAccessor(URLPrototype, 'pathname', accessorDescriptor('getPathname', 'setPathname'));
  // `URL.prototype.search` accessors pair
  // https://url.spec.whatwg.org/#dom-url-search
  defineBuiltInAccessor(URLPrototype, 'search', accessorDescriptor('getSearch', 'setSearch'));
  // `URL.prototype.searchParams` getter
  // https://url.spec.whatwg.org/#dom-url-searchparams
  defineBuiltInAccessor(URLPrototype, 'searchParams', accessorDescriptor('getSearchParams'));
  // `URL.prototype.hash` accessors pair
  // https://url.spec.whatwg.org/#dom-url-hash
  defineBuiltInAccessor(URLPrototype, 'hash', accessorDescriptor('getHash', 'setHash'));
}

// `URL.prototype.toJSON` method
// https://url.spec.whatwg.org/#dom-url-tojson
defineBuiltIn(URLPrototype, 'toJSON', function toJSON() {
  return getInternalURLState(this).serialize();
}, { enumerable: true });

// `URL.prototype.toString` method
// https://url.spec.whatwg.org/#URL-stringification-behavior
defineBuiltIn(URLPrototype, 'toString', function toString() {
  return getInternalURLState(this).serialize();
}, { enumerable: true });

if (NativeURL) {
  var nativeCreateObjectURL = NativeURL.createObjectURL;
  var nativeRevokeObjectURL = NativeURL.revokeObjectURL;
  // `URL.createObjectURL` method
  // https://developer.mozilla.org/en-US/docs/Web/API/URL/createObjectURL_static
  if (nativeCreateObjectURL) defineBuiltIn(URLConstructor, 'createObjectURL', bind(nativeCreateObjectURL, NativeURL), { enumerable: true });
  // `URL.revokeObjectURL` method
  // https://developer.mozilla.org/en-US/docs/Web/API/URL/revokeObjectURL_static
  if (nativeRevokeObjectURL) defineBuiltIn(URLConstructor, 'revokeObjectURL', bind(nativeRevokeObjectURL, NativeURL), { enumerable: true });
}

setToStringTag(URLConstructor, 'URL');

// The pure version needs its own constructor when replacing static methods like `parse`.
$({ global: true, constructor: true, wrap: true, arity: 1, forced: !USE_NATIVE_URL, sham: !DESCRIPTORS }, {
  URL: URLConstructor
});


/***/ }),
/* 523 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var getBuiltIn = __webpack_require__(36);
var fails = __webpack_require__(8);
var wellKnownSymbol = __webpack_require__(12);
var DESCRIPTORS = __webpack_require__(25);
var ENVIRONMENT = __webpack_require__(21);
var IS_PURE = __webpack_require__(15);

var denoVersion = getBuiltIn('Deno', 'version');
var ITERATOR = wellKnownSymbol('iterator');

// an invalid URL that the native constructor does not reject
var accepts = function (input) {
  try {
    // eslint-disable-next-line no-restricted-globals -- required for testing
    return !!new URL(input);
  } catch (error) { /* empty */ }
};

module.exports = !fails(function () {
  /* eslint-disable no-restricted-globals -- required for testing */
  // Deno 1.25-1.43 drops the `__proto__` record key once the accessor is installed,
  // even if polyfill is loaded after this check
  if (denoVersion && /^1\.(?:2[5-9]|3\d|4[0-3])\./.test(denoVersion.deno)) return true;
  // eslint-disable-next-line unicorn/relative-url-style -- required for testing
  var url = new URL('b?a=1&b=2&c=3', 'https://a');
  var params = url.searchParams;
  var params2 = new URLSearchParams('a=1&a=2&b=3');
  var result = '';
  url.pathname = 'c%20d';
  params.forEach(function (value, key) {
    params['delete']('b');
    result += key + value;
  });
  params2['delete']('a', 2);
  // `undefined` case is a Chromium 117 bug
  // https://issues.chromium.org/issues/40278437
  params2['delete']('b', undefined);
  return (IS_PURE && (!url.toJSON || !params2.has('a', 1) || params2.has('a', 2) || !params2.has('a', undefined) || params2.has('b')))
    || (!params.size && (IS_PURE || !DESCRIPTORS))
    || !params.sort
    || url.href !== 'https://a/c%20d?a=1&c=3'
    || params.get('c') !== '3'
    || String(new URLSearchParams('?a=1')) !== 'a=1'
    || !params[ITERATOR]
    // throws in Edge
    || new URL('https://a@b').username !== 'a'
    || new URLSearchParams(new URLSearchParams('a=b')).get('a') !== 'b'
    // not punycoded in Edge
    || new URL('https://\u0442\u0435\u0441\u0442').host !== 'xn--e1aybc'
    // not escaped in Chrome 62-
    || new URL('https://a#\u0431').hash !== '#%D0%B1'
    // fails in Chrome 66-
    || result !== 'a1c3'
    // throws in Safari 14.0-: https://bugs.webkit.org/show_bug.cgi?id=215734
    || new URL('https://x', undefined).host !== 'x'
    // forbidden host code points are accepted in Safari 15.3-, NodeJS 18.5- and Deno 1.25.1-
    || accepts('http://a\u0001b')
    // hosts ending in an invalid number are accepted there, in Chrome 94- and Firefox 118-
    || accepts('http://foo.09')
    // non-special URLs have no host in Chrome 129- and Firefox 132-
    // eslint-disable-next-line unicorn/relative-url-style -- required for testing
    || new URL('i', 'sc://ho/pa').host !== 'ho'
    // and accept forbidden host code points there
    || accepts('sc://a<b')
    // hosts that are IPv4 addresses only after percent-decoding break URLs
    // in NodeJS 18.17 - 18.19, 20.0 - 20.11 and 21.0 - 21.6
    || new URL('http://127.0.0.%31').host !== '127.0.0.1'
    // Bun 0.2.0-1.0.3 gets the origin of blob URLs wrong. Earlier Bun cannot safely replace both constructors.
    // https://github.com/oven-sh/bun/pull/5825
    || (ENVIRONMENT === 'BUN' && new URL('blob:https://a/b').origin !== 'https://a')
    // record keys that shadow `Object.prototype` are dropped in NodeJS 16.17 - 18.16 and 19
    || String(new URLSearchParams({ constructor: 1 })) !== 'constructor=1';
  /* eslint-enable no-restricted-globals -- required for testing */
});


/***/ }),
/* 524 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var V8_NAMES_ORDER_BUG = __webpack_require__(62);
var IE_NULL_PROTOTYPE_BUG = __webpack_require__(525);
var uncurryThis = __webpack_require__(6);
var fails = __webpack_require__(8);
var objectEnumerationBug = __webpack_require__(526);
var objectKeys = __webpack_require__(98);
var objectGetPrototypeOf = __webpack_require__(94);
var ownKeys = __webpack_require__(61);
var getOwnPropertyDescriptorModule = __webpack_require__(42);
var getOwnPropertySymbolsModule = __webpack_require__(73);
var toObject = __webpack_require__(46);
var IndexedObject = __webpack_require__(47);

// eslint-disable-next-line es/no-object-assign -- safe
var $assign = Object.assign;
var concat = uncurryThis([].concat);

// `Object.assign` method
// https://tc39.es/ecma262/#sec-object.assign
module.exports = objectEnumerationBug('assign') || fails(function () {
  // should work with symbols and should have deterministic property order (V8 bug)
  var A = {};
  var B = {};
  // eslint-disable-next-line es/no-symbol -- safe
  var symbol = Symbol('assign detection');
  var alphabet = 'abcdefghijklmnopqrst';
  A[symbol] = 7;
  // eslint-disable-next-line es/no-array-prototype-foreach -- safe
  alphabet.split('').forEach(function (chr) { B[chr] = chr; });
  return $assign({}, A)[symbol] !== 7 || objectKeys($assign({}, B)).join('') !== alphabet;
}) ? function assign(target, source) { // eslint-disable-line no-unused-vars -- required for `.length`
  var T = toObject(target);
  var argumentsLength = arguments.length;
  var index = 1;
  var getOwnPropertySymbols = getOwnPropertySymbolsModule.f;
  var getOwnPropertyDescriptor = getOwnPropertyDescriptorModule.f;
  while (argumentsLength > index) {
    var S = IndexedObject(arguments[index++]);
    var IE_WORKAROUND = IE_NULL_PROTOTYPE_BUG && objectGetPrototypeOf(S) === null;
    var keys = DESCRIPTORS && !V8_NAMES_ORDER_BUG ? ownKeys(S) : objectKeys(S);
    if ((!DESCRIPTORS || V8_NAMES_ORDER_BUG) && getOwnPropertySymbols) keys = concat(keys, getOwnPropertySymbols(S));
    var length = keys.length;
    var j = 0;
    var key, descriptor;
    while (length > j) {
      key = keys[j++];
      descriptor = DESCRIPTORS && getOwnPropertyDescriptor(S, key);
      if (!DESCRIPTORS || (descriptor ? descriptor.enumerable : IE_WORKAROUND && key in S)) T[key] = S[key];
    }
  } return T;
} : $assign;


/***/ }),
/* 525 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);

// TODO: remove in core-js@4
// IE10 cannot get descriptors of integer keys on some null-prototype objects.
module.exports = DESCRIPTORS && fails(function () {
  // eslint-disable-next-line es/no-object-create -- required for testing
  var object = Object.create(null);
  object[2] = 2;
  // eslint-disable-next-line es/no-object-getownpropertydescriptor -- required for testing
  return !Object.getOwnPropertyDescriptor(object, 2);
});


/***/ }),
/* 526 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);

// eslint-disable-next-line es/no-object-defineproperty -- required for testing
var defineProperty = Object.defineProperty;

// Rhino skips keys that become enumerable, and Edge can copy keys that become non-enumerable.
module.exports = function (METHOD_NAME) {
  var method = Object[METHOD_NAME];
  return !method || DESCRIPTORS && fails(function () {
    var read = '';
    var source = { a: 1, b: 2, c: 3 };
    defineProperty(source, 'b', { enumerable: false });
    defineProperty(source, 'a', { get: function () {
      defineProperty(source, 'b', { enumerable: true, get: function () { read += 'b'; } });
      defineProperty(source, 'c', { enumerable: false, get: function () { read += 'c'; } });
    } });
    if (METHOD_NAME === 'assign') method({}, source);
    else method(source);
    return read !== 'b';
  });
};


/***/ }),
/* 527 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var uncurryThis = __webpack_require__(102);
var punycode = __webpack_require__(528);
var data = __webpack_require__(530);

var fromCharCode = String.fromCharCode;
var fromCodePoint = punycode.ucs2encode;
var toCodePoints = punycode.ucs2decode;
// captured on load, checked by behavior on the first use
// eslint-disable-next-line es/no-string-prototype-normalize -- safe
var normalize = uncurryThis(''.normalize);
var charAt = uncurryThis(''.charAt);
var charCodeAt = uncurryThis(''.charCodeAt);
var exec = uncurryThis(/./.exec);
var join = uncurryThis([].join);
var push = uncurryThis([].push);
var split = uncurryThis(''.split);
var stringIndexOf = uncurryThis(''.indexOf);
var stringSlice = uncurryThis(''.slice);
var toLowerCase = uncurryThis(''.toLowerCase);

// eslint-disable-next-line regexp/no-control-character -- safe
var NON_ASCII = /[^\u0000-\u007F]/;
var SEPARATORS = /[.\u3002\uFF0E\uFF61]/;
// Mathematical Latin letters encoded in Letterlike Symbols, with their UTS#46 mappings.
var MATH_LATIN_CHARACTERS = '\u2102\u2107\u210A\u210B\u210C\u210D\u210E\u210F\u2110\u2111\u2112\u2113\u2115'
  + '\u2119\u211A\u211B\u211C\u211D\u2124\u2128\u212C\u212D\u212F\u2130\u2131'
  + '\u2133\u2134\u2139\u2145\u2146\u2147\u2148\u2149';
var MATH_LATIN_MAPPING = 'c\u025Bghhhh\u0127iillnpqrrrzzbceefmoiddeij';
var CYRILLIC_MAPPING = '\u0432\u0434\u043E\u0441\u0442\u0442\u044A\u0463\uA64B';
// Supplementary capitals that older engines do not lowercase: the first one, the last one, the distance.
var SUPPLEMENTARY_CAPITALS = [
  [0x10400, 0x10427, 0x28], // Deseret
  [0x104B0, 0x104D3, 0x28], // Osage
  [0x10C80, 0x10CB2, 0x40], // Old Hungarian
  [0x118A0, 0x118BF, 0x20], // Warang Citi
  [0x1E900, 0x1E921, 0x22] // Adlam
];
// Bidi classes: R holds R and AL, NEUTRAL holds ES, CS, ET, ON and BN
var L = 0;
var R = 1;
var AN = 2;
var EN = 3;
var NSM = 4;
var NEUTRAL = 5;

var tables = {};
// tables of normalization-sensitive code points newer than the native normalization
var untrusted = [];
var NFC_SUPPORT = false;
var NFKC_SUPPORT = false;
var initialized = false;

// the format is described in the data module
var unpack = function (packed) {
  var result = [];
  var value = 0;
  var code = 0;
  var index = 0;
  var digit;
  for (; index < packed.length; index++) {
    digit = charCodeAt(packed, index);
    if (digit > 96) value = value * 26 + digit - 97;
    else {
      push(result, code += value * 26 + digit - 65);
      value = 0;
    }
  }
  return result;
};

var inTable = function (table, code) {
  var low = 0;
  var high = table.length;
  var middle;
  while (low < high) {
    middle = low + high >> 1;
    if (table[middle] > code) high = middle;
    else low = middle + 1;
  }
  return low % 2 === 1;
};

var has = function (name, code) {
  return inTable(tables[name] || (tables[name] = unpack(data[name])), code);
};

var initialize = function () {
  var index = 0;
  initialized = true;
  // a stub returns its argument, so the forms are checked separately and by the result
  if (!normalize) return;
  NFC_SUPPORT = normalize('A\u030A', 'NFC') === '\u00C5';
  NFKC_SUPPORT = normalize('\uFB03', 'NFKC') === 'ffi';
  if (NFC_SUPPORT) for (; index < data.sentinels.length; index++) {
    // a combining mark known to the normalization is reordered with the marks around it
    if (charAt(normalize('\u0301' + data.sentinels[index] + '\u0316', 'NFC'), 0) === '\u0301') {
      push(untrusted, unpack(data.sensitive[index]));
    }
  }
};

// IDNA status valid or deviation, https://www.unicode.org/reports/tr46/#IDNA_Mapping_Table
var isValid = function (code) {
  return code < 0x80 ? code < 0x41 || code > 0x5A : has('valid', code);
};

var isIgnored = function (code) {
  return code === 0xAD || code === 0x34F || code === 0x200B || code === 0x3164
    || code === 0xFEFF || code === 0xFFA0
    || (code >= 0x115F && code <= 0x1160)
    || (code >= 0x17B4 && code <= 0x17B5)
    || (code >= 0x180B && code <= 0x180F)
    || (code >= 0x2060 && code <= 0x2064) || (code >= 0x206A && code <= 0x206F)
    || (code >= 0xFE00 && code <= 0xFE0F)
    || (code >= 0x1BCA0 && code <= 0x1BCA3)
    || (code >= 0x1D173 && code <= 0x1D17A)
    || (code >= 0xE0100 && code <= 0xE01EF);
};

// Unassigned positions of the mathematical Latin alphabets, which the mapping below would turn into letters.
var isUnassignedMathematical = function (code) {
  switch (code) {
    case 0x1D455: case 0x1D49D: case 0x1D4A0: case 0x1D4A1:
    case 0x1D4A3: case 0x1D4A4: case 0x1D4A7: case 0x1D4A8:
    case 0x1D4AD: case 0x1D4BA: case 0x1D4BC: case 0x1D4C4:
    case 0x1D506: case 0x1D50B: case 0x1D50C: case 0x1D515:
    case 0x1D51D: case 0x1D53A: case 0x1D53F: case 0x1D545:
    case 0x1D547: case 0x1D548: case 0x1D549: case 0x1D551:
      return true;
  } return false;
};

// The mapping of a code point that is neither valid nor ignored. It covers what the native normalization
// and case mapping miss or do not know yet; a result that is still not valid is rejected by the validation.
var mapCodePoint = function (code, character) {
  var index, range;
  // Mathematical Latin alphabets repeat A-Z / a-z.
  if (code >= 0x1D400 && code <= 0x1D6A3) return fromCharCode(0x61 + (code - 0x1D400) % 26);
  // Mathematical bold, double-struck, sans-serif, sans-serif bold, and monospace digits.
  if (code >= 0x1D7CE && code <= 0x1D7FF) return fromCharCode(0x30 + (code - 0x1D7CE) % 10);
  // Additional mathematical Latin letters, including the missing alphabet positions.
  if (code >= 0x2102 && code <= 0x2149) {
    index = stringIndexOf(MATH_LATIN_CHARACTERS, character);
    if (index !== -1) return charAt(MATH_LATIN_MAPPING, index);
  }
  // full-width forms
  if (code >= 0xFF01 && code <= 0xFF5E) return toLowerCase(fromCharCode(code - 0xFEE0));
  // Cherokee case folding uses capitals, unlike lowercasing
  if (code >= 0x13F8 && code <= 0x13FD) return fromCharCode(code - 8);
  if (code >= 0xAB70 && code <= 0xABBF) return fromCharCode(code - 0x97D0);
  // Georgian capitals, which some engines lowercase to Mkhedruli instead of Nuskhuri
  if (code >= 0x10A0 && code <= 0x10CD) return fromCharCode(code + 0x1C60);
  // historic Cyrillic letters
  if (code >= 0x1C80 && code <= 0x1C88) return charAt(CYRILLIC_MAPPING, code - 0x1C80);
  // Greek ypogegrammeni / prosgegrammeni expands to a separate iota
  if (code >= 0x1F80 && code <= 0x1FAF) {
    return fromCharCode((code & 7) + (code < 0x1F90 ? 0x1F00 : code < 0x1FA0 ? 0x1F20 : 0x1F60)) + '\u03B9';
  }
  if (code > 0xFFFF) for (index = 0; index < SUPPLEMENTARY_CAPITALS.length; index++) {
    range = SUPPLEMENTARY_CAPITALS[index];
    if (code >= range[0] && code <= range[1]) return fromCodePoint(code + range[2]);
  }
  switch (code) {
    // Mathematical italic dotless i / j and the Unicode 18 long s ligature.
    case 0x1D6A4: return '\u0131';
    case 0x1D6A5: return '\u0237';
    case 0x1D6A6: return 'ss';
    case 0x345: return '\u03B9';
    // some engines lowercase these two capitals to other letters
    case 0x130: return 'i\u0307';
    case 0x18E: return '\u01DD';
    // old V8 lowercases even an isolated capital sigma to final sigma
    case 0x3A3: return '\u03C3';
    case 0x1FB2: return '\u1F70\u03B9';
    case 0x1FB3: case 0x1FBC: return '\u03B1\u03B9';
    case 0x1FB4: return '\u03AC\u03B9';
    case 0x1FB7: return '\u1FB6\u03B9';
    case 0x1FC2: return '\u1F74\u03B9';
    case 0x1FC3: case 0x1FCC: return '\u03B7\u03B9';
    case 0x1FC4: return '\u03AE\u03B9';
    case 0x1FC7: return '\u1FC6\u03B9';
    case 0x1FF2: return '\u1F7C\u03B9';
    case 0x1FF3: case 0x1FFC: return '\u03C9\u03B9';
    case 0x1FF4: return '\u03CE\u03B9';
    case 0x1FF7: return '\u1FF6\u03B9';
  }
  // Lowercase each code point independently, without the Final_Sigma context.
  return toLowerCase(character);
};

// https://www.unicode.org/reports/tr46/#ProcessingStepMap
// `null` for a code point that must not be mapped: an unassigned position of the mathematical alphabets
// or a compatibility character that brings a label separator
var mapDomain = function (domain) {
  var codePoints = toCodePoints(domain);
  var result = '';
  var index = 0;
  var code, character, compatible, pieces, pieceIndex, piece;
  for (; index < codePoints.length; index++) {
    code = codePoints[index];
    character = fromCodePoint(code);
    if (code < 0x80) result += toLowerCase(character);
    // valid code points and deviations stay as they are, whatever the engine knows about them
    else if (has('valid', code)) result += character;
    else if (isIgnored(code)) continue;
    else if (code === 0x3002 || code === 0xFF0E || code === 0xFF61) result += '.';
    else if (isUnassignedMathematical(code)) return null;
    else {
      // old JavaScriptCore returns a Latin-1 string as it is, so such a code point is normalized with a wider one
      compatible = !NFKC_SUPPORT ? character
        : code < 0x100 ? stringSlice(normalize(character + '\u4E00', 'NFKC'), 0, -1)
        : normalize(character, 'NFKC');
      if (compatible === character) result += mapCodePoint(code, character);
      else {
        if (exec(SEPARATORS, compatible)) return null;
        pieces = toCodePoints(compatible);
        for (pieceIndex = 0; pieceIndex < pieces.length; pieceIndex++) {
          piece = pieces[pieceIndex];
          // a final sigma that is not in the input is a compatibility variant of sigma
          result += piece === 0x3C2 ? '\u03C3' : isValid(piece) ? fromCodePoint(piece) : mapCodePoint(piece, fromCodePoint(piece));
        }
      }
    }
  }
  return result;
};

var isTransparent = function (code) {
  return has('bidiNSM', code) || has('transparent', code);
};

// https://www.rfc-editor.org/rfc/rfc5892.html#appendix-A.1
// https://www.rfc-editor.org/rfc/rfc5892.html#appendix-A.2
var checkJoiners = function (codePoints) {
  var length = codePoints.length;
  var index = 0;
  var code, cursor;
  for (; index < length; index++) {
    code = codePoints[index];
    if (code !== 0x200C && code !== 0x200D) continue;
    if (index && has('virama', codePoints[index - 1])) continue;
    if (code === 0x200D) return false;
    for (cursor = index - 1; cursor >= 0 && isTransparent(codePoints[cursor]);) cursor--;
    if (cursor < 0 || !(has('joiningL', codePoints[cursor]) || has('joiningD', codePoints[cursor]))) return false;
    for (cursor = index + 1; cursor < length && isTransparent(codePoints[cursor]);) cursor++;
    if (cursor === length || !(has('joiningR', codePoints[cursor]) || has('joiningD', codePoints[cursor]))) return false;
  }
  return true;
};

// https://www.unicode.org/reports/tr46/#Validity_Criteria
// with the URL Standard parameters, without the Bidi rule, which needs the whole domain
var isValidLabel = function (codePoints) {
  var length = codePoints.length;
  var index = 0;
  var code, guard;
  for (; index < length; index++) {
    code = codePoints[index];
    if (!isValid(code)) return false;
    for (guard = 0; guard < untrusted.length; guard++) {
      if (inTable(untrusted[guard], code)) return false;
    }
  }
  code = codePoints[0];
  // General_Category=Mark
  return !(code > 0x2FF && (has('bidiNSM', code) || has('mark', code))) && checkJoiners(codePoints);
};

var bidiClass = function (code) {
  if (code < 0x80) return code > 0x60 && code < 0x7B ? L : code > 0x2F && code < 0x3A ? EN : NEUTRAL;
  return has('bidiR', code) ? R
    : has('bidiAN', code) ? AN
    : has('bidiEN', code) ? EN
    : has('bidiNSM', code) ? NSM
    : has('bidiNeutral', code) ? NEUTRAL
    : L;
};

// https://www.rfc-editor.org/rfc/rfc5893.html#section-2
var checkBidi = function (codePoints) {
  var first = bidiClass(codePoints[0]);
  var rtl = first === R;
  var last = first;
  var hasEN = false;
  var hasAN = false;
  var index = 0;
  var type;
  if (!rtl && first !== L) return false;
  for (; index < codePoints.length; index++) {
    type = bidiClass(codePoints[index]);
    if (type === NSM) continue;
    if (type === EN) hasEN = true;
    else if (type === AN) hasAN = true;
    if (rtl ? type === L : type === R || type === AN) return false;
    last = type;
  }
  return rtl ? (last === R || last === EN || last === AN) && !(hasEN && hasAN) : last === L || last === EN;
};

// https://url.spec.whatwg.org/#concept-domain-to-ascii
// UTS#46 processing with the URL Standard parameters over the native normalization and case mapping.
// The mapping and normalization tables are too large to ship, so what the engine does not provide
// is rejected rather than converted to another host. Code points, marks, joiners and the Bidi rule
// are validated against Unicode tables shipped with the polyfill.
// Not covered:
// - in engines without `String.prototype.normalize`, domains are not normalized and compatibility
//   characters outside the mapping above are rejected;
// - code points newer than the Unicode version of the engine are rejected if they are
//   normalization-sensitive or need a mapping outside the mapping above.
module.exports = function (domain) {
  var labels, validated, index, label, codePoints, bidi, cursor, code, encoded;
  // an ASCII domain only needs lowercasing, whatever its Punycode labels hold
  if (!exec(NON_ASCII, domain)) return domain === '' ? null : toLowerCase(domain);
  if (!initialized) initialize();
  domain = mapDomain(domain);
  if (domain === null) return null;
  if (NFC_SUPPORT) domain = normalize(domain, 'NFC');
  labels = split(domain, '.');
  validated = [];
  bidi = false;
  for (index = 0; index < labels.length; index++) {
    label = labels[index];
    if (stringSlice(label, 0, 4) === 'xn--') {
      if (exec(NON_ASCII, label)) return null;
      label = punycode.decode(stringSlice(label, 4));
      if (label === null || !exec(NON_ASCII, label) || stringSlice(label, 0, 4) === 'xn--') return null;
      if (NFC_SUPPORT && normalize(label, 'NFC') !== label) return null;
    }
    codePoints = toCodePoints(label);
    if (!isValidLabel(codePoints)) return null;
    for (cursor = 0; !bidi && cursor < codePoints.length; cursor++) {
      code = codePoints[cursor];
      // the first right-to-left code point is U+0590
      bidi = code > 0x58F && (has('bidiR', code) || has('bidiAN', code));
    }
    if (exec(NON_ASCII, label)) {
      encoded = punycode.encode(label);
      if (encoded === null) return null;
      label = 'xn--' + encoded;
    }
    labels[index] = label;
    push(validated, codePoints);
  }
  // a domain with a right-to-left label is a Bidi domain name, its every label follows the Bidi rule
  if (bidi) for (index = 0; index < validated.length; index++) {
    if (validated[index].length && !checkBidi(validated[index])) return null;
  }
  domain = join(labels, '.');
  return domain === '' ? null : domain;
};


/***/ }),
/* 528 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// based on https://github.com/mathiasbynens/punycode.js/blob/main/punycode.js
// TODO: in core-js@4, replace the direct /modules/ require with an implicit dependency
__webpack_require__(529);
var uncurryThis = __webpack_require__(6);
var getBuiltInPrototypeMethod = __webpack_require__(132);

var arraySort = uncurryThis(getBuiltInPrototypeMethod('Array', 'sort'));

var maxInt = 2147483647; // aka. 0x7FFFFFFF or 2^31-1
var base = 36;
var tMin = 1;
var tMax = 26;
var skew = 38;
var damp = 700;
var initialBias = 72;
var initialN = 128; // 0x80
var delimiter = '-'; // '\x2D'
var baseMinusTMin = base - tMin;

var floor = Math.floor;
var fromCharCode = String.fromCharCode;
var charCodeAt = uncurryThis(''.charCodeAt);
var join = uncurryThis([].join);
var lastIndexOf = uncurryThis(''.lastIndexOf);
var push = uncurryThis([].push);

/**
 * Creates an array containing the numeric code points of each Unicode
 * character in the string. While JavaScript uses UCS-2 internally,
 * this function will convert a pair of surrogate halves (each of which
 * UCS-2 exposes as separate characters) into a single code point,
 * matching UTF-16.
 */
var ucs2decode = function (string) {
  var output = [];
  var counter = 0;
  var length = string.length;
  while (counter < length) {
    var value = charCodeAt(string, counter++);
    if (value >= 0xD800 && value <= 0xDBFF && counter < length) {
      // It's a high surrogate, and there is a next character.
      var extra = charCodeAt(string, counter++);
      if ((extra & 0xFC00) === 0xDC00) { // Low surrogate.
        push(output, ((value & 0x3FF) << 10) + (extra & 0x3FF) + 0x10000);
      } else {
        // It's an unmatched surrogate; only append this code unit, in case the
        // next code unit is the high surrogate of a surrogate pair.
        push(output, value);
        counter--;
      }
    } else {
      push(output, value);
    }
  }
  return output;
};

/**
 * Creates a string of a Unicode code point, a pair of surrogate halves
 * for a code point of a supplementary plane.
 */
var ucs2encode = function (codePoint) {
  return codePoint < 0x10000
    ? fromCharCode(codePoint)
    : fromCharCode(0xD7C0 + (codePoint >> 10), 0xDC00 + (codePoint & 0x3FF));
};

/**
 * Converts a digit/integer into a basic code point.
 */
var digitToBasic = function (digit) {
  //  0..25 map to ASCII a..z
  // 26..35 map to ASCII 0..9
  return digit + 22 + 75 * (digit < 26);
};

/**
 * Bias adaptation function as per section 3.4 of RFC 3492.
 * https://datatracker.ietf.org/doc/html/rfc3492#section-3.4
 */
var adapt = function (delta, numPoints, firstTime) {
  var k = 0;
  delta = firstTime ? floor(delta / damp) : delta >> 1;
  delta += floor(delta / numPoints);
  while (delta > baseMinusTMin * tMax >> 1) {
    delta = floor(delta / baseMinusTMin);
    k += base;
  }
  return floor(k + (baseMinusTMin + 1) * delta / (delta + skew));
};

// Represent delta as a generalized variable-length integer.
var encodeDelta = function (delta, bias, output) {
  var k = base;
  while (true) {
    var t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
    if (delta < t) break;
    var deltaMinusT = delta - t;
    var baseMinusT = base - t;
    push(output, fromCharCode(digitToBasic(t + deltaMinusT % baseMinusT)));
    delta = floor(deltaMinusT / baseMinusT);
    k += base;
  }
  push(output, fromCharCode(digitToBasic(delta)));
};

// Build a Fenwick tree of handled positions in linear time.
var buildTree = function (tree) {
  var length = tree.length;
  for (var i = 1; i < length; i++) {
    var j = i + (i & -i);
    if (j < length) tree[j] += tree[i];
  }
};

var countBefore = function (tree, index) {
  var count = 0;
  for (; index > 0; index -= index & -index) count += tree[index];
  return count;
};

var addPosition = function (tree, index) {
  for (index++; index < tree.length; index += index & -index) tree[index]++;
};

/**
 * Converts a string of Unicode symbols (e.g. a domain name label) to a
 * Punycode string of ASCII-only symbols.
 * Returns `null` on overflow.
 */
var encode = function (input) {
  var output = [];
  var order = [];
  var tree = [0];

  // Convert the input in UCS-2 to an array of Unicode code points.
  input = ucs2decode(input);

  // Initialize the state.
  var n = initialN;
  var delta = 0;
  var bias = initialBias;
  var i, currentValue, count;

  // Handle the basic code points.
  for (i = 0; i < input.length; i++) {
    currentValue = input[i];
    tree[i + 1] = currentValue < 0x80 ? 1 : 0;
    if (currentValue < 0x80) {
      push(output, fromCharCode(currentValue));
    } else {
      push(order, i);
    }
  }

  // Sort positions by code point, keeping repeated code points in input order.
  arraySort(order, function (a, b) {
    return input[a] - input[b] || a - b;
  });

  buildTree(tree);

  var basicLength = output.length; // number of basic code points.
  var handledCPCount = basicLength; // number of code points that have been handled;

  // Finish the basic string with a delimiter unless it's empty.
  if (basicLength) {
    push(output, delimiter);
  }

  // Handle each distinct non-basic code point without rescanning the whole label.
  var start = 0;
  while (start < order.length) {
    var m = input[order[start]];
    var end = start;
    while (end < order.length && input[order[end]] === m) end++;

    // Increase `delta` enough to advance the decoder's <n,i> state to <m,0>, but guard against overflow.
    var handledBefore = handledCPCount;
    if (m - n > floor((maxInt - delta) / (handledBefore + 1))) {
      return null;
    }

    delta += (m - n) * (handledBefore + 1);
    n = m;

    var previousCount = 0;
    for (i = start; i < end; i++) {
      // Count handled positions before this occurrence, excluding earlier occurrences of m.
      count = countBefore(tree, order[i]);
      if (count - previousCount > maxInt - delta) return null;
      delta += count - previousCount;
      previousCount = count;

      encodeDelta(delta, bias, output);
      bias = adapt(delta, handledBefore + 1, handledCPCount === basicLength);
      delta = 0;
      handledCPCount++;
    }

    // Preserve the reference algorithm's trailing increments and overflow check.
    count = handledBefore - previousCount;
    if (count > maxInt - delta) return null;
    delta += count;

    // Equal code points become handled together, after their deltas have been emitted.
    if (end < order.length) {
      for (i = start; i < end; i++) {
        addPosition(tree, order[i]);
      }
    }

    delta++;
    n++;
    start = end;
  }
  return join(output, '');
};

/**
 * Converts a basic code point into a digit/integer.
 */
var basicToDigit = function (code) {
  return code > 0x2F && code < 0x3A ? code - 22
    : code > 0x40 && code < 0x5B ? code - 0x41
    : code > 0x60 && code < 0x7B ? code - 0x61
    : base;
};

/**
 * Converts a Punycode string of ASCII-only symbols to a string of Unicode symbols.
 * Returns `null` on malformed input, overflow, or a result that is not a sequence of scalar values.
 * https://datatracker.ietf.org/doc/html/rfc3492#section-6.2
 */
var decode = function (input) {
  var inputLength = input.length;
  var basicLength = lastIndexOf(input, delimiter);
  // Decoded code points with their positions at the moment of insertion.
  var codePoints = [];
  var positions = [];
  var output = [];
  var tree = [0];
  var n = initialN;
  var i = 0;
  var bias = initialBias;
  var index, oldi, w, k, digit, t, length, step, slot, next;

  if (basicLength < 0) basicLength = 0;
  length = basicLength;

  // Decode the generalized variable-length integers after the last delimiter, if there is one.
  for (index = basicLength ? basicLength + 1 : 0; index < inputLength;) {
    oldi = i;
    w = 1;
    for (k = base; ; k += base) {
      if (index >= inputLength) return null;
      digit = basicToDigit(charCodeAt(input, index++));
      if (digit >= base || digit > floor((maxInt - i) / w)) return null;
      i += digit * w;
      t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
      if (digit < t) break;
      if (w > floor(maxInt / (base - t))) return null;
      w *= base - t;
    }
    length++;
    bias = adapt(i - oldi, length, oldi === 0);
    if (floor(i / length) > maxInt - n) return null;
    n += floor(i / length);
    i %= length;
    if (n > 0x10FFFF || (n > 0xD7FF && n < 0xE000)) return null;
    push(codePoints, n);
    push(positions, i++);
  }

  // Place the code points from the last inserted one: each takes the free slot with the number
  // of its position, so nothing is shifted. The tree counts the free slots.
  for (index = 1; index <= length; index++) tree[index] = index & -index;
  for (step = 1; step << 1 <= length;) step <<= 1;
  for (index = codePoints.length - 1; index >= 0; index--) {
    slot = 0;
    k = positions[index];
    for (w = step; w; w >>= 1) {
      next = slot + w;
      if (next <= length && tree[next] <= k) {
        slot = next;
        k -= tree[next];
      }
    }
    output[slot] = ucs2encode(codePoints[index]);
    for (slot++; slot <= length; slot += slot & -slot) tree[slot]--;
  }

  // The basic code points take the remaining slots in their order.
  for (index = 0, slot = 0; index < basicLength; slot++) {
    if (output[slot] === undefined) output[slot] = fromCharCode(charCodeAt(input, index++));
  }

  return join(output, '');
};

module.exports = {
  decode: decode,
  encode: encode,
  ucs2decode: ucs2decode,
  ucs2encode: ucs2encode
};


/***/ }),
/* 529 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var hasIndex = __webpack_require__(66);
var createProperty = __webpack_require__(123);
var isArray = __webpack_require__(117);
var uncurryThis = __webpack_require__(6);
var aCallable = __webpack_require__(39);
var toObject = __webpack_require__(46);
var lengthOfArrayLike = __webpack_require__(70);
var deletePropertyOrThrow = __webpack_require__(124);
var toString = __webpack_require__(84);
var fails = __webpack_require__(8);
var DESCRIPTORS = __webpack_require__(25);
var internalSort = __webpack_require__(300);
var arrayMethodIsStrict = __webpack_require__(332);
var FF = __webpack_require__(301);
var IE_OR_EDGE = __webpack_require__(302);
var V8 = __webpack_require__(19);
var WEBKIT = __webpack_require__(303);

// eslint-disable-next-line es/no-object-defineproperty -- safe
var defineProperty = Object.defineProperty;
var test = [];
var nativeSort = uncurryThis(test.sort);

// IE8-
var FAILS_ON_UNDEFINED = fails(function () {
  test.sort(undefined);
});
// V8 bug
var FAILS_ON_NULL = fails(function () {
  test.sort(null);
});
// Old WebKit
var STRICT_METHOD = arrayMethodIsStrict('sort');

var STABLE_SORT = !fails(function () {
  // feature detection can be too slow, so check engines versions
  if (V8) return V8 < 70;
  if (FF && FF > 3) return;
  if (IE_OR_EDGE) return true;
  if (WEBKIT) return WEBKIT < 603;

  var result = '';
  var code, chr, value, index;

  // generate an array with more 512 elements (Chakra and old V8 fails only in this case)
  for (code = 65; code < 76; code++) {
    chr = String.fromCharCode(code);

    switch (code) {
      case 66: case 69: case 70: case 72: value = 3; break;
      case 68: case 71: value = 4; break;
      default: value = 2;
    }

    for (index = 0; index < 47; index++) {
      test.push({ k: chr + index, v: value });
    }
  }

  test.sort(function (a, b) { return b.v - a.v; });

  for (index = 0; index < test.length; index++) {
    chr = test[index].k.charAt(0);
    if (result.charAt(result.length - 1) !== chr) result += chr;
  }

  return result !== 'DGBEFHACIJK';
});

// https://github.com/tc39/ecma262/pull/4103
// Firefox < 52 (in 46 - 51 with a non-numeric comparator; in 15 unconditionally),
// Ladybird < 2026.48.0, Hermes and Rhino access index 0 for length 1
var ACCESSES_SINGLE_ELEMENT = STABLE_SORT && DESCRIPTORS && fails(function () {
  var noop = function () { return 0; };
  // eslint-disable-next-line no-throw-literal -- needed for testing
  var descriptor = { get: function () { throw 1; } };
  var array = defineProperty([0], 0, descriptor);
  var object = defineProperty({ length: 1 }, 0, descriptor);
  nativeSort(array);
  nativeSort(array, noop);
  nativeSort(object);
  nativeSort(object, noop);
});

var FORCED = FAILS_ON_UNDEFINED || !FAILS_ON_NULL || !STRICT_METHOD || !STABLE_SORT || ACCESSES_SINGLE_ELEMENT;

var getSortCompare = function (comparefn) {
  return function (x, y) {
    if (y === undefined) return -1;
    if (x === undefined) return 1;
    if (comparefn !== undefined) return +comparefn(x, y) || 0;
    var xString = toString(x);
    var yString = toString(y);
    return xString === yString ? 0 : xString > yString ? 1 : -1;
  };
};

// `Array.prototype.sort` method
// https://tc39.es/ecma262/#sec-array.prototype.sort
$({ target: 'Array', proto: true, forced: FORCED }, {
  sort: function sort(comparefn) {
    if (comparefn !== undefined) aCallable(comparefn);

    var array = toObject(this);

    var arrayLength;
    if (!STABLE_SORT || ACCESSES_SINGLE_ELEMENT) {
      arrayLength = lengthOfArrayLike(array);
      // https://github.com/tc39/ecma262/pull/4103
      if (arrayLength < 2) return array;
    }

    if (STABLE_SORT && (!ACCESSES_SINGLE_ELEMENT || isArray(array))) {
      return comparefn === undefined ? nativeSort(array) : nativeSort(array, comparefn);
    }

    var items = [];
    var itemsLength = 0;
    var index, element;

    for (index = 0; index < arrayLength; index++) {
      if (hasIndex(array, index)) {
        element = array[index];
        // avoid prototype index accessors on the scratch array while keeping packed writes in the common case
        if (hasIndex(items, itemsLength)) createProperty(items, itemsLength, element);
        else items[itemsLength] = element;
        itemsLength++;
      }
    }

    // Safari 5.1 does not update array `length` on `Object.defineProperty`
    items.length = itemsLength;

    internalSort(items, getSortCompare(comparefn));

    index = 0;

    while (index < itemsLength) array[index] = items[index++];
    while (index < arrayLength) deletePropertyOrThrow(array, index++);

    return array;
  }
});


/***/ }),
/* 530 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// Generated by scripts/build-url-idna-data.mjs from the Unicode Character Database 18.0.0, do not edit.
// Each table holds the distances between the code points where the membership changes, as base 26 numbers:
// lowercase letters are the leading digits, an uppercase letter is the last one.
// All tables but `valid` are defined only on the code points of `valid`.
/* eslint-disable @stylistic/max-len -- generated data */
module.exports = {
  valid: 'gFHBBBCBBBCECDBDBXBHbHBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBDBBCBBBBBBDBBBBBBBCBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBCBBBBBBBCBBBCBDCEBCBDDCBCBBBBBCBBCBBCBDBBBCDBHKBBBBBBBBBBBBBBCBBBBBBBBBBBBBBBBBCEBDBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBHCBCCBBEBBBBBBBBdTJbFGCFdNCBDJBbGBBBBBBBBDDSBbBbJIBBBBBBBBBBBBBBBBBBBBBBBBBDBCBBBCCbZbWBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBJBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBCBBBBBBBBBBBBCBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBbPbUBDCDBcFGbBEGRWBdKEdWBbWCcHCdXOcHCbXCPBbCCBBLFbGHcXBeNIbKBICCCWBHBBDECJCCCEIBIECZCDBGECCWBHBBCBCCCBBFECCDDBKBJRKDBJBDBWBHBCBFCKBDBDCBPECMHHBDBICCCWBHBCBFCJCCCDFFHFCSKCBGDDBEDCBBBCDCDDDMEFDDBECBGBOVFNBDBXBQCJBDBEHCBDBCCECKHWBDBXBKBFCJBDBEHCFDBECKBDMNBDBbZBDBGEQCbABDBSDYBJBBCHDBEGBBBIGKCDMbYBHEbDbLCBBBFBYBBBMBKCFBBBHBKECbGMBcCBEBEBEBEBEBMBDECBBFHBRBEBEBEBEBEBMBDBPBNbLgEbWbSBdUCiYBECHBBBECbPBECbHBECHBBBECPBcFBECcPCbGDbAGdIKyQBbCDdLHWJYJUMNBDBCMcACbOCKGKGLFKGdLHbRFcSKbFBMEMEBDbQCFLbSEbAGLDcKCcNBbDCLGKGOCcNPcZBgKIcIDPDbZKBcBIIbRFbSDBLBSBbCNBbIbLcMBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBFCCBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBJIGKIIIIGKIIIIBBBBBBBBBBBBBbZCEBPBJDDCIDBEOBVCCBBFBMDBIDCBCEBBBIDNBHbWBQIBbCLbHTBDBLBCCFCDBBBBBBBEBLBGEFGbWDBFBCEgACBCjOCjVWLgEbyNBdZDdXBfVCfIbWbWBBDCBBBBBBEBBCBGFBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBIBBBEBBFbTBBFBCcEIBOYJHBHBHBHBHBHBHBHBeWCEbCbABEBdFkKBBbZBBDFBdICCCCBdRGbRdSCOcSKQcUIbVBoUbqqFDcDJnKVBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBTBBBBBBBBBBBBBBBBBBBBBBBBBBBBCdMIbIBBBBBBBBBBBBBDBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBIBBBBCBBBBBBBBEBBBCBBBDBBBBBBBBBBBBBBBBBBBBFBFBBBBBBBBBBBBBBBEBBBCBBBBBBBBBBBBBBBbACCbZDKGcEIcSIMGeMLbEDdABLEbHBcDJOCKCdZYbCKGCGCGJHBHBbSEJBCdGbUCKGqnSMXEbXmxMCBBBCKBBBBCCDjKBfRbHnZScMCcCIbTDbGQVCbSBpGMBbABTBCBPCObIeTFDEbTDdKBNDBbVbUfAbDDbXPbCEbKJbEFbRFbEBbLEOdEeOCKbUbKEbOIcALBbNLBPBHBCDcAMlZJWKIYBeXGCBBbSBCDBCXBcUIJbWTBCFbHDbBFbBbMcEEUCbYBCFIBDBbDCDEKHJHcMbGbNEMJcCDbDCbBFbAHEMHdCcVePbZHbUIKGQZbDICiAbFBbQBDCCQGBbMBcEIbQWbAbMbCUXJdAEbKJcKBFNZHKGcBBSIbNJdSBULSBbVcKHBBBEBPBLGcHFKGEBICCCWBHBCBFBKCCCDCBGBFHCHDFLKBBCBBbMBKBBCBBEBKBCICbDdOBFbEcUIKgKcCCbMbIcRLKGNTcGGKGUbCbBCPEXhDcIfCbZMICBCIBCBbEBCCMJKcSICbUCLbBcUIdFNcVHLdHIdKbIOKGJBbTBOKbDDbGCWBOcVHBCBbSDBBCBJIKGGBCBbLBCBGHKGbSEKGCjEZHRBbPDbDdHBPbYNbjNdYmMMlZdkZdVNbpGQWKfxRFwLkdDcGcoSvXHbFBKEdDBKGbECGKcSKKBHBVFTqQcGiWcHbGZbScXEcFHRcMFLHJkyDbKbIdReLNbjEObZlkNEBHBCBlFECJBbDDCBOFHpGdkUeDFNDJHKCEfvKiGbKDDqUGXBDIbHCbUCXJeMcIjMKdQHOIcMGfDKbYcKUMUMdJJZbsPzCPFBPdCbDbmHcMBHBBBCBDBWBBBBBBBDBBBBBBBBBBBBBDOFBBeBHBRCHBCBFdWBeIbTDOCKECmIbFRcGFBrWbQiGbREBhKbFBWICiQHBEBCBPBhPCQcXbQEKECbeFcQcYcJqSCkKbSEdWMPCPBPBbLVFbFBbGbADbJBbEcDbAdSGfYblYCRDNDiMEMEbCEcEIKGbOIbECMECOJbNnGIOCNDcTBBDSBNDMFfRBdOKBbnPclfCbGgmPBioCClbLPxYgrQhhZFmoOcgxIqtS',
  bidiR: 'ceOBBBCBCBJbLTBCBBBNbWbIDBdXPCHCKXBbEbDdLLcGJCEBDYEBJBDBHbPFbYQbQdnzSRbaMBdqAkYEiRPbMKgJGcXKsQbMGbFbHjGbQDbEOWRcSLbXEeJddvDiAdEbIHbmX',
  bidiAN: 'ckUKBCdvnFbAkSbF',
  bidiEN: 'cqIKdrkHbB',
  bidiNSM: 'bdOeIkPHkDbTBBBCBCBDcSLbWVQBdXHCGCCBEbJBbEbBdNLcGJJBYEBJBDBFbRDcHJbQcFcDBBBEIEBDHKCbDBcGBEEIBUCbAFcFBERbECDBLCcFBEIEBUCWIcGBCBBEIKLCbEBcJBMBbYBDBcDBBDFRLCbDBcGBPCUCbCCcFCEEIBUCbDBcUBHFdMBCHMIdUBCJLHcVCbBBBBBBcDOBFBCFbWJBdYEBGBCCCZCEDQENBCCGBPBbbBDbkKDbDCbECbECcPHIBCLJBgLCbIBeODECJBGDiLCCBcGBBJBBCIGNbWdGbWBBEbXJMCbGECCBDcEBBCDBBDcGICCfWDBNBHEBGBDChQcMbbSbHeoCDfLBdSbGvIEeDCbsqEEBKbGCdCCkMBDBEBZCFBfVCbASNBbMIZLbUDbWBCECCbNBcPGCCCCMBIBbVBbZBBDCCFCBBbQCIBjEBCBEBbdzSBbdPQblLBiSBfTFcmGPbOIgJCwBEcNFmFCbEFbGQcSLbXEeTBcCPbPBCCKDbXECCHBcJDbKFBIcKBMCcAJKECBdRDCBBCGBCBgBBDIVCcFCDBbLPcSGNBBBBBOCdHICDBBXBdGGBBECBCjEEGCBCbBCdHICBBCeCBBBCGBBdXBBBCEBFjZJBCjWCBBEBfOIEBbGGCCbOGCEIBJGCDbUNBChQBBDBBhTOdGWCHBCBCeSVBBcUCDBBBdKBjYCLCcAFFBBBXBhxTBGPqyYMDDdsAFcHHboIBcLEdDBbdbKCgyZcTsMCcKDRICHbEEfSDWCcxFcDEbYIBOBWVcaIfOgEHoLBcJEtOEjUCjJBCBHCFBsGHeFH',
  bidiNeutral: 'gFcDbFBrHCHOCbCBReNBeYBpNGeOCBCBBBCdMBeLBKBkIEtKCHBjLBjXIeVHrGBjQEbqOKdYBzQCmGBUbBlXGfWbIchOhDcLcWcIqMcRbABbeKBnBjWbdOiVGOHjWtXDZPBGBFDdSBdMBhObMkoGcMbguIcDmODdVBKCeYbIdYBgDEMCcGEbdACbelBwBcRCbaWBcKcZDRcvUBuRHvMBnPJoNUcgWNdoQbDbehCBbiwZbdMbcTCVcODBhEdJcxLbDczQBenOwEcJDcJBgWcbYBboQ',
  mark: 'dkTBcDBCDIEBCbYCcGDGGKBbRBcGDcOBcGDIEcBCcGBBBGGKBdYCBMKBbPDcJEcJCcGOJCbCBOCcGDFHKBbQCcXDGISCmSCcLBgPCEBGBCCZCKDCHVCCGCBKDclSBbEBeZBHIBCnIECJBGiQCcGBBBJBBCIGfPBbWBELcJBbEBECCBcIBCDBBDCbWIICgPBVBhhECbtlBCCBdKCbYQfMCbVBbWCECCDeGCCCYBbTBBBeFBCCFBjDCBCBCBBblxJBBBeXBbTDECeLBYCcHBbWDJCNBdPDDCBBgODbFCcGCBNJBKCdGDHMBBdXDICDBeCDGBBECBjDDGECBeJDICBBeFBBCGBdZBBCEBkBDJBjNJEBCBBBfMDIEEBbICbWBbDCcKBhTBDBBBhRBOCeBBHBCBiFFECBBnMCMBbWCICBByyYDfjGcDeACbkxNCGGiNDMBbGC',
  transparent: 'evNBGBfmHBBBFBdsmMCvUBczqXB',
  joiningL: 'cluOBblgKBJBvGBsEWiMB',
  joiningR: 'ciKEBBBBFEVBbODUSbMBCJBBBBCCBBYCbGBEFEBJBBBBBCBbDBLDPCEBBCDChQBFCBBKBBDOBBbALBbBDBBCCGBdtsTBBBBCDFKBDBCBKBfPBBDDBCBBCBBXEoJBpZBeIBbGBbFCcKDCCCBECFB',
  joiningD: 'ciIBFBBBBFENBHBCbJCJPSbMBCJBBBBCbODCBSDFEBJBBBBBCbFLDPCEBBCDCGcWbHdIFCBBKBBKBBECBbDBCFBBQKFCCGBPfuCBYdLObIBBccjTbYblfYFOEBFBDKEfPBBBDDBCBBCBbCCnAbHBBpZCBCeADBRMDbCECMbUBBCEBCCBCBBCBFBdehZbI',
  virama: 'dnPBeXBeXBeXBeXBeXBeXBeXBeFCQBeUBeHBeXBhTBgYCcpLCbEBgBBzDBiTBdXCcSCgqTBbukKBbLBfVBfMBeEBlXBjMBbjsRBchIBbPBOBcFBeRCfJBeMBgYBdUBeYDeJBeXBjSBeXBeOBeMBkJBjZCgFBdFBSBdDBqFBkACdDBqJCyzCB',
  // normalization-sensitive code points by the Unicode version that added them, from the oldest one
  sensitive: [
    'dkPBgsEOvYCjDPdgxLHbuGBfTFcvACcdCBjJBhLCgWCdDBBBIBDDJBOPmDBIGDCjBBIEDCeWBbgbWFcHHbevNBqtDH',
    'djNBchtABbheDChlABcaYB',
    'diYOhzTBdpgWBDBdaMBcwdKbRdlPH',
    'faHCgiREdrnMBSBdDBbaEBBC',
    'daRBiFBlMBdudPEuWLbmOBlEBblYCcaUB',
    'fpABdxeJBcxmLHqVE',
    'kdJCcboLBbmvECdzNBEBCBECEBbgvKC',
    'dgQIbQJbhPBecUBbkDObfFBdnmDEjABdbqBB',
    'dyqFDgeBCcvfGBbqYE',
    'dgPBdrwZBIBHBJBcwAFchWEFHbMBCBGIEDbdhDMFBeqDBDEbtqPC',
    'kdZPCMdolACddtVBCBHCFB',
    'ceYChzOCMFdojAFbGKcvnXClJDICCBbGC'
  ],
  // a combining mark of each of those versions
  sentinels: [
    '\u08FF',
    '\u08E3',
    '\u08D4',
    '\u0D3B',
    '\u07FD',
    '\u0EBA',
    '\u1ABF',
    '\u0898',
    '\uD803\uDEFD',
    '\u0897',
    '\u1ACF',
    '\u05C8'
  ]
};


/***/ }),
/* 531 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: in core-js@4, replace the direct /modules/ require with an implicit dependency
__webpack_require__(532);
var getBuiltIn = __webpack_require__(36);
var uncurryThis = __webpack_require__(6);
var toUSVString = __webpack_require__(533);

var fromCharCode = String.fromCharCode;
var fromCodePoint = getBuiltIn('String', 'fromCodePoint');
var $encodeURIComponent = encodeURIComponent;
var $parseInt = parseInt;
var charAt = uncurryThis(''.charAt);
var stringSlice = uncurryThis(''.slice);
var exec = uncurryThis(/./.exec);

var FALLBACK_REPLACER = '\uFFFD';
var VALID_HEX = /^[0-9a-f]+$/i;

var parseHexOctet = function (string, start) {
  var substr = stringSlice(string, start, start + 2);
  if (!exec(VALID_HEX, substr)) return NaN;

  return $parseInt(substr, 16);
};

// https://url.spec.whatwg.org/#percent-decode
/* eslint-disable max-depth -- ok */
var decode = function (input) {
  var length = input.length;
  var result = '';
  var i = 0;

  while (i < length) {
    var decodedChar = charAt(input, i);

    if (decodedChar === '%') {
      if (charAt(input, i + 1) === '%' || i + 3 > length) {
        result += '%';
        i++;
        continue;
      }

      var octet = parseHexOctet(input, i + 1);

      // eslint-disable-next-line no-self-compare -- NaN check
      if (octet !== octet) {
        result += decodedChar;
        i++;
        continue;
      }

      i += 2;

      if (octet < 0x80) {
        decodedChar = fromCharCode(octet);
      } else {
        // https://encoding.spec.whatwg.org/#utf-8-decoder - valid leading bytes
        if (octet < 0xC2 || octet > 0xF4) {
          result += FALLBACK_REPLACER;
          i++;
          continue;
        }

        var byteSequenceLength = octet < 0xE0 ? 2 : octet < 0xF0 ? 3 : 4;
        var codePoint = octet & (0x7F >> byteSequenceLength);
        var sequenceIndex = 1;

        while (sequenceIndex < byteSequenceLength) {
          i++;
          if (i + 3 > length || charAt(input, i) !== '%') break;

          var nextByte = parseHexOctet(input, i + 1);

          // eslint-disable-next-line no-self-compare -- NaN check
          if (nextByte !== nextByte || nextByte > 191 || nextByte < 128) break;

          // https://encoding.spec.whatwg.org/#utf-8-decoder - position-specific byte ranges
          // Reject overlong encodings, surrogates, and code points above U+10FFFF.
          if (sequenceIndex === 1) {
            if (octet === 0xE0 && nextByte < 0xA0) break;
            if (octet === 0xED && nextByte > 0x9F) break;
            if (octet === 0xF0 && nextByte < 0x90) break;
            if (octet === 0xF4 && nextByte > 0x8F) break;
          }

          codePoint = codePoint << 6 | nextByte & 0x3F;
          i += 2;
          sequenceIndex++;
        }

        if (sequenceIndex !== byteSequenceLength) {
          result += FALLBACK_REPLACER;
          continue;
        }

        decodedChar = fromCodePoint(codePoint);
      }
    }

    result += decodedChar;
    i++;
  }

  return result;
};
/* eslint-enable max-depth -- ok */

// https://url.spec.whatwg.org/#string-percent-encode-after-encoding
// a lone surrogate is the only input `encodeURIComponent` throws on, and the UTF-8
// encoder replaces it - so the throw selects the slow path instead of a per-call scan
var encode = function (input) {
  try {
    return $encodeURIComponent(input);
  } catch (error) {
    return $encodeURIComponent(toUSVString(input));
  }
};

module.exports = {
  decode: decode,
  encode: encode
};


/***/ }),
/* 532 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var fails = __webpack_require__(8);
var uncurryThis = __webpack_require__(6);
var toAbsoluteIndex = __webpack_require__(67);

var $RangeError = RangeError;
var fromCharCode = String.fromCharCode;
// eslint-disable-next-line es/no-string-fromcodepoint -- required for testing
var $fromCodePoint = String.fromCodePoint;
var join = uncurryThis([].join);

var FORCED = fails(function () {
  var counter = 0;
  // Rhino converts each argument twice
  $fromCodePoint({ valueOf: function () { return counter++; } });
  // `.length` should be 1, but it is 0 in FF29-34
  return counter !== 1 || $fromCodePoint.length !== 1;
});

// `String.fromCodePoint` method
// https://tc39.es/ecma262/#sec-string.fromcodepoint
$({ target: 'String', stat: true, arity: 1, forced: FORCED }, {
  // eslint-disable-next-line no-unused-vars -- required for `.length`
  fromCodePoint: function fromCodePoint(x) {
    var elements = [];
    var length = arguments.length;
    var i = 0;
    var code;
    while (length > i) {
      code = +arguments[i];
      if (toAbsoluteIndex(code, 0x10FFFF) !== code) throw new $RangeError(code + ' is not a valid code point');
      elements[i++] = code < 0x10000
        ? fromCharCode(code)
        : fromCharCode(((code -= 0x10000) >> 10) + 0xD800, code % 0x400 + 0xDC00);
    } return join(elements, '');
  }
});


/***/ }),
/* 533 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: in core-js@4, replace the direct /modules/ require with an implicit dependency
__webpack_require__(291);
var uncurryThis = __webpack_require__(6);
var getBuiltInPrototypeMethod = __webpack_require__(132);
var toString = __webpack_require__(84);

var toWellFormed = uncurryThis(getBuiltInPrototypeMethod('String', 'toWellFormed'));

// Web IDL `USVString` conversion
// https://webidl.spec.whatwg.org/#es-USVString
module.exports = function (argument) {
  return toWellFormed(toString(argument));
};


/***/ }),
/* 534 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: in core-js@4, replace the direct /modules/ requires with implicit dependencies
__webpack_require__(535);
__webpack_require__(536);
var $ = __webpack_require__(50);
var globalThis = __webpack_require__(2);
var getBuiltIn = __webpack_require__(36);
var call = __webpack_require__(34);
var uncurryThis = __webpack_require__(6);
var uncurryThisAccessor = __webpack_require__(78);
var DESCRIPTORS = __webpack_require__(25);
var fails = __webpack_require__(8);
var USE_NATIVE_URL = __webpack_require__(523);
var patchBody = __webpack_require__(537);
var percentCoding = __webpack_require__(531);
var defineBuiltIn = __webpack_require__(52);
var defineBuiltInAccessor = __webpack_require__(142);
var defineBuiltIns = __webpack_require__(159);
var setToStringTag = __webpack_require__(165);
var createIteratorConstructor = __webpack_require__(364);
var InternalStateModule = __webpack_require__(56);
var anInstance = __webpack_require__(158);
var hasOwn = __webpack_require__(5);
var propertyIsEnumerableModule = __webpack_require__(43);
var bind = __webpack_require__(101);
var anObject = __webpack_require__(31);
var isObject = __webpack_require__(28);
var toUSVString = __webpack_require__(533);
var create = __webpack_require__(96);
var getPrototypeOf = __webpack_require__(94);
var setPrototypeOf = __webpack_require__(77);
var getIterator = __webpack_require__(105);
var getIteratorMethod = __webpack_require__(106);
var createIterResultObject = __webpack_require__(166);
var validateArgumentsLength = __webpack_require__(499);
var wellKnownSymbol = __webpack_require__(12);
var arraySort = __webpack_require__(300);

var ITERATOR = wellKnownSymbol('iterator');
var URL_SEARCH_PARAMS = 'URLSearchParams';
var URL_SEARCH_PARAMS_ITERATOR = URL_SEARCH_PARAMS + 'Iterator';
var setInternalState = InternalStateModule.set;
var hasInternalState = InternalStateModule.has;
var getInternalParamsState = InternalStateModule.getterFor(URL_SEARCH_PARAMS);
var getInternalIteratorState = InternalStateModule.getterFor(URL_SEARCH_PARAMS_ITERATOR);
var percentDecode = percentCoding.decode;
var percentEncode = percentCoding.encode;

var ownKeys = getBuiltIn('Reflect', 'ownKeys');
var TypeError = globalThis.TypeError;
var NativeURL = globalThis.URL;
var NativeURLSearchParams = globalThis.URLSearchParams;
var NativeURLSearchParamsPrototype = NativeURLSearchParams && NativeURLSearchParams.prototype;
var charAt = uncurryThis(''.charAt);
var exec = uncurryThis(/./.exec);
var indexOf = uncurryThis(''.indexOf);
var join = uncurryThis([].join);
var push = uncurryThis([].push);
var replace = uncurryThis(''.replace);
var shift = uncurryThis([].shift);
var split = uncurryThis(''.split);
var stringSlice = uncurryThis(''.slice);

// Native APIs that take `URLSearchParams`, like `fetch`, recognize only native objects. Where the engine has
// a usable native `URLSearchParams`, an instance is a native object that inherits from the polyfill and whose
// internal list follows the list of the polyfill.
var nativeAppend, nativeDelete, nativeSet, nativeSort, NATIVE_DELETE_BY_VALUE;
var NATIVE_CARRIER = !!setPrototypeOf && !fails(function () {
  var params = new NativeURLSearchParams();
  nativeAppend = uncurryThis(NativeURLSearchParamsPrototype.append);
  nativeDelete = uncurryThis(NativeURLSearchParamsPrototype['delete']);
  nativeSet = uncurryThis(NativeURLSearchParamsPrototype.set);
  nativeAppend(params, 'a', '1');
  nativeAppend(params, 'b', ' +');
  nativeAppend(params, 'a', '2');
  // `set` of Firefox 29-34 leaves the other entries of the name
  nativeSet(params, 'a', '3');
  // an object with an internal state is an instance of the polyfill of another copy of core-js
  if (hasInternalState(params) || String(params) !== 'a=3&b=+%2B') return true;
  // optional native methods: without them the native list is rewritten
  nativeAppend(params, 'b', '4');
  nativeDelete(params, 'b', '4');
  NATIVE_DELETE_BY_VALUE = String(params) === 'a=3&b=+%2B';
  if (NativeURLSearchParamsPrototype.sort) nativeSort = uncurryThis(NativeURLSearchParamsPrototype.sort);
});

// `searchParams` of a URL can be replaced as a whole, and a native list can be emptied only entry by entry.
// Where a native `URL` keeps its `searchParams` in line with its query, the instance is `searchParams` of
// an own native `URL`, and the native `search` setter can replace its list in one operation.
var NATIVE_URL = 'http://a';
var nativeGetSearchParams, nativeSetSearch, stringifyBrokenCarrier;
var NATIVE_URL_CARRIER = NATIVE_CARRIER && !fails(function () {
  var url = new NativeURL(NATIVE_URL);
  nativeGetSearchParams = uncurryThisAccessor(NativeURL.prototype, 'searchParams', 'get');
  nativeSetSearch = uncurryThisAccessor(NativeURL.prototype, 'search', 'set');
  var params = nativeGetSearchParams(url);
  nativeSetSearch(url, 'b=1&a=+%2B');
  if (hasInternalState(params) || String(params) !== 'b=1&a=+%2B') return true;
  if (!USE_NATIVE_URL) {
    // Chromium before 116 corrupts percent-encoded Unicode noncharacters while it parses a query, so a native list
    // written by the `search` setter differs from the list of the polyfill, and native consumers of the instance,
    // like `fetch`, send the corrupted entries. Native mutators keep those characters, and the native
    // serializer shows the list that the consumers read.
    // https://issues.chromium.org/issues/40256685
    nativeSetSearch(url, 'c=%EF%BF%BF');
    if (String(params) !== 'c=%EF%BF%BF') stringifyBrokenCarrier = uncurryThis(NativeURLSearchParamsPrototype.toString);
  }
  nativeSetSearch(url, '');
  return String(params) !== '';
});

var plus = /\+/g;
// Unicode noncharacters in a serialized list: U+FDD0-FDEF and the last two code points of each plane.
var encodedNoncharacter = /%EF%B7%[9A][0-9A-F]|(?:%EF|%F[0-4]%[89AB]F)%BF%B[EF]/;

// https://url.spec.whatwg.org/#urlencoded-parsing - `+` decodes to a space
var decodeQueryComponent = function (input) {
  return percentDecode(replace(input, plus, ' '));
};

var find = /[!'()~]|%20/g;

var replacements = {
  '!': '%21',
  "'": '%27',
  '(': '%28',
  ')': '%29',
  '~': '%7E',
  '%20': '+'
};

var replacer = function (match) {
  return replacements[match];
};

var serialize = function (it) {
  return replace(percentEncode(it), find, replacer);
};

var URLSearchParamsIterator = createIteratorConstructor(function Iterator(params, kind) {
  setInternalState(this, {
    type: URL_SEARCH_PARAMS_ITERATOR,
    target: getInternalParamsState(params).entries,
    index: 0,
    kind: kind
  });
}, URL_SEARCH_PARAMS, function next() {
  var state = getInternalIteratorState(this);
  var target = state.target;
  var index = state.index;
  // Web IDL iterators can yield new entries after returning done.
  if (index >= target.length) return createIterResultObject(undefined, true);
  state.index++;
  var entry = target[index];
  switch (state.kind) {
    case 'keys': return createIterResultObject(entry.key, false);
    case 'values': return createIterResultObject(entry.value, false);
  } return createIterResultObject([entry.key, entry.value], false);
}, true);

var URLSearchParamsState = function (init) {
  this.entries = [];
  this.url = null;

  if (init !== undefined) {
    if (isObject(init)) this.parseObject(init);
    else {
      var query = toUSVString(init);
      this.parseQuery(charAt(query, 0) === '?' ? stringSlice(query, 1) : query);
    }
  }
};

URLSearchParamsState.prototype = {
  type: URL_SEARCH_PARAMS,
  bindURL: function (url) {
    this.url = url;
    this.update();
  },
  // `searchParams` of a URL: the instance is made at the first access to it
  getFacade: function () {
    var that = this.facade;
    if (!that) {
      that = NATIVE_URL_CARRIER
        ? setPrototypeOf(nativeGetSearchParams(this.carrier = new NativeURL(NATIVE_URL)), URLSearchParamsPrototype)
        : create(URLSearchParamsPrototype);
      setInternalState(that, this);
      this.fill();
      if (!DESCRIPTORS) that.size = this.entries.length;
    } return that;
  },
  parseObject: function (object) {
    var entries = this.entries;
    var iteratorMethod = getIteratorMethod(object);
    var index = 0;
    var iterator, next, step, entryIterator, entryNext, pair;

    if (iteratorMethod !== undefined) {
      var sequence = [];
      iterator = getIterator(object, iteratorMethod);
      next = iterator.next;
      while (!(step = anObject(call(next, iterator))).done) {
        pair = [];
        entryIterator = getIterator(anObject(step.value));
        entryNext = entryIterator.next;
        while (!(step = anObject(call(entryNext, entryIterator))).done) {
          push(pair, toUSVString(step.value));
        }
        push(sequence, pair);
      }
      // Web IDL converts the entire sequence before URLSearchParams checks pair lengths.
      while (index < sequence.length) {
        pair = sequence[index++];
        if (pair.length !== 2) throw new TypeError('Expected sequence with length 2');
        push(entries, { key: pair[0], value: pair[1] });
      }
    } else {
      var keys = ownKeys(object);
      // prefix keys since Safari <= 5.1 has a special own `__proto__` property even on `create(null)`
      var record = create(null);
      var key, value, stringKey, recordKey;
      while (keys.length > index) {
        key = keys[index++];
        if (call(propertyIsEnumerableModule.f, object, key)) {
          stringKey = toUSVString(key);
          value = toUSVString(object[key]);
          recordKey = '$' + stringKey;
          // different property keys can become the same USVString
          if (hasOwn(record, recordKey)) record[recordKey].value = value;
          else push(entries, record[recordKey] = { key: stringKey, value: value });
        }
      }
    }
  },
  parseQuery: function (query) {
    if (query) {
      var entries = this.entries;
      var attributes = split(query, '&');
      var index = 0;
      var attribute, entry;
      while (index < attributes.length) {
        attribute = attributes[index++];
        if (attribute.length) {
          entry = split(attribute, '=');
          push(entries, {
            key: decodeQueryComponent(shift(entry)),
            value: decodeQueryComponent(join(entry, '='))
          });
        }
      }
    }
  },
  serialize: function () {
    var entries = this.entries;
    var result = [];
    var index = 0;
    var entry;
    while (index < entries.length) {
      entry = entries[index++];
      push(result, serialize(entry.key) + '=' + serialize(entry.value));
    } return join(result, '&');
  },
  update: function () {
    this.entries.length = 0;
    this.parseQuery(this.url.query);
    if (!DESCRIPTORS && this.facade) this.facade.size = this.entries.length;
    this.fill();
  },
  // writes a change of the list to the native object of the instance and to the URL: a native `method`
  // repeats the change on the native list, without it the native list is rewritten
  commit: function (method, key, value) {
    // the list of a native `URL` with the broken parser takes the change by the native `method` as well,
    // which keeps noncharacters and costs less than a repair of the rewritten list
    if (this.listed || (this.carrier && stringifyBrokenCarrier && method)) {
      // a native method could take an explicit `undefined` value for a string
      if (method === nativeDelete && value === undefined) method(this.facade, key);
      else if (method) method(this.facade, key, value);
      else {
        // after a removal by value, the native list still has the removed entries of `key`
        if (key !== undefined) nativeDelete(this.facade, key);
        this.clear();
        this.fill();
      }
    }
    this.updateURL();
  },
  // a list that a mutator left as it was still updates its URL
  updateURL: function () {
    if (this.url) {
      this.url.update();
      if (this.carrier) {
        // the query of the URL is the serialized list
        var query = this.url.query || '';
        // With the broken parser, the native list is rewritten only when it differs from the list: a native
        // method repeated the change in another way or is absent, or a native mutator was called on the instance
        // directly, without the polyfill.
        if (!stringifyBrokenCarrier || stringifyBrokenCarrier(this.facade) !== query) this.fill(query);
      }
    }
  },
  // empties the native list kept by its methods, it has the keys of the entries
  clear: function () {
    var entries = this.entries;
    var index = 0;
    while (index < entries.length) nativeDelete(this.facade, entries[index++].key);
  },
  // writes the entries to the native list: emptied, or of a native `URL`
  fill: function (query) {
    var entries = this.entries;
    var index = 0;
    var entry, i;
    if (this.carrier) {
      if (query === undefined) query = this.serialize();
      // the setter writes the whole list at once, and only the broken parser corrupts noncharacters in it
      if (!stringifyBrokenCarrier || !exec(encodedNoncharacter, query)) return nativeSetSearch(this.carrier, query);
      var fields = split(query, '&');
      var repeated = create(null);
      var fixes = [];
      for (i = 0; i < entries.length; i++) {
        var key = entries[i].key;
        repeated[key] = hasOwn(repeated, key);
      }
      // Only the parser puts an entry in the middle of a native list, so the setter still writes the entries
      // up to the first one that cannot be repaired afterwards. A native `set` repairs the value of a unique name
      // in place. It cannot rename an entry or address one of the entries of a repeated name: from such an entry
      // on, the rest of the list is appended in order. Each native mutator of the list of a URL serializes
      // the whole list, so a long rest is slow.
      for (; index < entries.length; index++) {
        var match = exec(encodedNoncharacter, fields[index]);
        if (!match) continue;
        entry = entries[index];
        if (match.index < indexOf(fields[index], '=') || repeated[entry.key]) break;
        push(fixes, entry);
      }
      fields.length = index;
      nativeSetSearch(this.carrier, index === entries.length ? query : join(fields, '&'));
      for (i = 0; i < fixes.length; i++) {
        entry = fixes[i];
        nativeSet(this.facade, entry.key, entry.value);
      }
    } else if (!this.listed) return;
    while (index < entries.length) {
      entry = entries[index++];
      nativeAppend(this.facade, entry.key, entry.value);
    }
  }
};

// `URLSearchParams` constructor
// https://url.spec.whatwg.org/#interface-urlsearchparams
var URLSearchParamsConstructor = function URLSearchParams(/* init */) {
  var that = anInstance(this, URLSearchParamsPrototype);
  var init = arguments.length > 0 ? arguments[0] : undefined;
  var state = new URLSearchParamsState(init);
  // the prototype of the created object is kept for subclasses
  if (NATIVE_CARRIER) that = setPrototypeOf(new NativeURLSearchParams(), getPrototypeOf(that));
  setInternalState(that, state);
  state.listed = NATIVE_CARRIER;
  state.fill();
  if (!DESCRIPTORS) that.size = state.entries.length;
  return that;
};

var URLSearchParamsPrototype = URLSearchParamsConstructor.prototype;
// some engines look for the native prototype in the prototype chain of an object
if (NATIVE_CARRIER) setPrototypeOf(URLSearchParamsPrototype, NativeURLSearchParamsPrototype);

defineBuiltIns(URLSearchParamsPrototype, {
  // `URLSearchParams.prototype.append` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-append
  append: function append(name, value) {
    var state = getInternalParamsState(this);
    validateArgumentsLength(arguments.length, 2);
    var key = toUSVString(name);
    var val = toUSVString(value);
    push(state.entries, { key: key, value: val });
    if (!DESCRIPTORS) this.size = state.entries.length;
    state.commit(nativeAppend, key, val);
  },
  // `URLSearchParams.prototype.delete` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-delete
  'delete': function (name /* , value */) {
    var state = getInternalParamsState(this);
    var length = validateArgumentsLength(arguments.length, 1);
    var entries = state.entries;
    var key = toUSVString(name);
    var $value = length < 2 ? undefined : arguments[1];
    var value = $value === undefined ? $value : toUSVString($value);
    var index = 0;
    var writeIndex = 0;
    var remains = false;
    while (index < entries.length) {
      var entry = entries[index++];
      if (entry.key !== key || (value !== undefined && entry.value !== value)) {
        entries[writeIndex++] = entry;
        if (entry.key === key) remains = true;
      }
    }
    var changed = writeIndex < entries.length;
    entries.length = writeIndex;
    if (!DESCRIPTORS) this.size = entries.length;
    if (!changed) state.updateURL();
    // a removal by value that leaves no entry of the key is a removal by name
    else state.commit(!remains || NATIVE_DELETE_BY_VALUE ? nativeDelete : undefined, key, remains ? value : undefined);
  },
  // `URLSearchParams.prototype.get` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-get
  get: function get(name) {
    var entries = getInternalParamsState(this).entries;
    validateArgumentsLength(arguments.length, 1);
    var key = toUSVString(name);
    var index = 0;
    for (; index < entries.length; index++) {
      if (entries[index].key === key) return entries[index].value;
    }
    return null;
  },
  // `URLSearchParams.prototype.getAll` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-getall
  getAll: function getAll(name) {
    var entries = getInternalParamsState(this).entries;
    validateArgumentsLength(arguments.length, 1);
    var key = toUSVString(name);
    var result = [];
    var index = 0;
    for (; index < entries.length; index++) {
      if (entries[index].key === key) push(result, entries[index].value);
    }
    return result;
  },
  // `URLSearchParams.prototype.has` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-has
  has: function has(name /* , value */) {
    var entries = getInternalParamsState(this).entries;
    var length = validateArgumentsLength(arguments.length, 1);
    var key = toUSVString(name);
    var $value = length < 2 ? undefined : arguments[1];
    var value = $value === undefined ? $value : toUSVString($value);
    var index = 0;
    while (index < entries.length) {
      var entry = entries[index++];
      if (entry.key === key && (value === undefined || entry.value === value)) return true;
    }
    return false;
  },
  // `URLSearchParams.prototype.set` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-set
  set: function set(name, value) {
    var state = getInternalParamsState(this);
    validateArgumentsLength(arguments.length, 2);
    var entries = state.entries;
    var found = false;
    var key = toUSVString(name);
    var val = toUSVString(value);
    var index = 0;
    var writeIndex = 0;
    var entry;
    for (; index < entries.length; index++) {
      entry = entries[index];
      if (entry.key === key) {
        if (found) continue;
        found = true;
        entry.value = val;
      }
      entries[writeIndex++] = entry;
    }
    entries.length = writeIndex;
    if (!found) push(entries, { key: key, value: val });
    if (!DESCRIPTORS) this.size = entries.length;
    state.commit(nativeSet, key, val);
  },
  // `URLSearchParams.prototype.sort` method
  // https://url.spec.whatwg.org/#dom-urlsearchparams-sort
  sort: function sort() {
    var state = getInternalParamsState(this);
    var entries = state.entries;
    var index = 1;
    // the sort is stable: it leaves a list that is already in order as it is
    while (index < entries.length && entries[index - 1].key <= entries[index].key) index++;
    if (index >= entries.length) return state.updateURL();
    arraySort(entries, function (a, b) {
      return a.key > b.key ? 1 : -1;
    });
    state.commit(nativeSort);
  },
  // `URLSearchParams.prototype.forEach` method
  forEach: function forEach(callback /* , thisArg */) {
    var entries = getInternalParamsState(this).entries;
    var boundFunction = bind(callback, arguments.length > 1 ? arguments[1] : undefined);
    var index = 0;
    var entry;
    while (index < entries.length) {
      entry = entries[index++];
      boundFunction(entry.value, entry.key, this);
    }
  },
  // `URLSearchParams.prototype.keys` method
  keys: function keys() {
    return new URLSearchParamsIterator(this, 'keys');
  },
  // `URLSearchParams.prototype.values` method
  values: function values() {
    return new URLSearchParamsIterator(this, 'values');
  },
  // `URLSearchParams.prototype.entries` method
  entries: function entries() {
    return new URLSearchParamsIterator(this, 'entries');
  }
}, { enumerable: true });

// `URLSearchParams.prototype[@@iterator]` method
defineBuiltIn(URLSearchParamsPrototype, ITERATOR, URLSearchParamsPrototype.entries, { name: 'entries' });

// `URLSearchParams.prototype.toString` method
// https://url.spec.whatwg.org/#urlsearchparams-stringification-behavior
defineBuiltIn(URLSearchParamsPrototype, 'toString', function toString() {
  return getInternalParamsState(this).serialize();
}, { enumerable: true });

// `URLSearchParams.prototype.size` getter
// https://url.spec.whatwg.org/#dom-urlsearchparams-size
if (DESCRIPTORS) defineBuiltInAccessor(URLSearchParamsPrototype, 'size', {
  get: function size() {
    return getInternalParamsState(this).entries.length;
  },
  configurable: true,
  enumerable: true
});

setToStringTag(URLSearchParamsConstructor, URL_SEARCH_PARAMS);

// Initialize lazy native BodyInit consumers before replacing the constructor they use for brand checks.
if (!USE_NATIVE_URL) patchBody(NATIVE_URL_CARRIER);

$({ global: true, constructor: true, forced: !USE_NATIVE_URL }, {
  URLSearchParams: URLSearchParamsConstructor
});

// the state of `searchParams` of the `URL` polyfill
module.exports = URLSearchParamsState;


/***/ }),
/* 535 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var toIndexedObject = __webpack_require__(45);
var lengthOfArrayLike = __webpack_require__(70);
var addToUnscopables = __webpack_require__(111);
var Iterators = __webpack_require__(104);
var InternalStateModule = __webpack_require__(56);
var defineProperty = __webpack_require__(24).f;
var defineIterator = __webpack_require__(371);
var createIterResultObject = __webpack_require__(166);
var IS_PURE = __webpack_require__(15);
var DESCRIPTORS = __webpack_require__(25);

var ARRAY_ITERATOR = 'Array Iterator';
var setInternalState = InternalStateModule.set;
var getInternalState = InternalStateModule.getterFor(ARRAY_ITERATOR);

// `Array.prototype.entries` method
// https://tc39.es/ecma262/#sec-array.prototype.entries
// `Array.prototype.keys` method
// https://tc39.es/ecma262/#sec-array.prototype.keys
// `Array.prototype.values` method
// https://tc39.es/ecma262/#sec-array.prototype.values
// `Array.prototype[@@iterator]` method
// https://tc39.es/ecma262/#sec-array.prototype-%symbol.iterator%
// `CreateArrayIterator` internal method
// https://tc39.es/ecma262/#sec-createarrayiterator
module.exports = defineIterator(Array, 'Array', function (iterated, kind) {
  setInternalState(this, {
    type: ARRAY_ITERATOR,
    target: toIndexedObject(iterated), // target
    index: 0,                          // next index
    kind: kind                         // kind
  });
// `%ArrayIteratorPrototype%.next` method
// https://tc39.es/ecma262/#sec-%arrayiteratorprototype%.next
}, function next() {
  var state = getInternalState(this);
  var target = state.target;
  var index = state.index;
  if (!target || index >= lengthOfArrayLike(target)) {
    state.target = null;
    return createIterResultObject(undefined, true);
  }
  state.index = index + 1;
  switch (state.kind) {
    case 'keys': return createIterResultObject(index, false);
    case 'values': return createIterResultObject(target[index], false);
  } return createIterResultObject([index, target[index]], false);
}, 'values');

var values = Iterators.Array;

// https://tc39.es/ecma262/#sec-array.prototype-%symbol.unscopables%
addToUnscopables('keys');
addToUnscopables('values');
addToUnscopables('entries');

// V8 ~ Chrome 45- bug
if (!IS_PURE && DESCRIPTORS && values.name !== 'values') try {
  defineProperty(values, 'name', { value: 'values' });
} catch (error) { /* empty */ }


/***/ }),
/* 536 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var ownKeys = __webpack_require__(61);

// `Reflect.ownKeys` method
// https://tc39.es/ecma262/#sec-reflect.ownkeys
$({ target: 'Reflect', stat: true }, {
  ownKeys: ownKeys
});


/***/ }),
/* 537 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var fails = __webpack_require__(8);
var call = __webpack_require__(34);
var apply = __webpack_require__(75);
var bind = __webpack_require__(101);
var uncurryThis = __webpack_require__(6);
var InternalStateModule = __webpack_require__(56);
var anInstance = __webpack_require__(158);
var inheritIfRequired = __webpack_require__(82);
var copyConstructorProperties = __webpack_require__(60);
var isCallable = __webpack_require__(29);
var isForced = __webpack_require__(74);
var isPrototypeOf = __webpack_require__(37);
var ownKeys = __webpack_require__(61);
var hasOwn = __webpack_require__(5);
var getPrototypeOf = __webpack_require__(94);
var getOwnPropertyDescriptor = __webpack_require__(42).f;
var defineProperty = __webpack_require__(24).f;
var DESCRIPTORS = __webpack_require__(25);
var classof = __webpack_require__(90);
var isObject = __webpack_require__(28);
var $toString = __webpack_require__(84);
var toUSVString = __webpack_require__(533);
var create = __webpack_require__(96);
var createPropertyDescriptor = __webpack_require__(44);
var uncurryThisAccessor = __webpack_require__(78);
var validateArgumentsLength = __webpack_require__(499);

var NativeURLSearchParams = getBuiltIn('URLSearchParams');
var nativeParamsToString = isCallable(NativeURLSearchParams) && uncurryThis(NativeURLSearchParams.prototype.toString);

var URL_SEARCH_PARAMS = 'URLSearchParams';
var push = uncurryThis([].push);
var getState = InternalStateModule.get;

var serializeBody = function (body) {
  var state = getState(body);
  if (state.type === URL_SEARCH_PARAMS) return state.serialize();
  if (nativeParamsToString) {
    try { return nativeParamsToString(body); } catch (error) { /* empty */ }
  }
  return $toString(body);
};

var FORM_CONTENT_TYPE = 'application/x-www-form-urlencoded;charset=UTF-8';

var hasFormType = function (body) {
  return body.headers.get('content-type') === FORM_CONTENT_TYPE;
};

var patchFetch = function (NATIVE_INSTANCES) {
  var Headers = getBuiltIn('Headers');
  var NativeRequest = getBuiltIn('Request');
  var NativeResponse = getBuiltIn('Response');
  // native instances need no wrappers where the fetch API takes a native `URLSearchParams`
  if (NATIVE_INSTANCES && !fails(function () {
    var params = new NativeURLSearchParams('a=1');
    return !hasFormType(new NativeRequest('http://a', { method: 'POST', body: params })) || !hasFormType(new NativeResponse(params));
  })) return;
  if (isCallable(Headers)) {
    var ArrayBuffer = getBuiltIn('ArrayBuffer');
    var nativeFetch = getBuiltIn('fetch');
    var RequestPrototype = NativeRequest && NativeRequest.prototype;
    var HeadersPrototype = Headers.prototype;
    var headersHas = uncurryThis(HeadersPrototype.has);
    var headersSet = uncurryThis(HeadersPrototype.set);
    var ResponsePrototype = NativeResponse && NativeResponse.prototype;

    var wrapHeaders = function (init) {
      // old Chromium rejects an explicit `undefined`
      var headers = init === undefined ? new Headers() : new Headers(init);
      if (!headersHas(headers, 'content-type')) headersSet(headers, 'content-type', FORM_CONTENT_TYPE);
      return headers;
    };

    var requestHeaders = uncurryThisAccessor(RequestPrototype, 'headers', 'get');
    var requestMode = uncurryThisAccessor(RequestPrototype, 'mode', 'get');

    var getHeaders = function (request) {
      return requestHeaders ? requestHeaders(request) : request.headers;
    };

    var isRequest = function (it) {
      return !!RequestPrototype && isPrototypeOf(RequestPrototype, it)
        // an object that only inherits from the prototype is not a Request
        && !fails(function () { if (requestHeaders) requestHeaders(it); });
    };

    var requestWithOptions = function (input, init, fetch) {
      var options = init;
      var owner = DESCRIPTORS ? init : null;
      var descriptor;
      while (owner !== null && !(descriptor = getOwnPropertyDescriptor(owner, 'body'))) owner = getPrototypeOf(owner);
      var body = init.body;
      if (classof(body) === URL_SEARCH_PARAMS) {
        var headers = init.headers;
        var mode = init.mode;
        // Options without headers or mode keep those of the input Request.
        if (headers === undefined && isRequest(input)) headers = getHeaders(input);
        if (mode === undefined && (requestMode || isRequest(input))) {
          try { mode = requestMode ? requestMode(input) : input.mode; } catch (error) { /* empty */ }
        }
        // Drop an author type that is not allowed in this mode before adding the form type.
        if (mode === 'no-cors' && isCallable(NativeRequest) && isObject(headers)) {
          headers = getHeaders(new NativeRequest('http://a', { mode: mode, headers: headers }));
        }
        options = create(init, {
          body: createPropertyDescriptor(0, serializeBody(body)),
          headers: createPropertyDescriptor(0, wrapHeaders(headers))
        });
        // Early Deno ignores options when fetching a Request and drops its replacement headers.
        if (!fetch || isRequest(input)) {
          input = new NativeRequest(input, options);
          headers = getHeaders(input);
          if (!headersHas(headers, 'content-type')) headersSet(headers, 'content-type', FORM_CONTENT_TYPE);
          if (!fetch) return input;
        }
      } else if (DESCRIPTORS && (descriptor ? hasOwn(descriptor, 'get') : body !== undefined)) {
        // Cache the first body and forward existing options to the original dictionary.
        options = create(init, { body: createPropertyDescriptor(owner === init && descriptor.enumerable ? 0 : 1, body) });
        var forward = function (source, key) {
          if (hasOwn(options, key)) return;
          var property = getOwnPropertyDescriptor(source, key);
          if (property) defineProperty(options, key, {
            configurable: property.configurable,
            enumerable: source === init && property.enumerable,
            get: function () { return init[key]; },
            set: property.writable || property.set ? function (value) { init[key] = value; } : undefined
          });
        };
        for (var source = init; source !== null && source !== Object.prototype; source = getPrototypeOf(source)) {
          var keys = ownKeys(source);
          for (var i = 0; i < keys.length; i++) forward(source, keys[i]);
        }
      }
      return fetch ? fetch(input, options) : new NativeRequest(input, options);
    };

    if (isCallable(nativeFetch)) {
      var Promise = getBuiltIn('Promise');
      var promiseReject = Promise.reject;
      $({ global: true, enumerable: true, dontCallGetSet: true, forced: true }, {
        fetch: function fetch(input /* , init */) {
          try {
            validateArgumentsLength(arguments.length, 1);
            var init = arguments[1];
            if (!isObject(init)) return apply(nativeFetch, this, arguments);
            return requestWithOptions(input, init, bind(nativeFetch, this));
          } catch (error) {
            return call(promiseReject, Promise, error);
          }
        }
      });
    }

    // `useNative` must also keep the constructors of the native prototypes
    if (isCallable(NativeRequest) && isForced('Request', true)) {
      var RequestConstructor = function Request(input /* , init */) {
        anInstance(this, RequestPrototype);
        validateArgumentsLength(arguments.length, 1);
        var init = arguments[1];
        var request = isObject(init) ? requestWithOptions(input, init)
          : init === undefined ? new NativeRequest(input) : new NativeRequest(input, init);
        return inheritIfRequired(request, this, RequestConstructor);
      };

      RequestPrototype.constructor = RequestConstructor;
      RequestConstructor.prototype = RequestPrototype;
      copyConstructorProperties(RequestConstructor, NativeRequest);

      $({ global: true, constructor: true, dontCallGetSet: true, forced: true }, {
        Request: RequestConstructor
      });
    }

    if (isCallable(NativeResponse) && isForced('Response', true)) {
      var responseHeaders = uncurryThisAccessor(ResponsePrototype, 'headers', 'get');
      var responseStatus = uncurryThisAccessor(ResponsePrototype, 'status', 'get');
      var responseStatusText = uncurryThisAccessor(ResponsePrototype, 'statusText', 'get');
      var ResponseConstructor = function Response(/* body, init */) {
        anInstance(this, ResponsePrototype);
        var body = arguments[0];
        var init = arguments[1];
        // Let the native constructor reject invalid dictionaries.
        if (classof(body) === URL_SEARCH_PARAMS && (init === undefined || init === null || isObject(init))) {
          // Let the native constructor convert and validate the dictionary before extracting the body.
          // Old Chromium sets the string type for an `undefined` body.
          var response = new NativeResponse(new ArrayBuffer(0), init);
          init = {
            headers: wrapHeaders(responseHeaders ? responseHeaders(response) : response.headers),
            status: responseStatus ? responseStatus(response) : response.status,
            statusText: responseStatusText ? responseStatusText(response) : response.statusText
          };
          body = serializeBody(body);
        }
        return inheritIfRequired(arguments.length ? new NativeResponse(body, init) : new NativeResponse(), this, ResponseConstructor);
      };

      ResponsePrototype.constructor = ResponseConstructor;
      ResponseConstructor.prototype = ResponsePrototype;
      copyConstructorProperties(ResponseConstructor, NativeResponse);

      $({ global: true, constructor: true, dontCallGetSet: true, forced: true }, {
        Response: ResponseConstructor
      });
    }
  }
};

var patchXMLHttpRequest = function () {
  var XMLHttpRequest = getBuiltIn('XMLHttpRequest');
  var XHRPrototype = XMLHttpRequest && XMLHttpRequest.prototype;
  var toLowerCase = uncurryThis(''.toLowerCase);

  if (XHRPrototype && isCallable(XHRPrototype.send)) {
    var nativeOpen = XHRPrototype.open;
    var nativeSetRequestHeader = XHRPrototype.setRequestHeader;
    var nativeSend = XHRPrototype.send;
    var enforceState = InternalStateModule.enforce;

    $({ target: 'XMLHttpRequest', proto: true, enumerable: true, forced: true }, {
      open: function open(method, url) {
        var state = enforceState(this);
        var previous;
        var xhr = {};
        var args = arguments.length > 1 ? [method, url] : arguments.length ? [method] : [];
        for (var i = 2; i < arguments.length; i++) push(args, arguments[i]);
        if (args.length) args[0] = {
          toString: function () {
            var string = $toString(method);
            xhr.method = toLowerCase(string);
            return string;
          }
        };
        if (args.length > 1) {
          var index = args.length > 4 && args[4] !== undefined && args[4] !== null ? 4
            : args.length > 3 && args[3] !== undefined && args[3] !== null ? 3 : 1;
          var value = args[index];
          args[index] = {
            toString: function () {
              var string = toUSVString(value);
              // Argument conversions can still access the previous request.
              previous = state.xhr;
              state.xhr = xhr;
              return string;
            }
          };
        }
        // `open` can synchronously dispatch readystatechange, including author header changes.
        try {
          return apply(nativeOpen, this, args);
        } catch (error) {
          if (state.xhr === xhr) state.xhr = previous;
          throw error;
        }
      },
      setRequestHeader: function setRequestHeader(name, value) {
        if (arguments.length < 2) return apply(nativeSetRequestHeader, this, arguments);
        var header;
        // Convert the name once, at the native method's normal Web IDL conversion step.
        var result = call(nativeSetRequestHeader, this, {
          toString: function () { return header = $toString(name); }
        }, value);
        if (toLowerCase(header) === 'content-type') {
          var state = enforceState(this);
          (state.xhr || (state.xhr = {})).contentType = true;
        }
        return result;
      },
      send: function send(/* body */) {
        var body = arguments[0];
        if (classof(body) === URL_SEARCH_PARAMS) {
          body = serializeBody(body);
          var xhr = enforceState(this).xhr || {};
          if (!xhr.contentType && xhr.method !== 'get' && xhr.method !== 'head') {
            call(nativeSetRequestHeader, this, 'Content-Type', FORM_CONTENT_TYPE);
            xhr.contentType = true;
          }
        }
        return call(nativeSend, this, body);
      }
    });
  }
};

var patchSendBeacon = function () {
  var Navigator = getBuiltIn('Navigator');
  var NavigatorPrototype = Navigator && Navigator.prototype;
  var Blob = getBuiltIn('Blob');
  if (NavigatorPrototype && isCallable(NavigatorPrototype.sendBeacon) && isCallable(Blob)) {
    var nativeSendBeacon = NavigatorPrototype.sendBeacon;
    var getUserAgent = uncurryThisAccessor(NavigatorPrototype, 'userAgent', 'get');
    $({ target: 'Navigator', proto: true, enumerable: true, forced: true }, {
      sendBeacon: function sendBeacon(url /* , data */) {
        // Validate the native receiver before observable argument conversions.
        if (getUserAgent) getUserAgent(this);
        validateArgumentsLength(arguments.length, 1);
        url = toUSVString(url);
        var data = arguments.length > 1 ? arguments[1] : null;
        if (classof(data) === URL_SEARCH_PARAMS) data = new Blob([serializeBody(data)], { type: FORM_CONTENT_TYPE });
        return call(nativeSendBeacon, this, url, data);
      }
    });
  }
};

// Adapt native BodyInit consumers to polyfilled URLSearchParams. The pure build uses an empty override.
// `NATIVE_INSTANCES` - every instance of the polyfill is a native object.
module.exports = function (NATIVE_INSTANCES) {
  patchFetch(NATIVE_INSTANCES);
  patchXMLHttpRequest();
  patchSendBeacon();
};


/***/ }),
/* 538 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var fails = __webpack_require__(8);
var validateArgumentsLength = __webpack_require__(499);
var toString = __webpack_require__(84);
var USE_NATIVE_URL = __webpack_require__(523);

var URL = getBuiltIn('URL');

// https://github.com/nodejs/node/issues/47505
// https://github.com/denoland/deno/issues/18893
var THROWS_WITHOUT_ARGUMENTS = USE_NATIVE_URL && fails(function () {
  URL.canParse();
});

// Bun ~ 1.0.30 bug
// https://github.com/oven-sh/bun/issues/9250
var WRONG_ARITY = fails(function () {
  return URL.canParse.length !== 1;
});

// Deno 1.33 - 1.37.1 defines it as non-enumerable
// eslint-disable-next-line no-prototype-builtins -- safe
var NON_ENUMERABLE = USE_NATIVE_URL && !URL.propertyIsEnumerable('canParse');

// `URL.canParse` method
// https://url.spec.whatwg.org/#dom-url-canparse
$({ target: 'URL', stat: true, enumerable: true, forced: !THROWS_WITHOUT_ARGUMENTS || WRONG_ARITY || NON_ENUMERABLE }, {
  canParse: function canParse(url) {
    var length = validateArgumentsLength(arguments.length, 1);
    var urlString = toString(url);
    var base = length < 2 || arguments[1] === undefined ? undefined : toString(arguments[1]);
    try {
      return !!new URL(urlString, base);
    } catch (error) {
      return false;
    }
  }
});


/***/ }),
/* 539 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var $ = __webpack_require__(50);
var getBuiltIn = __webpack_require__(36);
var fails = __webpack_require__(8);
var validateArgumentsLength = __webpack_require__(499);
var toString = __webpack_require__(84);
var USE_NATIVE_URL = __webpack_require__(523);

var URL = getBuiltIn('URL');
var nativeParse = getBuiltIn('URL', 'parse');

// Deno 2.9.8 still uses `new this(...)` and throws when `parse` is detached.
// https://github.com/denoland/deno/issues/37104
// NodeJS 22.1 - 22.4 defines it as non-enumerable
// eslint-disable-next-line no-prototype-builtins -- safe
var FORCED = !USE_NATIVE_URL || !URL.propertyIsEnumerable('parse') || fails(function () {
  return nativeParse('https://example.com/').href !== 'https://example.com/';
});

// `URL.parse` method
// https://url.spec.whatwg.org/#dom-url-parse
$({ target: 'URL', stat: true, enumerable: true, forced: FORCED }, {
  parse: function parse(url) {
    var length = validateArgumentsLength(arguments.length, 1);
    var urlString = toString(url);
    var base = length < 2 || arguments[1] === undefined ? undefined : toString(arguments[1]);
    try {
      return new URL(urlString, base);
    } catch (error) {
      return null;
    }
  }
});


/***/ }),
/* 540 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4`: every engine that passes the `URL` constructor detection
// has the native method, and the polyfill of the constructor defines its own
var $ = __webpack_require__(50);
var call = __webpack_require__(34);
var getBuiltInPrototypeMethod = __webpack_require__(132);

var toString = getBuiltInPrototypeMethod('URL', 'toString');

// `URL.prototype.toJSON` method
// https://url.spec.whatwg.org/#dom-url-tojson
$({ target: 'URL', proto: true, enumerable: true }, {
  toJSON: function toJSON() {
    return call(toString, this);
  }
});


/***/ }),
/* 541 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

// TODO: Remove this module from `core-js@4` since it's replaced to module below
__webpack_require__(534);


/***/ }),
/* 542 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineBuiltIn = __webpack_require__(52);
var uncurryThis = __webpack_require__(6);
var create = __webpack_require__(96);
var hasOwn = __webpack_require__(5);
var toUSVString = __webpack_require__(533);
var validateArgumentsLength = __webpack_require__(499);
var ENVIRONMENT = __webpack_require__(21);

// eslint-disable-next-line no-restricted-globals -- the entry point loads the constructor first
var $URLSearchParams = URLSearchParams;
var URLSearchParamsPrototype = $URLSearchParams.prototype;
var append = uncurryThis(URLSearchParamsPrototype.append);
var $delete = uncurryThis(URLSearchParamsPrototype['delete']);
var forEach = uncurryThis(URLSearchParamsPrototype.forEach);
var has = uncurryThis(URLSearchParamsPrototype.has);
var set = uncurryThis(URLSearchParamsPrototype.set);
var push = uncurryThis([].push);
var params = new $URLSearchParams('a=1&a=2&b=3');

params['delete']('a', 1);
// `undefined` case is a Chromium 117 bug
// https://issues.chromium.org/issues/40278437
params['delete']('b', undefined);

if (params + '' !== 'a=2') {
  defineBuiltIn(URLSearchParamsPrototype, 'delete', function (name /* , value */) {
    var length = arguments.length;
    var value = length < 2 ? undefined : arguments[1];
    // Check the receiver before converting user arguments.
    if (typeof name != 'string' || (value !== undefined && typeof value != 'string')) has(this, '');
    validateArgumentsLength(length, 1);
    var key = toUSVString(name);
    if (value === undefined) {
      // Bun 1.0.4-1.0.30 skips the URL update steps unless a pair is removed.
      if (ENVIRONMENT === 'BUN' && !has(this, key)) append(this, key, '');
      return $delete(this, key);
    }
    value = toUSVString(value);
    var entries = [];
    var firstIndexes = create(null);
    var start;
    var matched = false;
    forEach(this, function (v, k) {
      if (k === key) {
        if (start === undefined) start = entries.length;
        if (v === value) {
          matched = true;
          return;
        }
      }
      if (!hasOwn(firstIndexes, k)) firstIndexes[k] = entries.length;
      push(entries, { key: k, value: v });
    });
    if (!matched) {
      // Even without a match, deleting must run the URL update steps.
      while (hasOwn(firstIndexes, key)) key += '\0';
      if (ENVIRONMENT === 'BUN') append(this, key, '');
      return $delete(this, key);
    }
    if (!hasOwn(firstIndexes, key)) return $delete(this, key);
    // Keep the prefix, extending the tail back over keys shared with it.
    var entriesLength = entries.length;
    var index = entriesLength;
    var entry;
    while (index > start) {
      entry = entries[--index];
      if (firstIndexes[entry.key] < start) start = firstIndexes[entry.key];
    }
    // Keep the first surviving entry in place so a bound URL never loses its query.
    entry = entries[start];
    set(this, entry.key, entry.value);
    index = start + 1;
    while (index < entriesLength) {
      entry = entries[index];
      if (firstIndexes[entry.key] === index++) $delete(this, entry.key);
    }
    index = start + 1;
    while (index < entriesLength) {
      entry = entries[index++];
      append(this, entry.key, entry.value);
    }
  }, { enumerable: true, unsafe: true });
}


/***/ }),
/* 543 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var defineBuiltIn = __webpack_require__(52);
var uncurryThis = __webpack_require__(6);
var toUSVString = __webpack_require__(533);
var validateArgumentsLength = __webpack_require__(499);

// eslint-disable-next-line no-restricted-globals -- the entry point loads the constructor first
var $URLSearchParams = URLSearchParams;
var URLSearchParamsPrototype = $URLSearchParams.prototype;
var getAll = uncurryThis(URLSearchParamsPrototype.getAll);
var $has = uncurryThis(URLSearchParamsPrototype.has);
var params = new $URLSearchParams('a=1');

// `undefined` case is a Chromium 117 bug
// https://issues.chromium.org/issues/40278437
if (params.has('a', 2) || !params.has('a', undefined)) {
  defineBuiltIn(URLSearchParamsPrototype, 'has', function has(name /* , value */) {
    var length = arguments.length;
    var value = length < 2 ? undefined : arguments[1];
    // Check the receiver before converting user arguments.
    if (typeof name != 'string' || (value !== undefined && typeof value != 'string')) $has(this, '');
    validateArgumentsLength(length, 1);
    var key = toUSVString(name);
    if (value === undefined) return $has(this, key);
    value = toUSVString(value);
    var values = getAll(this, key);
    var index = 0;
    while (index < values.length) {
      if (values[index++] === value) return true;
    } return false;
  }, { enumerable: true, unsafe: true });
}


/***/ }),
/* 544 */
/***/ (function(module, exports, __webpack_require__) {

"use strict";

var DESCRIPTORS = __webpack_require__(25);
var uncurryThis = __webpack_require__(6);
var defineBuiltInAccessor = __webpack_require__(142);

// eslint-disable-next-line no-restricted-globals -- the entry point loads the constructor first
var URLSearchParamsPrototype = URLSearchParams.prototype;
var forEach = uncurryThis(URLSearchParamsPrototype.forEach);

// `URLSearchParams.prototype.size` getter
// https://github.com/whatwg/url/pull/734
if (DESCRIPTORS && !('size' in URLSearchParamsPrototype)) {
  defineBuiltInAccessor(URLSearchParamsPrototype, 'size', {
    get: function size() {
      var count = 0;
      forEach(this, function () { count++; });
      return count;
    },
    configurable: true,
    enumerable: true
  });
}


/***/ })
/******/ ]); }();
