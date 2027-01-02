# Changelog
### Unreleased
- Added a workaround for native `JSON.parse` [corrupting memory after an error in nested JSON](https://nodejs.org/en/blog/vulnerability/december-2026-json-parse-vulnerability) (CVE-2026-143945) in NodeJS 26.0.0-26.15.0 and early NodeJS 27 alphas. The native method is not used in these versions, so parsing is slower. It does not replace updating NodeJS since native parsing is still available to code that bypasses the polyfill
- `AsyncIterator` helpers and `AsyncIterator.prototype[@@asyncDispose]` are now available on native async iterators, including async generators, in [modern engines](https://core-js.io/docs/features/proposals/async-iterator-helpers#h-caveats) without extra configuration
- Updated [`AsyncIterator` helpers](https://github.com/tc39/proposal-async-iterator-helpers) following the [July](https://github.com/tc39/notes/blob/main/meetings/2026-07/july-21.md) and [October 2026 TC39 meetings](https://github.com/tc39/notes/pull/424):
  - `filter` and `flatMap` handle overlapping `next()` calls in parallel and keep the order of values. `flatMap` reads in parallel only the current inner iterator
  - Callback results that are not thenable are used without waiting, including objects
- Fixed `Array.prototype.{ every, forEach, reduce, reduceRight, reverse, some }` treating array-like lengths as 32-bit integers in older engines, and `Array.prototype.sort` treating negative lengths as positive in older Firefox
- Fixed `Array.prototype.{ every, forEach, reduce, reduceRight, some }` skipping inherited elements after the callback shortens the array in [V8 3.31-5.0](https://codereview.chromium.org/1706213002) and `Array.prototype.reduceRight` visiting inherited elements beyond the array length in [V8 5.9-6.2](https://chromium-review.googlesource.com/c/v8/v8/+/700676)
- Fixed `Array.prototype.{ copyWithin, indexOf, lastIndexOf }` missing inherited elements when the conversion of an argument shortens the array in [V8 < 4.7](https://codereview.chromium.org/1295433002)
- Fixed `Array.prototype.{ includes, indexOf }` missing elements when `fromIndex` is below `-(2 ** 31)` or its conversion shortens the array in V8 5.4-5.7 ([`includes`](https://issues.chromium.org/issues/42209296), [`indexOf`](https://issues.chromium.org/issues/40087066))
- Fixed `Array.prototype.includes` incorrectly searching for `undefined` in array-likes and in arrays shortened by the conversion of `fromIndex` in [V8 5.4-7.1](https://issues.chromium.org/issues/41421698)
- Fixed the `Array.prototype.splice` polyfill inserting items after a failed typed array element deletion in [V8 < 4.5](https://github.com/v8/v8/commit/52f44a83533af11d2dae10ce19b80510b4b3c19a) and PhantomJS, and `Reflect.deleteProperty` incorrectly reporting success in V8 < 4.5
- Fixed [native `Array.prototype.slice` in Safari 10](https://github.com/WebKit/WebKit/commit/d53b2415a1a7dfbe9e4d46b9d12593c499d1c890) passing a large positive length to the `@@species` constructor instead of zero when the end precedes the start
- Fixed native `Array.prototype.splice` setting the `length` of the `@@species` result before copying the deleted elements in [V8 5.1-7.0](https://github.com/v8/v8/blob/7.0-lkgr/src/js/array.js#L511-L526), after modifying the source in [ChakraCore](https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L7822-L7869) and skipping that assignment in [Safari 10-13](https://bugs.webkit.org/show_bug.cgi?id=212285)
- Worked around a [V8 3.19.13 bug](https://github.com/v8/v8/commit/5b2c1a50d9d04167c8c83855365e86720ee4f3b6) in NodeJS 0.11.3 that could skip constructors after repeated calls to `Array`. This affected the following polyfills:
  - `Array.of`, `Array.prototype.{ concat, filter, filterOut, filterReject, flat, flatMap, map, slice, splice }` and `Reflect.construct`
  - Typed array copy constructors, `%TypedArray%.fromAsync`, `%TypedArray%.prototype.{ filter, filterOut, filterReject, groupBy, map, toSorted, uniqueBy }` and `Uint8Array.fromBase64`
- Fixed polyfills rejecting `document.all` from other documents and treating it as non-callable or nullish after minification with Terser or SWC
- Fixed the `Array.prototype.flatMap` and `Array.fromAsync` polyfills skipping `document.all` as a mapper
- Fixed handling of `document.all` as the options object in `Iterator.zip`, `Iterator.zipKeyed`, `Uint8Array` Base64 methods and `structuredClone`
- Fixed `DataView` and typed array constructors returning `-0` for `byteOffset` or `byteLength` and converting the length before rejecting invalid offsets
- Fixed polyfills calling user-defined `toString` and `Symbol.toPrimitive` methods when formatting `TypeError` messages for invalid arguments and receivers
- Fixed the `Symbol.prototype.description` polyfill converting the argument of `new Symbol(description)` before throwing a `TypeError`
- Added the missing `Symbol.prototype.description` dependency to the `symbol/for` and `composite-symbol` entries so that `Symbol.for('')` and `compositeSymbol('')` preserve the empty description
- Fixed a regression since 3.6.1 where loading multiple copies of `core-js` (including `core-js-pure`) could make well-known symbols like `Symbol.iterator` unusable as property keys in engines that need the `Symbol` polyfill
- Fixed the `Function.prototype.bind`, `Iterator.zip`, `Object.{ assign, create, defineProperties }`, `Reflect.{ getMetadataKeys, ownKeys }`, `RegExp.prototype[@@replace]` and `String.prototype.replace` polyfills using `Array[@@species]` and failing when `Array.prototype[@@isConcatSpreadable]` is `false`
- Fixed `setTimeout`, `setInterval` and `setImmediate` losing extra arguments in Bun 0.1.x
- Fixed the `setImmediate`, `setTimeout` and `setInterval` polyfills running string handlers as function bodies and, since 3.21.0, throwing syntax errors before the timer fired
- Fixed a hang on exit in Deno 1.12-2.3 after loading the `setImmediate`, `clearImmediate`, `queueMicrotask` or `Promise` polyfill on the main thread
- Stopped the `setImmediate`, `clearImmediate`, `queueMicrotask` and `Promise` polyfills from posting `"undefined"` to the window on load, a regression since 3.1.0 in browsers without `MessageChannel` and 3.3.0 on iOS
- Fixed `setImmediate` callbacks running out of order when window messages from the page or another copy of `core-js` matched pending task IDs
- Fixed the `setImmediate`, `queueMicrotask` and `Promise` polyfills losing callbacks in sandboxed documents, a regression since 3.1.0 in browsers without `MessageChannel` and 3.3.0 on iOS
- Fixed unnecessary replacement of native `Array.fromAsync`, `Array.prototype.toSorted` and `JSON.parse` in Bun `vm` contexts with `process` but without `Bun` or `navigator`
- Fixed missed detection of [native `Array.fromAsync` in V8 incorrectly closing iterators](https://issues.chromium.org/issues/511947515) in environments that do not expose the V8 version, like empty NodeJS `vm` contexts
- Fixed `AsyncIterator.prototype.{ every, find, forEach, reduce, some, toArray }` throwing synchronously instead of returning a rejected promise on validation errors
- Fixed `AsyncIterator` helpers handling `next()` called before the previous call settles, regressions since 3.28.0:
  - `drop`, `filter` and `flatMap` lost values or returned them in the wrong order
  - `map` and `indexed` could use wrong counters
  - `take` could close the source while previous reads were still pending
- Fixed `AsyncIterator` helpers handling `return()` during a pending `next()`:
  - `drop`, `filter` and `flatMap` rejected the pending `next()` with a `TypeError`, a regression since 3.50.0
  - `flatMap` could leave the inner iterator open, a regression since 3.28.0
  - `filter`, `flatMap` and `map` closed the source again if the callback failed after that
- Fixed the `%TypedArray%.prototype.{ filter, filterOut, filterReject, groupBy, map, slice, toReversed, toSorted, toSpliced, uniqueBy, with }` polyfills returning the wrong type of array in [Rhino 1.7.13-1.7.15.1](https://github.com/mozilla/rhino/issues/2625). For example, `filter` regressed in core-js 3.23.2 on Rhino 1.7.13-1.7.14.1 and in core-js 3.39.0 on Rhino 1.7.15-1.7.15.1
- Fixed `Object.getOwnPropertyDescriptor`, `Reflect.has` and pure `Object.prototype.{ __defineGetter__, __defineSetter__ }` throwing on symbol keys of `arguments` in Rhino < 1.7.15 and of `Promise` and `Promise.prototype` in Rhino 1.7.14 and 1.7.14.1, a regression since 3.52.0. It could prevent loading `core-js-pure` after `core-js`
- Fixed polyfills such as `Iterator.prototype.map` accepting an explicit `undefined` receiver in Rhino when strict mode preserves it
- Fixed `Number` and `new Number` throwing on Java objects in Rhino 1.7.x on Java 8, a regression since 3.52.0
- Fixed `Object.is` treating some equal numbers as different in [Rhino <= 1.9.3](https://github.com/mozilla/rhino/pull/2469) and some `NaN` values as different in [Hermes < 0.13 / React Native < 0.75](https://github.com/meta/hermes/pull/1329), which also made `JSON.parse` lose `context.source` in Rhino and `RegExp.prototype[@@search]` write an unchanged `lastIndex`
- Fixed `Array.prototype.includes`, `Map` and `Set` treating some `NaN` values as different in [Hermes < 0.13 / React Native < 0.75](https://github.com/meta/hermes/pull/1329), and `Map` and `Set` also in V8 < 4.2, [Safari < 13](https://bugs.webkit.org/show_bug.cgi?id=197362) and on x86 in [Hermes 0.13 / React Native < 0.79](https://github.com/facebook/hermes/commit/c908a05d2823b757c53a6f758683e0756a9883c5)
- Fixed `Set` keeping `-0` instead of `0` when constructed from an array in [Hermes 250829098.0.0+ / React Native 0.84+](https://github.com/meta/hermes/issues/2429)
- Fixed `WeakMap.prototype.{ delete, get, has }` in V8 < 4.3 and Firefox < 38 and `WeakSet.prototype.{ delete, has }` in V8 < 4.3 accepting incompatible receivers with primitive keys, a regression since 1.2.4
- Fixed pure `WeakMap.prototype.{ delete, get, getOrInsert, getOrInsertComputed, has }` and `WeakSet.prototype.{ delete, has }` ignoring stored symbol keys in engines that support them
- Fixed pure `WeakMap.prototype.get` returning the second argument for a missing key in Firefox < 38
- Fixed pure `{ Map, Set }.prototype.forEach` accepting a non-callable argument when the collection is empty, a regression since 3.49.0
- Fixed global polyfills such as `Map`, `Set` and `Object.fromEntries` and iteration helpers not treating `arguments` as iterable in IE <= 8, a regression since 3.50.0
- Fixed the `Array.prototype.{ copyWithin, sort, splice, unshift }`, `Reflect.deleteProperty` and `JSON.parse` polyfills failing on missing array elements in Safari <= 5.1
- Fixed [native `Array.prototype.copyWithin` in Rhino 1.7.11-1.9.3](https://github.com/mozilla/rhino/issues/2655) deleting the target property when copying an explicit `undefined`
- Fixed [native `Array.prototype.flat` in Rhino 1.9.0-1.9.3](https://github.com/mozilla/rhino/pull/2601) converting `depth` before reading `length`, consulting the constructors of nested arrays and setting `length` on the `@@species` result
- Fixed native `Array.prototype.sort` changing the array when the comparator throws in V8 < 7.6, Safari < 14.1 and Hermes
- Fixed unstable sorting in `Array.prototype.sort` and `Array.prototype.toSorted` in older JavaScriptCore versions without `navigator.userAgent`
- Fixed native `Object.assign` continuing to copy properties after an error in [Firefox 36-38](https://bugzilla.mozilla.org/show_bug.cgi?id=1103344) and ignoring failed addition of properties to non-extensible objects in [Safari 12-14](https://bugs.webkit.org/show_bug.cgi?id=220712)
- Fixed unnecessary replacement of native `Object.{ entries, values }` in Safari 10.1-13.1 and `Object.assign` in Safari 10-11, a regression since 3.52.0
- Fixed `RegExp` and `RegExp.prototype.compile` throwing on Java strings used as patterns or flags in Rhino, a regression since 3.52.0
- Fixed the `RegExp.prototype.exec` polyfill unnecessarily calling flag getters, a regression since 3.6.0. It also avoids copying the regular expression in IE <= 8 when there is no match or the pattern has no capturing groups
- Fixed receiver checks and `lastIndex` handling in the `RegExp.prototype.exec` polyfill and sped up repeated sticky matches, including multiline searches, in IE9-11, Chrome < 49 and Safari < 10
- Fixed infinite recursion in `RegExp.prototype.exec` that prevented `core-js` from loading after `es5-shim` in IE8 document mode
- Fixed `JSON.rawJSON` ignoring the `Object.create` and `Object.freeze` polyfills loaded after it, a regression since 3.47.0
- Fixed `JSON.stringify` ignoring custom `toString` methods on boxed strings in the `replacer` array ([Rhino 1.7.13-1.9.3](https://github.com/mozilla/rhino/issues/2703) and Firefox 4-6) and the `space` argument (Rhino 1.7.13-1.7.15.1 and Firefox 4-6). The regressions in Rhino date back to core-js 3.28.0 or 3.47.0 for array replacers, depending on the Rhino version and entry point, and 3.52.0 for `space`
- Fixed `Array.prototype.sort` and `Array.prototype.toSorted` misordering elements when the comparator returns `-0` or `NaN` in [Rhino 1.8.0-1.9.3](https://github.com/mozilla/rhino/issues/2626)
- Fixed `Array.prototype.join` reading the first element twice with a non-empty separator in [V8 < 5.1](https://github.com/v8/v8/commit/c4f39389ea2dad857a2415a783bc7fbc4bdf0f6b)
- Fixed `Array.prototype.push` writing items to array-like objects in [ChakraCore](https://github.com/chakra-core/ChakraCore/blob/97e68c9174209413f621deb2f963941550ef6f22/lib/Runtime/Library/JavascriptArray.cpp#L5287-L5393) when the new length would exceed `2 ** 53 - 1`
- Fixed `Array.from` losing the mapper error when the iterator's `return` getter throws in [V8](https://issues.chromium.org/issues/42200403) and [WebKit](https://bugs.webkit.org/show_bug.cgi?id=212378)
- Fixed `RegExp.prototype[@@split]` reading or converting the length of a custom `exec` result more than once in the polyfill and in [Safari < 27.0 and Bun < 1.4.0](https://bugs.webkit.org/show_bug.cgi?id=305277)
- Fixed `String.prototype.split` returning an extra element when a capturing group reached the limit in IE9-11
- Fixed `String.prototype.split` adding an extra empty string and captured groups when a regular expression [matches an empty string at the end](https://bugs.webkit.org/show_bug.cgi?id=138129), for example, `'ab'.split(/$/)`, in Safari <= 8
- Fixed `String.prototype.split` throwing a `TypeError` on regular expressions in Firefox <= 38 when the `RegExp` constructor polyfill is not loaded, for example, with only `core-js/es/string/split`, a regression since 3.52.0
- Fixed handling of regular expressions from another realm, for example, an iframe, in engines without native symbol methods or `flags`:
  - `String.prototype.{ match, search }` in IE, EdgeHTML, V8 < 5.0, Firefox < 49 and Safari < 10 and `String.prototype.matchAll` in V8 4.9-7.2, Firefox 37-66 and Safari 9-12 could ignore their flags and, since 3.52.0, treated them as strings
  - `String.prototype.replaceAll` treated them as strings in V8 4.9, Firefox 37-48 and Safari 9
  - In IE, EdgeHTML, V8 < 4.9, Firefox < 37 and Safari < 9, `matchAll` and `replaceAll` threw a `TypeError`, `RegExp.prototype.toString` returned invalid flags and `structuredClone` lost them
- Fixed `String.prototype.replace` and `String.prototype.replaceAll` splitting surrogate pairs when [deleting matches of a `gu` regexp](https://bugs.webkit.org/show_bug.cgi?id=267011) after an empty match in Safari 16.5-17.6 and Bun 0.7.1-1.1.0
- Fixed `String.prototype.matchAll` and `RegExp.prototype[@@matchAll]` advancing incorrectly after an empty match before a surrogate pair with the `v` flag. [Safari 17 and Bun 0.6.0-1.1.4](https://bugs.webkit.org/show_bug.cgi?id=272274) split the pair and [Firefox 116-131](https://bugzilla.mozilla.org/show_bug.cgi?id=1899413) repeated the match indefinitely. In [Firefox 132-147](https://bugzilla.mozilla.org/show_bug.cgi?id=2008866), the loop can also occur with `RegExp` subclasses, with instances that have own properties or after a temporary change to `RegExp.prototype`. To preserve optimizations for other regular expression methods, this workaround fixes `String.prototype.matchAll` but leaves direct calls to `RegExp.prototype[@@matchAll]` affected
- Fixed native `String.prototype.{ match, replace, replaceAll, split }` never finishing when a regular expression with the `g` and `v` flags matches an empty string before a surrogate pair, and `split` also splitting the pair without `g`, in [Firefox 116-131](https://bugzilla.mozilla.org/show_bug.cgi?id=1899413) and in [Firefox 132-149](https://bugzilla.mozilla.org/show_bug.cgi?id=2020772), where `match` is correct and replacements are affected only with a function or a string with `$`. To preserve optimizations for other regular expressions, direct calls to `RegExp.prototype[@@match, @@replace, @@split]` remain affected
- Fixed the pure `String.prototype.replaceAll` polyfill treating `$0` in a replacement for a regexp as the matched substring in IE <= 11 and removing `$0` and references to missing captures, like `$1` in `'$1.99'`, in Safari 10-13.0. In Safari 11.1-13.1, it also ignored references to named groups, like `$<year>`
- Fixed `String.prototype.{ match, replace, replaceAll }` not resetting `lastIndex` of a global regexp in Firefox < 34, Safari <= 5.1 and, except for the pure `String.prototype.replaceAll`, IE8
- Fixed the pure `String.prototype.matchAll` polyfill ignoring `RegExp.prototype[@@matchAll]` for string patterns. In Rhino 1.8.0-1.8.1 this caused string and regexp patterns to return iterators with different prototypes
- Fixed iterators of native `String.prototype.matchAll` in [Rhino 1.8.0-1.9.3](https://github.com/mozilla/rhino/pull/2541) missing `Iterator.prototype` methods such as `map`
- Fixed native `Promise.allSettled` in [Rhino 1.7.15-1.9.3](https://github.com/mozilla/rhino/issues/2624) returning `' rejected'` with a leading space as the status of rejected promises
- Fixed `Promise.try` in the pure version returning a new promise instead of [the promise returned by the callback](https://github.com/tc39/ecma262/pull/3883)
- Fixed the `Promise.{ resolve, try }` and `Promise.prototype.finally` polyfills failing on objects with an inaccessible `constructor`, like cross-origin windows, and mistaking objects with a promise's `constructor` for promises
- Fixed the pure version replacing native `Promise.prototype.{ catch, finally }` when the `usePolyfill` option forces them, a regression since 3.27.0
- Fixed `finally` of promises from separate entries, like `promise/any` or `array/from-async`: it was missing where `Promise` is polyfilled, even if the native method was available, for example, in Firefox 58-68 and NodeJS 10.0-10.3, and was not fixed in [Safari 11.1-13.0](https://bugs.webkit.org/show_bug.cgi?id=200829) and with [`zone.js`](https://github.com/angular/angular/issues/43206)
- Fixed `promise/finally` entries of the pure version throwing an error on native promises when `zone.js` is loaded between them and other `Promise` entries
- Fixed pure `Promise.prototype.finally` wrapping promises of the same constructor returned from the callback and settling two microtasks late when `Promise` is replaced with the polyfill, but native `finally` is available, for example, in Firefox 58-68 and NodeJS 10.0-10.3
- Fixed the `Promise.try` polyfill calling the callback before throwing a `TypeError` when called without `this`, a regression since 3.50.0
- Fixed the `Promise.any` polyfill skipping some calls of the resolve and reject functions of custom promise constructors
- Fixed the `Promise` polyfill calling `onunhandledrejection` and `onrejectionhandled` without the global object as `this` and making `rejectionhandled` events cancelable
- Fixed the `Promise` polyfill logging unhandled rejections after `preventDefault()` and missing `unhandledrejection` and `rejectionhandled` events in workers with an `Event` constructor
- Fixed the `Promise` polyfill silently ignoring unhandled rejections in NodeJS when there are no `unhandledRejection` listeners
- Fixed the `Promise` polyfill handling `then` callbacks:
  - Thenables returned from them were adopted too early, so the order of calls differed from native promises. `then` of other returned objects was read twice
  - `rejectionhandled` was not fired after a late `then` call without a rejection handler
  - Errors in the resolve and reject functions of custom promise constructors caused an extra call of the reject function and could skip the remaining callbacks of the same promise
  - `document.all` was ignored as a callback and as a `then` method
- Fixed handling of native promises, like results of async functions, when the global `Promise` is replaced with the polyfill, except V8 < 4.9: their callbacks ran one microtask late and got a wrong value if a `then` method was added to it after the fulfillment
- Fixed `then` of native promises in Hermes and of promises from some third-party polyfills, like `promise`, `promise-polyfill` and `lie`, when the global `Promise` is replaced with the polyfill: it recursed until a stack overflow, threw errors or skipped callbacks, a regression since 3.11.1
- Fixed the `URLSearchParams` polyfill breaking preinstalled `XMLHttpRequest.prototype.{ open, setRequestHeader }` implementations and wrappers by passing objects instead of strings, a regression since 3.52.0, [#1595](https://github.com/zloirock/core-js/issues/1595), [#1596](https://github.com/zloirock/core-js/pull/1596), thanks [**@FOGEAV**](https://github.com/FOGEAV)
- Fixed `core-js-pure` adding `isError` to the global `Error` constructor or losing the method when it was imported first
- Fixed `AggregateError` and `SuppressedError` missing inherited `Error.isError`. The `Promise` and `Promise.any` entries now load the `Error` constructor with `cause` support before `AggregateError`
- Fixed error stacks and source locations pointing to the constructor wrapper instead of the caller in JavaScriptCore (Safari 10+)
- Fixed a stack overflow when the `Error` polyfill captured a stack trace in Rhino 1.7.14-1.7.15.1
- Fixed `Number.fromString` throwing a `SyntaxError` on some valid decimal fractions, like `'1.14'`
- Fixed the `postinstall` message not appearing on NodeJS 0.8 and early 0.9 releases, a regression since 3.3.0
- Iterators of the `Map` and `Set` polyfills no longer keep entries deleted from the collection in memory, and finished iterators no longer keep the collection itself
- The `JSON.parse` polyfill uses much less memory for long strings
- Polyfilled and wrapped constructors no longer switch to the slow dictionary mode in V8
- `core-js-compat` and `core-js-builder`
  - Engine versions set to `undefined` in `targets` and `targets.browsers` objects are now ignored instead of throwing a `RangeError`
- Compat data improvements:
  - Marked `Array.prototype.{ every, forEach, some }` as properly supported from Chrome 51, Edge 15, Firefox 50, Safari and iOS 9.0 and Rhino 1.7.14
  - Marked `Array.prototype.{ reduce, reduceRight }` as properly supported from Firefox 50, NodeJS 6.5 for `reduce` and 10.0 for `reduceRight`, Safari and iOS 9.0 and Rhino 1.7.14
  - Marked `Array.prototype.reverse` as properly supported from Chrome 48, Edge 15, [Firefox 55](https://bugzilla.mozilla.org/show_bug.cgi?id=924058), [Safari and iOS 14.0](https://bugs.webkit.org/show_bug.cgi?id=211205), Rhino 1.7.14 and Hermes 0.3
  - These six array methods are no longer marked as supported in IE
  - Marked `Array.prototype.copyWithin` as properly supported from Chrome 47, `Array.prototype.indexOf` from Chrome 58 and `Array.prototype.includes` from Chrome 72
  - Marked `Array.from` as properly supported from Chrome 84 and Deno 1.1.1 because earlier versions could lose the mapper error when closing an iterator
  - Marked `Array.prototype.join` as properly supported from Chrome 51 because earlier versions could read the first element twice
  - Marked `String.prototype.split` as properly supported from Firefox 150, Safari and iOS 27.0 and Bun 1.4.0
  - Marked `String.prototype.match` as properly supported from Firefox 132 and `String.prototype.replace` from Firefox 150
  - Marked `String.prototype.matchAll` as properly supported from Firefox 148, Safari and iOS 18.0 and Bun 1.1.5
  - Marked `String.prototype.replaceAll` as properly supported from Firefox 150, Safari and iOS 18.0 and Bun 1.1.1
  - `Array.prototype.copyWithin` is no longer marked as supported in Rhino because it treats an explicit `undefined` as a hole
  - `Array.prototype.toSorted` is no longer marked as supported in Rhino because it treats comparator results of `-0` and `NaN` as nonzero
  - Marked `Array.prototype.sort` as properly supported from [Chrome 76](https://issues.chromium.org/issues/42211906) and [Safari 14.1](https://bugs.webkit.org/show_bug.cgi?id=202582) because earlier versions can change the array before sorting finishes
  - Marked `JSON.parse` as properly supported from NodeJS 27.0.1 because NodeJS 26.0.0-26.15.0 and early NodeJS 27 alphas can corrupt memory after an error in nested JSON, and compat data does not distinguish these alphas from NodeJS 27.0.0
  - `Array.prototype.flat` is no longer marked as supported in Rhino because it sets `length` on the `@@species` result
  - `String.prototype.matchAll` is no longer marked as supported in Rhino because its iterators do not inherit from `Iterator.prototype`
  - `Promise.allSettled` is no longer marked as supported in Rhino because it adds a leading space to the status of rejected promises
  - Updated [Bun 1.5.0](https://bun.com/blog/bun-v1.5) compat data:
    - `Math.sumPrecise` marked as properly supported after the [fix for negative numbers](https://github.com/WebKit/WebKit/pull/65558)
    - [`Promise.{ allKeyed, allSettledKeyed }`](https://github.com/tc39/proposal-await-dictionary) marked as [shipped](https://bun.com/blog/bun-v1.5#promise-allkeyed)
  - Updated [Electron 47](https://releases.electronjs.org/release/v47.0.0-nightly.20261221) compat data mapping
  - Updated Cloudflare Workers compat data mapping for [workerd 1.20261229.1](https://github.com/cloudflare/workerd/releases/tag/v1.20261229.1)
  - Added [Meta Quest Browser 158](https://developers.meta.com/vr/downloads/package/browser/158.0/) compat data mapping for `Math.sumPrecise`
  - Fixed Samsung Internet 3.x compat data mapping. `Math.{ expm1, log1p, log2 }`, `Object.{ getOwnPropertyNames, keys }`, `String.{ fromCodePoint, raw }`, `String.prototype.codePointAt` and `Symbol.{ iterator, unscopables }` are marked as supported from 4.0 instead of 3.4
  - Fixed Yandex Browser for Android 19.x compat data mapping. `%TypedArray%.prototype.sort` is marked as supported from 19.6 instead of 19.5
  - `Object.is` marked as properly supported from Hermes 0.13 / React Native 0.75 and no longer marked as supported in Rhino because older Hermes and Rhino treat some equal values as different
  - `Map` and `Set` marked as properly supported from Safari 13 because older Safari treats some `NaN` keys as different
  - `Object.create` marked as supported from Safari 4.1 and iOS 4.0 because earlier versions lack it
  - `btoa` marked as properly supported from Chrome 30, Opera 17, Safari 7.1, iOS 8.0 and PhantomJS 2.0 because earlier Chromium and WebKit versions convert `null` to an empty string
  - `URL`, `URL.{ canParse, parse }` and `URLSearchParams` marked as properly supported from Edge 133 instead of Edge 130 because [Microsoft temporarily disabled parsing of non-special URLs](https://learn.microsoft.com/en-gb/answers/questions/2110073/edge-130-breaks-file-url-links)
  - `Function.prototype.bind` marked as properly supported from Chrome 14, Android 4.1, Opera 15 and NodeJS 0.5.1 because earlier versions add own `prototype` to bound functions
  - `Object.assign` marked as properly supported from Firefox 39 because [Firefox 36-38](https://bugzilla.mozilla.org/show_bug.cgi?id=1103344) continues copying properties after an error, and from Safari and iOS 15.0 because Safari 9 skips properties that become enumerable during iteration and [Safari 12-14](https://bugs.webkit.org/show_bug.cgi?id=220712) ignores failed addition of properties to non-extensible objects
  - `String.prototype.{ anchor, fontcolor, fontsize, link }` marked as properly supported from Safari 6.1 and iOS 7.0 because earlier versions do not escape quotes
  - `DOMException.prototype[@@toStringTag]` marked as supported from Chrome 50 instead of Chrome 49
  - `Iterator` constructor marked as properly supported from Deno 1.41.3 instead of Deno 1.38.1 because earlier versions have `Iterator.prototype.{ constructor, @@toStringTag }` as writable data properties instead of accessors
  - `RegExp.prototype.dotAll` marked as properly supported from Hermes 0.6 instead of Hermes 0.4 because in earlier versions `.` does not match line terminators with the `s` flag. The incorrect data broke `dotAll` and `flags` of regular expressions created with this flag
  - Some features are marked as supported from earlier versions than before:
    - `ArrayBuffer` from Safari and iOS 10.0
    - `Symbol.asyncIterator` from Safari 11.1 and iOS 11.3
    - `JSON[@@toStringTag]` and `Math[@@toStringTag]` from Chrome 49
    - `%TypedArray%.prototype.includes` from Chrome 47, `%TypedArray%.prototype.subarray` from Chrome 18
    - `Date.prototype.toISOString` from Chrome 17, Android 4.1, NodeJS 0.7.0, Safari and iOS 6.0 and PhantomJS 2.0, `Date.prototype.toJSON` from Chrome 10, Android 4.0 and NodeJS 0.3.2
    - `Object.prototype.{ __defineGetter__, __defineSetter__, __lookupGetter__ }` from Safari and iOS 6.0 and PhantomJS 2.0
    - `Array.prototype.join` from Safari 5.1.4, iOS 6.0 and PhantomJS 2.0, `Error.prototype.toString` from Safari 3.0, iOS 2.0 and PhantomJS 1.9
    - `Object.groupBy` and `Map.groupBy` from Bun 1.1.1
    - `Date.now`, `Date.prototype.toString`, `Function#name`, `Number.prototype.toFixed`, `Object.prototype.__proto__` and `String.prototype.{ big, blink, bold, fixed, italics, small, strike, sub, sup }` from Firefox 1

### [3.52.0 - 2026.12.18](https://github.com/zloirock/core-js/releases/tag/v3.52.0)
- Changes [v3.51.0...v3.52.0](https://github.com/zloirock/core-js/compare/v3.51.0...v3.52.0) (725 commits)
- `URL` and `URLSearchParams` improvements and fixes:
  - **Raised the bar for native `URL` and `URLSearchParams`.** Older versions mishandle host validation and parsing, IPv4 addresses, non-special URLs, percent-encoding and IDNA, or lose `URLSearchParams` data. Some fail hundreds of [WPT URL tests](https://github.com/web-platform-tests/wpt/blob/792c7512e35133a4481f267dbd6417fdedd0df2c/url/resources/urltestdata.json). Improved Unicode support and integration with native APIs make these replacements practical. Modern engines keep their native implementations for performance despite some remaining bugs
  - Integration with native APIs:
    - Added integration of polyfilled `URL` with NodeJS, Deno and Bun APIs that accept only native `URL` objects, like `Deno.readFile`, `Bun.file`, `node:fs` and `node:http` methods: instances of the `URL` polyfill are native `URL` objects there
    - Added integration of polyfilled `URLSearchParams` with native APIs that accept only native `URLSearchParams` objects, like `fetch`, `Request`, `Response` and APIs of another realm, including the pure version: where the engine has a usable native `URLSearchParams`, instances of the polyfill are native objects, and `fetch` and `Request` are no longer wrapped where they take such instances
    - Added integration of polyfilled `URLSearchParams` with native `Response`, `XMLHttpRequest` and `navigator.sendBeacon` in engines where they do not take such instances, and fixed installation of the native body wrappers in Deno
    - Fixed `fetch` and `Request` wrappers for polyfilled `URLSearchParams`: subclassing of `Request`, lost headers of a `Request` passed as the input, wrong `Content-Type` in the `no-cors` mode, and some minor bugs
    - Fixed the pure version rewriting the native `Request.prototype.constructor` in engines where it polyfills `URLSearchParams`
    - Fixed [Chromium before 116 corrupting Unicode noncharacters](https://issues.chromium.org/issues/40256685) in native request and response bodies built from a polyfilled `url.searchParams`
  - Unicode and encoding:
    - Added Unicode normalization and compatibility mapping of `URL` polyfill domains through the native `String.prototype.normalize`, where it's available
    - Fixed mapping of mathematical Latin letters and digits in `URL` domains, [#1223](https://github.com/zloirock/core-js/issues/1223)
    - Fixed `URL` domain case folding for Greek, Cherokee, historic Cyrillic, and Deseret letters
    - Fixed `URL` polyfill domain case mapping for Georgian, Osage, Old Hungarian, Warang Citi, and Adlam capitals, `U+0130`, and `U+018E` in old engines
    - Added validation of `URL` polyfill domains against the [Unicode 18 IDNA mapping table](https://www.unicode.org/Public/18.0.0/idna/IdnaMappingTable.txt). A domain with an unassigned, disallowed, or unmapped code point is rejected instead of being converted to another host
    - Fixed rejection of disallowed Unicode format controls, tags, ideographic description characters, and compatibility characters containing label separators in `URL` domains
    - Fixed removal of ignored shorthand and musical format controls in `URL` domains
    - Fixed `URL` polyfill accepting domain labels that begin with a combining mark
    - Added validation of zero width joiners and the Bidi rule in `URL` polyfill domains
    - Added decoding and validation of Punycode labels in non-ASCII `URL` polyfill domains
    - Fixed Punycode overflow in `URL` parsing: constructors and `href` setters throw a `TypeError`, while `host` and `hostname` setters leave the URL unchanged
    - Avoided quadratic Punycode encoding in the `URL` polyfill for labels with many distinct Unicode code points
    - Fixed `URL` polyfill joining lone surrogates separated by tabs or newlines instead of replacing them with `U+FFFD` before parsing
    - Fixed decoding of invalid UTF-8 leading bytes in `URLSearchParams` and `URL` queries
    - Fixed `USVString` conversion in `URLSearchParams`, including lone surrogates and record keys that become equal after conversion
  - Fixed `URL` setters skipping value conversion on early returns and changing state before value conversion
  - Updated `URL` polyfill handling of `file:` hosts and empty path segments, `blob:` origins, and empty `pathname` assignments to the current URL Standard, [#1586](https://github.com/zloirock/core-js/issues/1586)
  - Fixed failed `URL#href` assignments corrupting the URL and its `searchParams`, and URL parsing depending on replaced string iterator methods
  - Added a workaround for [`URL.parse` depending on its receiver in Deno](https://github.com/denoland/deno/issues/37104)
  - Fixed pure `URL` static polyfills mutating the global `URL` constructor; pure constructor wrappers now preserve native static properties and arity, with a fix of the incorrect native `Symbol` arity in FF37-42
  - Fixed enumerability of `URL.{ canParse, parse, createObjectURL, revokeObjectURL }` polyfills and replaced non-enumerable native `URL.parse` in [NodeJS 22.1-22.4](https://github.com/nodejs/node/pull/53720) and `URL.canParse` in Deno 1.33-1.37.1
  - Fixed the element conversion order and pair length validation in the `URLSearchParams` sequence initializer
  - Fixed `URLSearchParams` losing the `__proto__` record key in Deno 1.25.2-1.43 with the `Object.prototype.__proto__` polyfill
  - Fixed record key enumeration in the `URLSearchParams` polyfill, including symbol keys and properties changed during conversion
  - Fixed argument conversion order in the `URLSearchParams.prototype.delete` and `URLSearchParams.prototype.has` patches
  - Avoided rebuilding unaffected parameters and redundant native `delete` calls in the `URLSearchParams.prototype.delete(name, value)` patch for old engines
  - Fixed `URLSearchParams.prototype.delete` failing to update the associated URL when no parameters matched in Bun 1.0.4-1.0.30
  - Fixed the `URLSearchParams.prototype.delete(name, value)` patch losing trailing spaces in opaque URL paths when query parameters remain. A [similar native bug](https://github.com/nodejs/node/pull/51520) in NodeJS 20.12-20.20, 21.7, 22 and 23 remains unfixed to avoid forcing the polyfill in recent NodeJS releases
  - Made duplicate removal in the `URLSearchParams` polyfill's `delete` and `set` methods linear
  - Fixed `URLSearchParams` polyfill iterators ignoring new entries after returning `done: true`
  - Fixed the size of URL-bound `URLSearchParams` in engines without property descriptor support
  - Fixed `URL#href` and `URL#search` ignoring changes of `URL#searchParams` in engines without property descriptor support
- `structuredClone`
  - Fixed `structuredClone` with getters that modify the source: `Map` / `Set` entries are snapshotted before recursive cloning, and deleted own properties of objects and arrays are skipped
  - Added a workaround for Cloudflare Workers [failing to clone `File` objects](https://github.com/cloudflare/workerd/blob/v1.20261211.1/src/wpt/html/webappapis/structured-clone-test.ts#L34-L35) and [accepting duplicate buffers](https://github.com/cloudflare/workerd/blob/v1.20261211.1/src/tests/structured-clone/cloning.js#L90) in the `structuredClone` transfer list
  - Fixed `structuredClone` cloning `URL` and `URLSearchParams` as empty objects instead of throwing a `DataCloneError`: polyfilled instances and native ones in NodeJS <= 20 and Deno <= 2.8
  - Fixed the `structuredClone` polyfill cloning `RawJSON` objects as ordinary objects instead of throwing a `DataCloneError`
  - Fixed the native fallback in `structuredClone` returning empty objects for some polyfilled types instead of throwing a `DataCloneError`
  - Fixed `structuredClone` handling of `ImageData` pixel buffers, including float16, and [cloning of DOM points and quads in Deno](https://github.com/denoland/deno/issues/37106)
  - Improved performance of cloning large resizable `ArrayBuffer`s in the `structuredClone` polyfill
  - Fixed `structuredClone` and `ArrayBuffer.prototype.slice` returning buffers without a prototype in Rhino < 1.8
  - Fixed `structuredClone` treating empty `ArrayBuffer`s as detached in old NodeJS versions without `ArrayBuffer#slice`
  - Fixed the `structuredClone` polyfill losing shared references or copying the same bytes twice when cloning an `ArrayBuffer` together with its views in Safari 7.1 - 9.1
  - Fixed `structuredClone` reading `ArrayBuffer[@@species]` and shadowed properties of buffers and views, such as `byteLength` and `byteOffset`
  - Fixed `structuredClone` with `ArrayBuffer`, `DataView` and `Uint8Array` polyfills loaded after it. The `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` polyfills now also use `Uint8Array.prototype.set` when it is installed later
  - The `structuredClone` polyfill now preserves length tracking for views of resizable `ArrayBuffer`s and growable `SharedArrayBuffer`s when the engine can clone them with that mode intact. The fallback creates fixed-length views
  - The `structuredClone` polyfill now throws a `DataCloneError` when cloning an out-of-bounds view of a resizable `ArrayBuffer`
  - Fixed the `structuredClone` polyfill throwing a `DataCloneError` on `SharedArrayBuffer` in Deno 1.11 instead of returning the original buffer
  - Fixed `structuredClone` replacing buffer and view cloning errors with unrelated `DataCloneError` exceptions, and accepting detached views when their buffers had already been cloned
  - Fixed lost error messages in the `structuredClone` polyfill in old Firefox
  - The `structuredClone` polyfill now observes changes to the transfer list during iteration and leaves the iterator open when an entry is not an object
  - Fixed `structuredClone` transferring platform objects before validating the transfer list and cloning the value, and processing mixed transfer lists out of order
  - Fixed the `structuredClone` polyfill rejecting an already detached `ArrayBuffer` in the transfer list before running the cloned object's getters
  - Fixed `structuredClone` and `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` polyfills relying on a non-native `structuredClone` installed before `core-js` in modern engines: `ArrayBuffer`s were left attached, and `structuredClone` accepted invalid transfer lists and returned untransferred platform objects
  - Avoided redundant buffer copies in the `structuredClone` transfer fallback and V8 detaching protector invalidation in workers
  - Fixed `structuredClone` losing `File#lastModified` when cloning a `FileList` in engines with a [buggy `DataTransfer#files` implementation (such as Ladybird)](https://github.com/LadybirdBrowser/ladybird/issues/16837)
  - Fixed `structuredClone` treating the global object as a plain object when its `toString` tag is `[object Object]` (Bun, NodeJS `vm` contexts, IE8- and Safari <= 4), throwing `TypeError` in IE7, invoking global getters in Bun, or cloning a `vm` global instead of throwing a `DataCloneError`
- Other web APIs
  - Fixed detection of incorrect errors from native `atob` / `btoa` in Hermes and Bun < 0.5.9, `atob` in [Deno < 1.7](https://github.com/denoland/deno/pull/8798), and `btoa` in [Deno < 1.7.5](https://github.com/denoland/deno/pull/9053)
  - Fixed detection of native `atob` not checking the number of arguments in [Deno < 1.17.3](https://github.com/denoland/deno/pull/13341)
  - Fixed detection of native `atob` accepting incorrect padding in [NodeJS < 18.11](https://github.com/nodejs/node/pull/43901) and ignoring the vertical tab in [Safari < 14](https://bugs.webkit.org/show_bug.cgi?id=184529)
  - Fixed `MessageChannel` and native `DOMException` detection in old NodeJS
  - Fixed `DOMException` sometimes missing constants and `prototype.constructor` after the `.stack` patch in Safari 26
  - Fixed polyfilled `DOMException#stack` using the wrong exception name and dropping lines that look like stack frames from multiline messages
  - Fixed polyfilled `DOMException` instances not being recognized by native `Error.isError` in engines without native `DOMException` (such as Hermes / React Native, Rhino, and standalone V8 / SpiderMonkey shells)
  - Fixed receiver validation in the `self` polyfill and added detection of native getters accepting invalid receivers in [Bun](https://github.com/oven-sh/bun/issues/47793) and [Deno](https://github.com/denoland/deno/issues/37119); the polyfilled setter now accepts `null` and `undefined` as the global object
  - Fixed an ordinary assignment to `self` with the polyfilled setter in FF < 12, where it left `undefined` instead of the assigned value
  - Replaced an unused export option in the `self` fallback for IE8-
  - Added missed `AudioTrackList` and `VideoTrackList` to the list of iterable DOM collections
- `Object` and `Reflect`
  - Fixed [`Object.getOwnPropertyDescriptor` missing array elements when the property key needs conversion in Rhino](https://github.com/mozilla/rhino/issues/2600)
  - Fixed `Object.hasOwn` throwing on primitives and `Object.prototype.{ __defineGetter__, __defineSetter__ }` duplicating array indices in Rhino
  - Fixed the `Object.prototype.{ __lookupGetter__, __lookupSetter__ }` polyfills stopping at `document.all` in the prototype chain and returning inherited `get` or `set` fields for data properties
  - Fixed `Object.prototype.__lookupSetter__` exposing internal setters of the `Symbol` polyfill in Safari 7.1 - 8 and when `Symbol` loads later in the same copy of `core-js`
  - Fixed the `Symbol` polyfill hiding setters defined on `Object.prototype` with native `__defineSetter__` from `Object.getOwnPropertyDescriptor`
  - Added detection of native `Object.{ assign, entries, values }` skipping properties that become enumerable during iteration in [Rhino](https://github.com/mozilla/rhino/issues/2596) and Hermes / React Native
  - Fixed `Object.{ assign, entries, values }` polyfills ignoring properties that become enumerable during iteration, except in old V8 where collecting all keys breaks property order
  - Reduced redundant proxy traps in `Object.{ assign, entries, values }` polyfills
  - Fixed `Object.assign` ignoring numeric keys of null-prototype objects in IE10
  - Added a workaround in `ToPropertyKey` for native `Object.defineProperty` duplicating dense array indices passed as concatenated strings in [Rhino 1.7.14-1.9.3](https://github.com/mozilla/rhino/issues/2600)
  - Fixed defining unpolyfillable `Object.setPrototypeOf` as `undefined` in IE10-
  - Added detection of native `Object.isFrozen` reporting sealed arrays, functions and some other objects as frozen and native `Object.freeze` leaving them writable in [V8 ~ Chrome 61-153](https://issues.chromium.org/issues/541491578)
  - Added detection of native `Object.isFrozen` and `Object.isSealed` ignoring own symbol properties in V8 < 4.7 and Rhino < 1.7.14
  - Fixed the `Object.keys` polyfill and its consumers (including `structuredClone`) in engines without property descriptors (IE8-) when `Object.keys` was already defined by another `core-js` copy or a third-party shim: enumerable internal metadata keys could leak from `Object.keys` and `structuredClone` could overflow the call stack
  - Added missed detection of native `Reflect.construct` ignoring `newTarget.prototype` for built-in constructors in [FF44](https://bugzilla.mozilla.org/show_bug.cgi?id=1055472), fixing transpiled subclassing of constructors like `Array`
  - Fixed the `Reflect.construct` polyfill reading arguments after `newTarget.prototype` and reading the argument list length twice, which could lose arguments
  - Added detection of native `Reflect.has` missing indexed properties in [Rhino 1.8.0-1.9.3](https://github.com/mozilla/rhino/issues/2599)
  - Fixed property order of dictionary-mode objects in the `Reflect.ownKeys` polyfill and its consumers (`Object.getOwnPropertyDescriptors`, `URLSearchParams`, `Iterator.zipKeyed`, `Promise.{ allKeyed, allSettledKeyed }`) in V8 < 4.9 (Chrome < 49, NodeJS < 6)
- `Symbol`
  - Added a workaround for the special `__proto__` property in Chrome < 28 and NodeJS 0.10 that broke repeated calls to `Symbol.for('__proto__')`
  - Added a workaround for the special `__proto__` property in Safari <= 5.1, where the `Symbol` polyfill treated it as a symbol key and `Symbol.for('__proto__')` returned `null`
  - Added a workaround for Babel and SWC rewriting `typeof` checks when transpiling `core-js`, which could break the `Symbol` polyfill and trigger getters on ordinary objects
  - Fixed recognition of well-known symbol keys loaded before the `Symbol` polyfill and of polyfilled symbols across copies of `core-js` and `core-js-pure` that share internal state
  - Fixed `Function#toString` conversion of `Symbol.for` wrapped by the `Symbol.prototype.description` polyfill, [#1575](https://github.com/zloirock/core-js/pull/1575)
  - Fixed partially incorrect `Symbol.{ dispose, asyncDispose }` descriptors from transpilers helpers / userland code
  - Fixed property descriptors of `Symbol.prototype[@@toPrimitive]` and `Date.prototype[@@toPrimitive]` polyfills
  - Fixed `Object.getOwnPropertyNames` and `Reflect.ownKeys` losing string keys when the `Symbol` polyfill encountered inherited index setters in old V8
  - Fixed an extra own property check of non-symbol keys in `Object.prototype.propertyIsEnumerable` from the `Symbol` polyfill, observable with proxies in FF33-35
  - Fixed `Object.{ isSealed, isFrozen }` returning `false` on non-extensible objects with non-enumerable polyfilled symbol properties
- `Array` methods
  - `Array.from`, `Array.fromAsync` and `{ Map, Object }.groupBy` polyfills check the maximum allowed index before requesting the next value and no longer allow the index `2 ** 53 - 1`
  - Fixed missing iterator result validation in `Array.from`, typed arrays, collection and iterator consumers, and `URLSearchParams` polyfills
  - Fixed `Array.from`, `%TypedArray%.from` and `{ Map, Object }.groupBy` polyfills losing elements when the callback changes the source array
  - Fixed `Array.from` and `%TypedArray%.from` polyfills calling `@@iterator` of primitives on wrapper objects
  - Fixed polyfills reading the string key `'@@iterator'` of iterables in engines with native `Symbol`
  - Added missed detection of native `Array.from` and `%TypedArray%.from` accepting primitive iterator results after warmup in Safari 14
  - Fixed `Array.fromAsync` polyfill constructing the result before opening the iterator, handling array-like inputs through an iterator instead of using their initial length, and skipping `await` for primitive mapper results
  - Fixed `Array.fromAsync` polyfill reading `then` of the result twice
  - Added a workaround for [native `Array.fromAsync` in V8 incorrectly closing iterators](https://issues.chromium.org/issues/511947515) on step errors, masking the original error and retrying failed cleanup; also avoided duplicate reads of a sync iterator's `next`
  - Added missed detection of native `Array.fromAsync` reading the iterator's `next` after calling the result constructor in [Firefox](https://bugzilla.mozilla.org/show_bug.cgi?id=2088041), [Safari](https://bugs.webkit.org/show_bug.cgi?id=326074) and Bun versions before 1.4.4. This also avoids [Firefox masking the original error when iterator cleanup rejects](https://bugzilla.mozilla.org/show_bug.cgi?id=2078778)
  - Added a workaround in array method and `Reflect.has` polyfills for numeric `in` checks missing inherited indices beyond the length of packed arrays in V8 3.31-4.6 ([original optimization](https://issues.chromium.org/42207024#comment5), [removed in V8 4.7](https://github.com/v8/v8/commit/3dc9b122fa9f7d551e05f5b9d7415bcfdcac92db))
  - Fixed `Array.prototype.{ concat, filter, flat, flatMap, map, slice, splice }` polyfills ignoring a redefined `Array[@@species]` of the current realm and `@@species` of constructors with an array as `.prototype`; they no longer run `IsConstructor` on each call, which makes them faster on small arrays
  - Added missed detection of native `Array.prototype.concat` [skipping the `length` of a result made by a species other than `Array`](https://github.com/v8/v8/commit/fafc3d5e6a4f950cb9bc5005cd76be3050255fa6) in V8 ~ Chrome 51-61, where array subclasses lost trailing holes; only calls on arrays with another prototype or an own `constructor` go to the polyfill
  - Fixed the polyfilled array iterator (`Array.prototype.{ entries, keys, values, @@iterator }`) reading the `length` of array-likes without `ToLength`: endless iteration with a missing or non-numeric `length` and of primitives, an extra step with a fractional one; an error on reading `length` no longer skips an element
  - Added missed detection of native `Array.prototype.fill` reading the `length` of array-likes without `ToLength` in V8 ~ Chrome 45-47
  - Added missed detection of native `Array.prototype.{ flat, flatMap }` without `@@species` support in Hermes and Rhino < 1.9, like for the rest of `Array.prototype` methods creating arrays
  - Added missed detection of [native `Array.prototype.flatMap` keeping holes of arrays returned by the callback in Rhino](https://github.com/mozilla/rhino/issues/2588)
  - Fixed the `Array.prototype.flat` polyfill running out of call stack on deeply nested arrays
  - Fixed symbol keys of groups leaking out to `for-in` and `Object.keys` in obsolete `Array.prototype.{ group, groupBy }` and `%TypedArray%.prototype.groupBy` together with `Symbol` polyfill, like it was fixed for `Object.groupBy`
  - Added a workaround for the special `__proto__` property in Safari <= 5.1, Chrome < 25 and NodeJS 0.10 that caused `Object.groupBy` to throw on that group key
  - Added a workaround for an SWC optimization that rewrites `Array(1)` to `[,]` and hides [the `Array.prototype.includes` bug in Firefox 99-101](https://bugzilla.mozilla.org/show_bug.cgi?id=1767541)
  - Added a workaround for native `%TypedArray%.prototype.{ indexOf, lastIndexOf }` returning `-0` when a search starting at `-0` matches the first element
  - Added detection of `{ Array, %TypedArray% }.prototype.{ includes, indexOf, lastIndexOf }` bugs
    - Converting `fromIndex` on empty arrays in `Array#indexOf` (Safari < 14, PhantomJS, Hermes < 0.9, Rhino and MuJS), `Array#lastIndexOf` (Hermes < 0.9, Rhino and MuJS), `Array#includes` (shims like [`array-includes`](https://github.com/es-shims/array-includes/issues/55)) and typed-array `indexOf` and `lastIndexOf` in [Safari < 14](https://bugs.webkit.org/show_bug.cgi?id=213715)
    - Skipping `fromIndex` conversion for a non-numeric `searchElement` on typed arrays in V8 5.4-5.8 (`indexOf` and `lastIndexOf`) and Hermes (`includes`, `indexOf` and `lastIndexOf`)
    - Throwing when typed-array `indexOf` or `lastIndexOf` is called without arguments in Safari < 14
    - Treating an explicit `undefined` as an omitted `fromIndex` in `lastIndexOf` on `Array` in Safari 5.1 and MuJS, and on typed arrays in [FF < 53](https://bugzilla.mozilla.org/show_bug.cgi?id=1317311)
    - Missing 53-bit `ToLength` on array-likes in `Array#{ indexOf, lastIndexOf }` in V8 < 4.8, FF < 50, IE, [Safari < 14](https://bugs.webkit.org/show_bug.cgi?id=211205), Rhino < 1.8, MuJS and Edge (< 15 for `indexOf`, < 13 for `lastIndexOf`)
  - Fixed the `Array.prototype.slice` polyfill truncating the result when converting the bounds or reading the species constructor shortens the source array
  - Added a workaround for Rhino 1.9.0-1.9.3, where native `Array.prototype.{ slice, splice }` pass zero to the species constructor before computing the count ([`slice`](https://github.com/mozilla/rhino/blob/ae05f8160ee90d23e67e38fb5d4005771a2ace3f/rhino/src/main/java/org/mozilla/javascript/NativeArray.java#L1560), [`splice`](https://github.com/mozilla/rhino/blob/ae05f8160ee90d23e67e38fb5d4005771a2ace3f/rhino/src/main/java/org/mozilla/javascript/NativeArray.java#L1317-L1335)). In the same versions, `splice` [discards the species result and skips reading and writing `length` when called without arguments](https://github.com/mozilla/rhino/issues/2589)
  - Fixed `Array.prototype.splice` on ordinary array-like objects near the `2 ** 53 - 1` length limit. It could reject a valid replacement or modify the receiver when the new length exceeded the limit ([V8 regression](https://issues.chromium.org/issues/42210878#comment18))
  - Added missed detection of native `Array.prototype.splice` [keeping `-0` from a deletion count that truncates to `-0`](https://issues.chromium.org/issues/42200281) ([earlier species fix](https://issues.chromium.org/issues/42208335)): it is passed to the species constructor in V8 ~ Chrome 51 and 71-81 and set as the `length` of the result in V8 ~ Chrome 51-81; only such calls on arrays with another prototype or an own `constructor` go to the polyfill
  - Added missed detection of native `Array.prototype.slice` [keeping `-0` from an end that truncates to `-0`](https://issues.chromium.org/issues/42200281): it is set as the `length` of the result in V8 ~ Chrome 51-63 and passed to the species constructor in V8 ~ Chrome 64-81; only such calls on arrays with another prototype or an own `constructor` go to the polyfill
  - Added missed detection of native `Array.prototype.slice` skipping the `length` of an empty species result when the end falls before the start in [V8 ~ Chrome 51-63](https://github.com/v8/v8/commit/b590679496e829fd2f88ba4494072f0196c979de) and for [any empty result in EdgeHTML](https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L6451-L6455); only calls on arrays with another prototype or an own `constructor` go to the polyfill
  - Added a workaround for native `Array.prototype.slice` in EdgeHTML [losing inherited elements past the current length](https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L11318) of an array with another prototype when converting the bounds or looking up the species shortens it; only calls on such arrays go to the polyfill
  - Added a workaround for native `Array.prototype.slice` in EdgeHTML, [Firefox < 55](https://bugzilla.mozilla.org/show_bug.cgi?id=924058) and [Safari < 14](https://bugs.webkit.org/show_bug.cgi?id=211205) [skipping indices of array-likes from `2 ** 32 - 1` up](https://github.com/chakra-core/ChakraCore/blob/a75335bb5ab3905236902b2aede192ab64eed9df/lib/Runtime/Library/JavascriptArray.cpp#L6445-L6446); calls on non-arrays go to the polyfill there
  - Fixed lost elements when inherited index setters intercept writes by native `Array.prototype.slice` in internal copies in sorting, iterators, URL parsing, `Promise.try`, `String.dedent`, arguments of the `setImmediate` polyfill and typed arrays (V8 ~ Chrome < 40 and NodeJS <= 0.12) and in the `Array.prototype.slice` polyfill itself (Chrome 25-39 and NodeJS 0.11-0.12)
  - Fixed internal array copies in sorting and URL parsing unexpectedly reading `Array[@@species]`
  - Updated `Array.prototype.sort` following the proposed change in [TC39 `ecma262#4103`](https://github.com/tc39/ecma262/pull/4103) to return `ToObject(this)` without accessing indexed properties when `length <= 1`, and added detection for native methods that still access index `0` ([Firefox < 52](https://bugzilla.mozilla.org/show_bug.cgi?id=1304638), [Ladybird < 2026.48.0](https://github.com/LadybirdBrowser/ladybird/issues/15271), Hermes and [Rhino](https://github.com/mozilla/rhino/issues/2650))
  - Fixed the `Array.prototype.sort` polyfill invoking inherited index setters or failing on read-only prototype indices on its temporary array (also affecting `Array.prototype.toSorted` when delegating to it)
  - Added a workaround for a Safari 5.1 JIT bug that could duplicate or drop elements in the `Array.prototype.{ sort, toSorted }`, `%TypedArray%.prototype.{ sort, toSorted }` and `URLSearchParams.prototype.sort` polyfills, and produce incorrect Punycode hostnames in the `URL` polyfill
  - Added a workaround for native `Array.prototype.toSorted` [using `SetProperty` instead of `CreateDataPropertyOrThrow` for single-element inputs in V8](https://issues.chromium.org/issues/572892457), which called inherited index `0` setters (returning an empty array) or threw on getter-only / non-writable prototype properties, and updated the polyfill to define own result elements without invoking inherited index setters
  - Fixed `Array.prototype.toSpliced` returning the wrong length or copying the wrong trailing elements for array-like objects with lengths near `2 ** 53 - 1`. It now throws `RangeError` when the result length equals that limit ([V8 rounding bug](https://issues.chromium.org/issues/587994321), [Hermes overflow fix](https://github.com/meta/hermes/commit/b915c736ce7b873c8312f5eb2679e5cf6acf19c1), [WebKit exception fix](https://bugs.webkit.org/show_bug.cgi?id=320830))
  - Added detection of `toSpliced` shims that read elements in the deleted range, including the [Closure Compiler polyfill](https://github.com/google/closure-compiler/blob/4ce366282f1b5f3df4edc726c6b29f720409209b/src/com/google/javascript/jscomp/js/es6/array/tospliced.js#L36-L40)
  - Added missed detection of native `Array.prototype.unshift` reading the `length` of array-likes without `ToLength` in [FF < 55](https://bugzilla.mozilla.org/show_bug.cgi?id=924058) and IE and moving elements on a call without arguments in IE
  - The `Array.prototype.unshift` polyfill passes arrays with arguments to the native method where it handles them properly, which makes it faster by orders of magnitude on large arrays
- Iterators and iterator helpers
  - Fixed restoring `Iterator.prototype.constructor` when keeping the native `Iterator`
  - Fixed `Iterator.prototype.{ constructor, @@toStringTag }` being writable data properties instead of accessors in the early native `Iterator`, V8 ~ Chrome 117-118
  - Fixed the iterator name correction adding a `name` property to collection prototypes in old engines, a regression since 3.18.0
  - Fixed names and built-in metadata of polyfilled iterator `next` methods
  - Throw a `TypeError` when a running polyfilled iterator helper is re-entered, [#1582](https://github.com/zloirock/core-js/pull/1582)
  - Added detection of [native `Iterator.concat` closing the inner iterator on errors from `next` or getters of the iterator result in V8](https://issues.chromium.org/issues/580293064)
  - Added detection of other native built-ins closing the iterator on errors from iterator steps: `Object.fromEntries` in [V8](https://issues.chromium.org/issues/585348296), `Array.from`, collection constructors and `Promise` statics in V8 ~ Chrome 51-53, all of them except `Promise` in [Rhino](https://github.com/mozilla/rhino/issues/2627), typed array constructors and `%TypedArray%.from` in Hermes / React Native
  - Added detection of native iterable consumers reading `next` on each step instead of once: `Array.from`, `%TypedArray%.from`, typed array and collection constructors and `Promise` statics in V8 ~ Chrome < 65, Firefox < 60, Safari < 11 and EdgeHTML
  - Added detection of native `Array.from` losing an error of the callback when the iterator `return` is not callable in V8 ~ Chrome < 66 and Firefox < 77
  - The checks for repeated `next` reads and lost callback errors also replace native methods that call `@@iterator` on wrappers instead of primitives (`Array.from` in V8 ~ Chrome < 66 and iterable consumers in EdgeHTML)
  - Fixed `String` wrapper creation in `Iterator.from`, [#1589](https://github.com/zloirock/core-js/pull/1589)
  - Fixed non-boolean `done` values in results of `AsyncIterator.from` and `Iterator.prototype.toAsync` when adapting sync iterators
  - Fixed the value of `AsyncIterator.prototype[@@toStringTag]`: `Async Iterator` instead of `AsyncIterator`
  - Fixed the writable `@@toStringTag` of objects returned from `Iterator` and `AsyncIterator` helpers
  - Fixed and updated `Iterator.range` (and obsolete `Number.range` and `BigInt.range`): the iterator tag, read-only accessors, validation of `NaN` steps, yielding infinite endpoints and error messages for legacy methods
  - Fixed [`Iterator.range` with equal inclusive endpoints depending on the step direction](https://github.com/tc39/proposal-iterator.range/issues/83), and preserved the sign of an initial zero
  - Avoided reading the value of a done result in `Iterator.{ zip, zipKeyed }` polyfills, including the `Iterator.zip` padding iterator, [#1583](https://github.com/zloirock/core-js/pull/1583)
  - Fixed `Iterator.zip` closing the input iterator when reading an input result's `value` throws
  - Improved error messages for invalid iterator window sizes, invalid `skippedElements` in `Iterator.prototype.includes` and different iterator lengths in strict `Iterator.{ zip, zipKeyed }` mode
  - Fixed `Iterator.prototype.chunks` polyfill calling `next` and `return` on an exhausted source after yielding the final partial chunk
  - Fixed `Iterator.prototype.flatMap` polyfill closing the source iterator when reading its result's `value` throws
  - Improved performance of `Iterator.prototype.{ drop, take }` in engines where native methods lack only [the safe integer check of `limit`](https://github.com/tc39/ecma262/pull/3776)
  - Fixed an extra read of the iterator method in `Observable.from`
- Buffers, `DataView` and typed arrays
  - **Fixed a memory leak in `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` and `structuredClone` with `transfer` polyfills in engines without a proper native `structuredClone` transfer**
  - Fixed detection of detached `ArrayBuffer` in `ArrayBuffer.prototype.detached`, `structuredClone` and `Uint8Array.prototype.{ toBase64, toHex, setFromBase64, setFromHex }` polyfills, [#1579](https://github.com/zloirock/core-js/pull/1579)
  - Fixed `ArrayBuffer.prototype.detached` accepting invalid receivers in Safari 10
  - Fixed detection of detached WebAssembly buffers in [old V8](https://issues.chromium.org/issues/42209506) without `MessageChannel`, including incorrect `structuredClone` errors in NodeJS 8
  - Added missed detection of native `ArrayBuffer.prototype.slice` returning an empty buffer for a detached one instead of throwing in V8 ~ Chrome < 52 and Safari < 14.1, and mishandling [negative fractional indices](https://github.com/mozilla/rhino/issues/2684) in Rhino (which also avoids an [uncatchable error](https://github.com/mozilla/rhino/issues/2683) on detachment during argument conversion)
  - Fixed `ArrayBuffer.prototype.slice` polyfill: the receiver is checked before the conversion of arguments, an own `byteLength` property of a buffer no longer replaces its length, an empty slice no longer throws in old NodeJS, and a buffer detached before the call, during argument conversion, or by the species constructor is rejected instead of returning an empty one
  - `ArrayBuffer.prototype.slice` polyfill passes calls with an explicit end to the native method too where it exists, instead of copying byte by byte, which makes it faster by orders of magnitude on large buffers
  - Fixed falsely detected `ArrayBuffer` transfer support in [Deno 1.13](https://github.com/denoland/deno/pull/11840), preventing installation of unusable transfer methods and loss of `MessagePort`s in failed mixed transfers
  - Fixed `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` polyfills losing the source on allocation failure, using species, ignoring changes during length coercion, and accepting non-detachable buffers. `transfer` preserves `maxByteLength` for resizable buffers
  - Fixed native `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` crashing on allocation failure in [NodeJS 21 and 22.0-22.3](https://github.com/nodejs/node/pull/52910) and Deno 1.33-1.43
  - Corrected the arity of the `DataView` constructor to 1 in the polyfill and in older engines
  - Fixed argument conversion order in the `DataView.prototype.{ setInt8, setUint8 }` workaround for iOS Safari 7.x and NodeJS 0.11.4
  - Fixed native `DataView` getters and setters rejecting omitted arguments in older engines and `setInt32` storing an incorrect value for `undefined` in NodeJS 0.11.4
  - Preserved `DataView.prototype.constructor` when the configurator keeps the native `DataView` constructor
  - Added missed detection of native `DataView` constructor accepting a negative `byteLength` and rejecting a non-integer `byteOffset` in V8 ~ Chrome 50-53
  - Fixed polyfills for `ArrayBuffer.prototype.slice` (when `end` is omitted or `undefined`), `DataView.prototype.{ getFloat16, setFloat16, getUint8Clamped, setUint8Clamped }` and `%TypedArray%.prototype.{ set, slice, subarray }` in NodeJS 0.11.0 - 0.11.3, where native methods are own properties of instances and could shadow the typed array polyfills
  - Added missed detection of native `%TypedArray%.prototype.slice` returning a view on the source buffer instead of a copy in [Rhino 1.8](https://github.com/mozilla/rhino/pull/1905)
  - Fixed `%TypedArray%.prototype.set` failing to throw a `TypeError` for a detached source or target in IE11 and FF41-53
  - Added a workaround for native `%TypedArray%.prototype.set` losing `NaN` payloads when copying between arrays of the same floating-point type in [Rhino 1.9.0-1.9.3](https://github.com/mozilla/rhino/issues/2595)
  - Fixed the `%TypedArray%.prototype.set` polyfill corrupting data when copying between overlapping views and losing `NaN` payloads when copying between arrays of the same type
  - Added workarounds for `%TypedArray%.prototype.set` corrupting data when copying between overlapping views in [WebKit before Safari 15.4](https://bugs.webkit.org/show_bug.cgi?id=233905), between views of different wrappers of the same shared memory in [JavaScriptCore](https://bugs.webkit.org/show_bug.cgi?id=333763), and on shared memory in [V8](https://issues.chromium.org/issues/592152487), including growable `SharedArrayBuffer`s
  - Added a workaround for native `%TypedArray%.prototype.set` hanging when copying between views of different types on the same buffer in NodeJS 0.11.4 and 0.11.5
  - Added a workaround for native `%TypedArray%.prototype.set` reading redefined `BYTES_PER_ELEMENT`, `length` and `byteOffset` properties of views instead of their internal slots in V8 ~ Chrome 50 - 61 and NodeJS 6.0 - 8.9
  - Added missed detection of native `%TypedArray%.prototype.with` converting the value with `ToNumber` instead of `ToBigInt` on `BigInt` arrays in [Rhino 1.9](https://github.com/mozilla/rhino/pull/2467)
  - Fixed polyfilled typed array methods theoretically rejecting native `Float16Array` instances, including `%TypedArray%.prototype.with`
  - Fixed the internal sorting algorithm of the `%TypedArray%.prototype.sort` polyfill observing changes to the receiver during comparison or leaving it partially sorted if the comparator throws
  - Added missed detection of native `%TypedArray%.prototype.{ sort, toSorted }` sorting `Float16Array` values by their bits without a comparator in V8 12.4 - 13.4 with enabled `Float16Array` (Deno 1.43 - 2.2.4)
  - Added missed detection of [`Uint8Array.prototype.{ setFromBase64, toBase64, toHex }` throwing on resizable buffers in V8 ~ Chrome < 144](https://issues.chromium.org/issues/454630441)
  - Added missed detection of [`Uint8Array.prototype.setFromBase64` excluding trailing whitespace from the `read` count in V8](https://github.com/simdutf/simdutf/pull/825) when the target still has room
  - Added missed detection of [`Uint8Array.prototype.setFromBase64` reading past the last chunk that fits](https://github.com/tc39/test262/pull/4605) in [V8](https://groups.google.com/g/v8-dev/c/sMEwyJ9GtY0) and [JavaScriptCore](https://github.com/WebKit/WebKit/blob/52cfc989e4a5cf1cc63da6d72b65d16946f821f5/JSTests/test262/expectations.yaml#L55-L57)
  - Fixed `Uint8Array.prototype.{ toBase64, toHex, setFromBase64, setFromHex }` polyfills on shared buffers and on instances with an own `length` property
  - Fixed the `Uint8Array.prototype.setFromBase64` polyfill using the old target length when an `alphabet` or `lastChunkHandling` getter resizes the buffer
  - Improved the `TypeError` message for an incompatible receiver in the `Uint8Array.prototype.{ toBase64, toHex, setFromBase64, setFromHex }` polyfills
  - Improved hex decoding in the `Uint8Array` polyfills. `fromHex` decodes directly into the result, and `setFromHex` reads only the pairs that fit in the target
- `String` and `RegExp` methods
  - Fixed the `String.prototype[@@iterator]` polyfill accepting `null` and `undefined` as `this`
  - Finished iterators of the `String.prototype.{ @@iterator, matchAll, codePoints }` polyfills no longer keep the source string in memory
  - Fixed `String.dedent` line splitting, CR / CRLF normalization, validation of raw templates with large lengths, and vertical tab escapes in old IE; documented its frozen `raw` requirement
  - Fixed `String.prototype.{ match, matchAll, search }` polyfills with a non-regex argument: like `RegExpCreate`, they convert it to a string, so a regex-like object is no longer read by its `source`, and the pure version of `matchAll` throws on a symbol, [#1577](https://github.com/zloirock/core-js/pull/1577)
  - Fixed loss of emulated named capturing groups when copying a `RegExp`, including in `matchAll`, `split` and `structuredClone`. `RegExp#toString` preserves the group names and escapes slashes and line terminators. In engines where an own `source` cannot be replaced, direct reads still expose the native pattern
  - Added a workaround for [`RegExp#source` emitting a literal line terminator after a backslash in V8 before Chrome 83](https://github.com/v8/v8/commit/eea168f8afd94955dc306143e0e1d680a96b050d)
  - Added detection of native `RegExp.prototype.toString` ignoring public `source` and `flags` on `RegExp` instances in V8 5.0 (Chrome 50, NodeJS 6.0 - 6.4)
  - Fixed the `RegExp` constructor polyfill checking `RegExp.prototype` inheritance instead of the internal matcher when `@@match` is falsy, and reading public `flags` instead of the original flags when copying a `RegExp`
  - Added a workaround for Rhino 1.7.x copying `lastIndex` from the pattern passed to `RegExp#compile`
  - Fixed named backreferences followed by a digit, like `\k<name>1`, in the `RegExp` named capturing groups polyfill
  - Fixed the `RegExp` named capturing groups polyfill accepting invalid group names, like `(?<a-b>x)`, and not decoding Unicode escapes in group names, like `(?<\u0061>x)`
  - Fixed the `RegExp` named capturing groups polyfill accepting invalid named backreferences, like `\k<unknown>` or `\k` in a character class, instead of throwing a `SyntaxError`
  - Added workarounds for the special `__proto__` property that caused the `RegExp` polyfill to lose named captures like `(?<__proto__>...)` in Safari <= 5.1, Chrome < 25 and NodeJS 0.10 and to accept duplicate `__proto__` group names in Chrome < 28 and NodeJS 0.10
  - Fixed the `RegExp` `dotAll` flag polyfill with the `u` flag matching only one half of an astral symbol in EdgeHTML
  - Fixed `String.prototype.{ match, replace, replaceAll, search }` ignoring the `sticky` flag, the polyfilled `dotAll` flag and named capturing groups, and a patched `RegExp.prototype.exec`, in IE9-11, Safari 9-, Firefox 48- and Chrome 50-
  - Fixed the `RegExp` `sticky` flag polyfill matching an empty string when `lastIndex` is past the end of the string
  - Fixed the `RegExp` `sticky` flag polyfill ignoring the character before `lastIndex` for `\b` and `\B` and matching at the start of a later line with the `multiline` flag
  - Fixed sticky regexps matching past `lastIndex` in V8 4.9-5.6, Safari 10-11.0 and Rhino 1.7.15-1.8.1, which could also make `String#split` lose parts of the string
  - Improved performance of `RegExp#@@split` by using global search for ordinary non-Unicode separators in V8 4.9-5.6, Safari 10-11.0 and Rhino 1.7.15-1.8.1
  - Fixed the name of the `RegExp#test` polyfill and its handling of the `dotAll` and `sticky` flags when `exec` is not callable
  - Fixed `RegExp#exec` throwing on a frozen regexp with the polyfilled `dotAll` flag
  - The `RegExp#exec` polyfill now reuses an already-installed compatible `core-js` implementation when multiple copies of `core-js` are loaded
  - Fixed the `String.prototype.{ replace, replaceAll }` polyfills with a replacement template calling a patched `RegExp.prototype.exec` and overwriting the legacy static `RegExp` properties, like `RegExp.lastMatch`
  - Fixed `RegExp.escape` turning into an accessor property when it is loaded before the `RegExp` constructor polyfill
  - Fixed `RegExp[@@species]` returning the previous `RegExp` constructor when two copies of `core-js` replace it in engines without native symbols
  - Fixed `RegExp#compile` handling of named capturing groups and the `s` and `y` flags when emulated, without reading public flags or losing native `y` in UC Browser. The `RegExp` constructor and `compile` now reject repeated emulated flags
  - Fixed the `RegExp#@@split` polyfill in legacy engines (species constructor, `exec` delegation, left context without native `y`, non-numeric `lastIndex`, and trailing substring in Rhino 1.8) and dropped its `sham` flag
  - Fixed `matchAll` losing named groups and ignoring `RegExp[@@species]` in Hermes, and `RegExp#toString` emitting literal line terminators in Rhino and IE8-
  - The `String.prototype.{ match, search }` polyfills now check that native methods throw a `TypeError` for a symbol argument. [Firefox 49-52](https://bugzilla.mozilla.org/show_bug.cgi?id=1317309) accepted the argument
  - Added workarounds for native string methods calling a `null` symbol method in V8 5.0-6.3 (`match`, `search`), V8 5.0-5.9 (`replace`, `split`), Firefox 49 (`search`, `replace`, `split`) and Safari 10-13 (`replace`)
  - Added a workaround for `String.prototype.replaceAll` with a `null` `@@replace` on a regexp. Safari 13.1 throws a `TypeError` and Rhino 1.7.15-1.8.1 ignores the override
  - Fixed the `String.prototype.{ replace, split }` polyfills treating a regexp with a disabled symbol method as a pattern in IE, EdgeHTML, V8 < 5.0, Firefox < 49, Safari < 10 and Rhino 1.8
  - Fixed the pure versions of `matchAll` and `replaceAll` using the regexp matcher when `@@matchAll` or `@@replace` is explicitly set to `null` or `undefined`
  - Added a workaround for `String.prototype.{ startsWith, endsWith, includes }` ignoring `@@match` on ordinary objects in Rhino 1.7.15-1.9.3
  - Added a workaround for `String.prototype.matchAll` ignoring `@@match` on ordinary objects in Rhino 1.8.0-1.8.1
  - Fixed the pure version of `String.prototype.replaceAll` treating regexps with `@@match` set to `false` as strings in engines without native `RegExp.prototype[@@replace]`, including IE, NodeJS < 6 and Rhino < 1.9
  - Replaced broken third-party `String.prototype.replaceAll` polyfills that [require a global regexp even with `@@match` set to `false`](https://github.com/es-shims/String.prototype.replaceAll/issues/14) or replace only the first literal match when `@@replace` is `null`
  - Added workarounds for `match`, `split`, `replace` and the global version of `replaceAll` splitting surrogate pairs after empty matches with the `u` flag in EdgeHTML / ChakraCore
  - Added workarounds for `replace` and `replaceAll` splitting surrogate pairs after empty `u` matches in [WebKit](https://github.com/WebKit/WebKit/pull/14123) before Safari 16.5 and in Bun before 0.7.1. Empty string replacements remain affected in Safari 16.5-17.6 and Bun 0.7.1-1.1.0
  - Fixed `String.prototype.{ match, replace }` hanging on empty matches with `gu` regexps when an older version of `core-js` was loaded first
  - Fixed `String.prototype.matchAll` repeating empty matches indefinitely when an older version of `core-js` was loaded first
  - Added a workaround for `String.prototype.replace` ignoring `lastIndex` on non-global sticky regular expressions in [Safari](https://bugs.webkit.org/show_bug.cgi?id=297193) and [Bun before 1.4.0](https://github.com/oven-sh/WebKit/pull/299)
  - Added a workaround for `RegExp.prototype[@@replace]` starting global sticky matches at `lastIndex` instead of 0 in [Rhino 1.9.1-1.9.3](https://github.com/mozilla/rhino/issues/2680)
  - Fixed the order of property reads and conversion of match lengths and captures in `RegExp.prototype[@@replace]` with a custom `exec`
  - Added workarounds for `RegExp.prototype[@@search]` treating [negative zero as positive zero](https://bugs.webkit.org/show_bug.cgi?id=173226) in `lastIndex`, [failing to throw on a read-only `lastIndex`](https://bugs.webkit.org/show_bug.cgi?id=288832) or writing to it unnecessarily in engines like [WebKit](https://bugs.webkit.org/show_bug.cgi?id=173227) and [Hermes](https://github.com/meta/hermes/blob/a16ff0731543/utils/testsuite/testsuite_skiplist.py#L816-L817) when it is already positive zero
  - Fixed `String.prototype.{ trimStart, trimLeft }` removing the Mongolian vowel separator (`U+180E`) in Safari 12.0, it's not a whitespace since ES2016
  - Added missed detection of native `String.fromCodePoint` in [Rhino](https://github.com/mozilla/rhino/issues/2630) that converts each argument to a number twice
  - Fixed an error in `String.prototype.repeat` of an empty string with a huge count in V8 ~ Chrome 41-48
  - Fixed `String.prototype.{ padStart, padEnd }` with huge lengths in V8 ~ Chrome 57-69: a wrong short string instead of an error in Chrome 57-63, an error with an empty filler in Chrome 64-69
  - Fixed an error in `String.prototype.{ padStart, padEnd }` polyfills on some huge lengths that do not exceed the maximum string length
  - The workaround for the [Safari 10.0 `String.prototype.{ padStart, padEnd }` bug](https://github.com/zloirock/core-js/issues/280) now also works in other browsers and WebView on iOS 10.0-10.2, and no longer replaces correct methods in Safari 10.1
  - `String.prototype.{ trim, trimStart, trimEnd, trimLeft, trimRight }`, `Number`, `parseInt`, `parseFloat` and `Number.{ parseInt, parseFloat }` polyfills no longer change legacy static properties of `RegExp`, like `RegExp.$1`
  - The `String.prototype.toWellFormed` polyfill now returns already well-formed strings directly, avoiding a temporary array
- `Number.prototype.{ toExponential, toFixed, toPrecision }` improvements and fixes:
  - **`Number.prototype.{ toExponential, toFixed, toPrecision }` polyfills accept up to 100 digits, [as required since ES2018](https://github.com/tc39/ecma262/pull/857)**, added detection of native methods limited to 20 / 21 digits. The `Number.prototype.toExponential` polyfill no longer throws on 21-100 fraction digits in FF86-, a regression since 3.20.0
  - Fixed `Number.prototype.toExponential` polyfill accuracy with decimals close to a rounding half, values next to powers of ten and big fraction digits - it generates exact digits now, for some decimals it's a regression since 3.49.0
  - Added missed detection of native `Number.prototype.toExponential` incorrectly rounding some decimals in Chakra-based Edge
  - The `Number.prototype.toPrecision` polyfill now generates exact digits instead of relying on the native method
  - Added detection of native `Number.prototype.toPrecision` bugs
    - Rounding exact integer ties to even in [FF86-](https://bugzilla.mozilla.org/show_bug.cgi?id=944846)
    - Incorrectly rounding some decimals in IE and Chakra-based Edge
    - Losing digits of numbers with leading zeros in [Rhino 1.8.1+](https://github.com/mozilla/rhino/issues/2586)
    - Checking the precision range before non-finite values in FF49- and [Safari 10-](https://bugs.webkit.org/show_bug.cgi?id=171197)
  - Added missed detection of native `Number.prototype.{ toExponential, toFixed, toPrecision }` returning garbage, throwing Java exceptions or hanging on subnormal numbers in Rhino 1.8.0-, the polyfills no longer rely on native methods there
- Fixed `Number`, `parseInt`, `parseFloat` and `Number.{ parseInt, parseFloat }` accepting the Mongolian vowel separator (`U+180E`) as a whitespace in old engines, it's not a whitespace since ES2016
- Fixed `Number`, `parseInt`, `parseFloat` and `Number.{ parseInt, parseFloat }` polyfills accepting `U+0085` as a whitespace in old engines
- Fixed the `Number` polyfill returning `NaN` for strings of one or two characters with `U+FEFF` in V8 ~ Chrome < 35
- `Math`
  - Added detection of imprecise native `Math.log2` on powers of two and `Math.log10` on powers of ten in [V8 ~ Chrome < 41](https://issues.chromium.org/issues/42206893), and of the `Math.log2` bug in [FF < 48](https://bugzilla.mozilla.org/show_bug.cgi?id=933257) and [Rhino < 1.9.2](https://github.com/mozilla/rhino/pull/2522). Both polyfills now return exact results on powers of their respective bases
  - Added missed detection of imprecise native `Math.atanh` in [V8 ~ Chrome < 53](https://issues.chromium.org/issues/42206569) and [Rhino < 1.9.2](https://github.com/mozilla/rhino/pull/2522) and `Math.log1p` in [V8 ~ Chrome < 39](https://issues.chromium.org/issues/42206797)
  - Added missed detection of imprecise native `Math.{ acosh, asinh, atanh, expm1, log1p }` in [FF < 48](https://bugzilla.mozilla.org/show_bug.cgi?id=933257)
  - Added missed detection of imprecise native `Math.{ cosh, sinh }` in V8 ~ Chrome < 53 and `Math.log10` in V8 ~ Chrome 41-43
  - Added missed detection of native `Math.tanh` returning `NaN` on big arguments and `0` on tiny ones in [V8 ~ Chrome < 48](https://issues.chromium.org/issues/41480547)
  - Improved accuracy of `Math.{ expm1, sinh, tanh }` polyfills with small arguments and of `Math.atanh` polyfill near `-1`
  - Added missed detection of native `Math.clz32` returning wrong results on some powers of two in [Rhino < 1.7.15](https://github.com/mozilla/rhino/pull/1430)
  - Added missed detection of native `Math.hypot` returning `Infinity` on big arguments and `0` on tiny ones in [Rhino < 1.9.2](https://github.com/mozilla/rhino/pull/2522)
  - Added missed detection of native `Math.f16round` returning wrong results on some subnormal numbers in [Rhino < 1.9.2](https://github.com/mozilla/rhino/pull/2522)
  - Improved accuracy of `Math.{ cosh, sinh }` polyfills with big arguments in V8 ~ Chrome < 39
  - Fixed the obsolete `Math.seededPRNG` rarely returning `1`, results should be less than `1`
  - `Math.sumPrecise` polyfill adds values on the fly instead of buffering the whole input, so it uses constant memory
- `JSON`
  - Added a workaround for [V8 returning incorrect property names from `JSON.parse` when keys contain escapes](https://issues.chromium.org/issues/521080746), also reported in [NodeJS #66916](https://github.com/nodejs/node/issues/66916). The workaround keeps native parsing when all property names can be written literally, preserving escapes in string values
  - Added a workaround for [`JSON.parse` passing a stale `context.source` to the reviver for a number that the reviver has replaced](https://issues.chromium.org/issues/367752279) in V8 ~ Chrome 114 - 130 and NodeJS 21 - 23
  - Added a workaround for [native raw JSON objects broken after garbage collection, up to a crash of the engine](https://bugs.webkit.org/show_bug.cgi?id=286154), in Bun 1.1.43 - 1.2.2
  - Fixed the `JSON.parse` polyfill changing property order of parsed objects in old WebKit when a duplicate key or a reviver updates a value
  - Fixed `JSON.parse` and `JSON.rawJSON` accepting malformed numbers in Hermes and ChakraCore
  - Fixed array index keys passed to `JSON.parse` revivers in Rhino
  - Added a workaround for Safari <= 5.1 ignoring duplicate `__proto__` keys and changes to their values by a `JSON.parse` reviver
  - Added a workaround for Chrome < 25 and NodeJS 0.10 passing the prototype instead of the value of an own `__proto__` property to a `JSON.parse` reviver
  - Fixed order of `JSON.parse` dependencies loading, a regression since 3.47.0
  - Restored native `JSON.parse` delegation without a callable reviver in engines without native symbols, while preserving symbol conversion and detecting native parsing of numbers with leading zeros in IE
  - Fixed `JSON.parse` polyfill accepting malformed object keys after commas, mishandling rejected reviver property updates, and exposing `context.source` after a zero changes sign
  - Fixed two regressions since 3.50.0 in `JSON.stringify` with an array replacer. The `__proto__` key is no longer lost in [FF < 39](https://bugzilla.mozilla.org/show_bug.cgi?id=837630) and Safari <= 5.1, and polyfilled symbols are no longer serialized as objects, [#1573](https://github.com/zloirock/core-js/pull/1573)
  - Fixed `JSON.stringify` with an array replacer and proxies. The length of a proxied replacer array is converted to an integer. When serializing a proxied array, its last element's `toJSON` can now revoke the proxy without causing an error
  - Fixed `JSON.stringify` polyfill with a `space` containing quotes or lone surrogates - it no longer throws or corrupts keys in case of raw JSON values or an array replacer with integer-like keys, lone surrogates are no longer escaped in engines without well-formed `JSON.stringify`
  - Fixed `JSON.stringify` polyfill returning a string instead of `undefined` in IE8 for values serialized to `undefined`, for `undefined` and symbols without an array or function replacer it's a regression since 3.47.0
- Fixed the `Function#name` polyfill returning an empty string when a comment before the name ends with `U+2028` or `U+2029`
- Fixed the name of `Date.prototype.toUTCString` when polyfilling `Date.prototype.toGMTString`
- Stopped polyfilled error constructors from formatting `stack` eagerly in V8, which could trigger `Error.prepareStackTrace` during construction or cause infinite recursion in old V8 versions
- Stopped replacing the native `Promise` in [Deno < 1.24](https://github.com/denoland/deno/pull/15211) solely for `unhandledrejection` support, fixing broken Web Streams and timers; this emulation remains available in the pure version
- Added detection of [native `Set.prototype.difference` iterating the receiver instead of its copy in the `has` branch in V8 ~ Chrome < 131](https://issues.chromium.org/issues/364871808)
- Added detection of [native `Set.prototype.{ difference, intersection, isDisjointFrom, isSubsetOf, isSupersetOf }` mishandling set-like objects with a finite size of `2 ** 31` or more in V8 ~ Chrome < 130](https://issues.chromium.org/issues/365705851)
- Added detection of native `Set.prototype.{ difference, isDisjointFrom, isSupersetOf, symmetricDifference }` accepting a primitive result of `next` of the iterator from `keys` of a set-like object in [WebKit ~ Safari 26.2 - 26.6 and Bun 1.2.23 - 1.3.11](https://bugs.webkit.org/show_bug.cgi?id=309961), and of native `Set` methods passing an argument to `keys` of a set-like object in [WebKit ~ Safari < 18.4 and Bun < 1.1.31](https://bugs.webkit.org/show_bug.cgi?id=280952)
- Fixed the integrity level of frozen and sealed `WeakMap` keys in Chakra-based Edge: the workaround for the native `WeakMap.prototype.set` bug restored it only for arrays
- Fixed losing non-extensible keys of a non-extensible `WeakMap` in IE11
- Improved performance of `Map` and `Set` polyfills with non-extensible keys that `core-js` has not marked, for example, frozen by the native `Object.freeze` in the pure version or before loading `core-js`: operations with such keys no longer iterate over all entries
- `core-js-pure`
  - Fixed subclassing some wrapped native constructors in the pure version, [#1585](https://github.com/zloirock/core-js/issues/1585)
  - Fixed writable `.prototype` properties of polyfilled constructors and constructor wrappers in the pure version without modifying native constructors
  - Fixed ignored `nonWritable` / `nonConfigurable` property attributes in the pure version, including `DisposableStack` / `AsyncDisposableStack` tags and numeric constants
  - Fixed the pure version marking the native `Error.isError` as `.sham`
  - Fixed a misleading error message of `Map`, `Set`, `WeakMap` and `WeakSet` methods called on `null` in the pure version
- Polyfill internals
  - *Fixed loading of `core-js` switching built-ins to the slow dictionary mode in V8: `Number.prototype`, `Boolean.prototype`, `Array.prototype[@@unscopables]` and objects with replaced native methods, like `Object` and `Array` in modern versions*
  - Stopped the internal `ToString` operation from reading `Symbol.toStringTag` and rejecting ordinary objects with `Symbol.toStringTag === 'Symbol'`, and fixed `Object(Symbol())` conversion in ChakraCore
  - Fixed some `Array` and `String` polyfills throwing a Java exception instead of a `TypeError` on an `undefined` receiver in Rhino 1.7.13
  - Removed a redundant `Function.prototype.call` layer in internal `uncurryThis`, avoiding local-variable corruption in the Rhino 1.8 interpreter (such as broken `$<name>` substitutions in `String.prototype.replace`)
  - Improve `IsConstructor` checks on proxies, including revoked proxies, without reading their properties
  - Added a workaround for webpack 4 property getters that prevented browser bundles containing the NodeJS `MessageChannel` fallback from loading in IE8-
  - Fixed loading of `core-js` with [`node --disable-proto=throw`](https://nodejs.org/api/cli.html#--disable-protomode)
  - Fixed loading of `core-js` in contexts with `navigator` of Bun, but without the global `Bun` object, and `setImmediate`, `queueMicrotask` and `Promise` polyfills in contexts with `navigator` of NodeJS, but without the global `process` object, like a `vm` context, a regression since 3.38.0
  - Fixed loading of `core-js` when a polyfilled property already contains `null` or a value of an incompatible type
  - Fixed some polyfills depending on global `TypeError`, `isFinite`, `parseInt`, `String` or `Object` replaced after loading `core-js`
  - Fixed `Symbol`, typed array and weak collection polyfills depending on `Array.prototype.concat` or `Array.prototype.push` replaced after loading `core-js`
  - Fixed detections of native `URL`, `URLSearchParams` and `String.prototype.at` replacing correct natives in scripts decoded in a legacy encoding, like a classic script without `charset`: their non-ASCII characters are now escape sequences
  - Improved handling of the [falsy callable `document.all`](https://tc39.es/ecma262/#sec-IsHTMLDDA-internal-slot)
  - Stopped detecting Ladybird as V8 or WebKit from its user agent string, keeping native `Array.fromAsync` and real feature detections there
  - Stopped detecting Bun as V8 from the V8 version it reports for compatibility with NodeJS, running real feature detections there
  - Avoided invalidating V8 protectors when loading `core-js` in Cloudflare Workers and reduced protector invalidations in Google Apps Script
  - Applied the workarounds for V8 bugs in `Array.fromAsync` and `Array.prototype.toSorted` in Cloudflare Workers and Google Apps Script
  - Used the native `queueMicrotask` in Cloudflare Workers, browser workers and React Native's New Architecture to preserve microtask order and report exceptions correctly
  - Fixed the `Promise` fallback for `queueMicrotask` reporting callback errors as unhandled rejections when `setTimeout` is available
  - Fixed `queueMicrotask(document.all)` stalling the polyfilled microtask queue
  - Fixed the `useNative` option in `core-js/configurator` preventing installation of missing `Promise`, `Map`, `Set`, `WeakMap` and `WeakSet` constructors
  - Fixed replacement of built-in methods like `Array.prototype.push` making them enumerable in IE8-
- Entries fixes:
  - Included `%TypedArray%.prototype.join` in the `typed-array/to-string` entry so that it returns the elements on engines without native typed array `join`
  - Fixed cases where bundlers using `sideEffects` metadata dropped required polyfills or retained unused entries
  - Added missed `Map` to `/actual/array/` namespace entries dependencies, a regression since 3.29.1
  - Fixed order of dependencies loading in some entries, for `/array/from-async` and `/array/` namespace entries it's a regression since 3.43.0
  - Added missed `Array[@@species]`, `Object.prototype.toString`, iterators and other dependencies to some entries
  - Fixed `ArrayBuffer` and `DataView` dependencies of some entries, for `/array-buffer/constructor` entries it's a regression since 3.36.0
  - Added missing `Iterator.prototype[Symbol.dispose]` dependencies to iterator factory entries, and `Iterator.prototype.toAsync` dependencies to `full/iterator/{ concat, zip, zip-keyed, range }`
  - Added the missing `AsyncIterator.prototype[Symbol.asyncDispose]` dependency to `AsyncIterator.from` entries and retained the `Promise` dependency when bundling the standalone `core-js-pure/actual/async-iterator` namespace
  - Added `JSON.parse` to the `JSON.rawJSON` entries for input validation with the corrected parser and restored their `JSON.stringify` dependency to fix a regression introduced in 3.47.0
  - Added missed `Date.prototype.toISOString` to `Date.prototype.toJSON` and `JSON.stringify` entries dependencies, for `JSON.stringify` entries it's a regression since 3.36.0
  - Added missed `String.prototype.{ isWellFormed, toWellFormed }` to `/string/virtual/` and `Number.prototype.clamp` to `/full/number/virtual/` namespace entries
  - Fixed `/full/instance/clamp` entry, it checked `String.prototype` instead of `Number.prototype`
  - Fixed `trimStart` and `trimEnd` entries exporting the legacy `trimLeft` and `trimRight` methods
  - Fixed `/error/to-string`, `/function/has-instance` and `/dom-collections/for-each` entry exports to accept the receiver as the first argument
  - Fixed `/object/create` entry exports missing the `.sham` flag in engines without property descriptors (IE8-)
  - Fixed an error on loading `/object/set-prototype-of` and `/reflect/set-prototype-of` entries in IE10-
  - Removed unneeded dependencies and workarounds from some entries
- `core-js-compat` and `core-js-builder`
  - Fixed Electron targets being dropped by `esmodules: 'intersect'` and included Electron 2.0 in the `esmodules: true` targets
  - Fixed missing polyfills and rejected exact versions for mobile `browserslist` targets
  - Fixed case-sensitive engine names in `targets.browsers` objects. Names like `Chrome` were silently ignored even though top-level `targets` keys are case-insensitive
  - Added missing `and_chr`, `and_ff`, `ie_mob`, `ios_saf` and `op_mob` target aliases to the TypeScript definitions of both packages
  - Fixed `core-js-compat` and `core-js-builder` types requiring `esModuleInterop` in TypeScript < 6: without it, they failed with TS1259 or silently became `any`, even with `import compat = require('core-js-compat')`
  - Fixed handling of Safari Technology Preview and `latest` targets. Invalid non-numeric target versions now throw a `RangeError` naming the engine and value
  - Empty target sets now behave like omitted targets instead of selecting no polyfills
  - Fixed numeric `0` as the `node` target being ignored
  - Fixed `exclude` treating stable `es.*` modules and their legacy `esnext.*` aliases inconsistently. Excluding either name now excludes both
  - Fixed `exclude: null` throwing in `core-js-compat` and `core-js-builder`, and `format: null`, `summary: null`, `summary.comment: null` and `summary.console: null` throwing in `core-js-builder`; they now behave like omitted options
  - Fixed an empty string in `exclude` excluding all modules. An empty string is now rejected as an invalid module name or pattern, also in `modules` arrays
  - Fixed an empty `version` string in `core-js-compat` selecting the modules of the latest `core-js` version; any `version` except `null` and `undefined` is now validated like in `getModulesListForTargetVersion`
  - Fixed missing `String.prototype.{ isWellFormed, toWellFormed }` polyfills for `/{ actual, full }/instance/{ is-well-formed, to-well-formed }` entries in `core-js-compat` with `version` from 3.26 to 3.30, a regression since 3.31.0
  - Fixed loading and target parsing of `core-js-compat` on NodeJS 6.4
  - `core-js-builder` now builds bundles in memory without creating a temporary file
  - Fixed `core-js-builder` generating broken bundles when the installation path of `core-js` contains `!`
  - Fixed the minified `core-js-bundle` on pages in a legacy encoding: non-ASCII characters in its code are now escaped, so the classic script without `charset` no longer replaces correct native `String.prototype.{ trim, trimStart, trimEnd }`, `parseInt`, `parseFloat`, `RegExp.escape`, `URL` and `URLSearchParams` with polyfills broken by the decoding
  - Fixed the source map of the minified `core-js-bundle` pointing to a nonexistent source instead of `index.js` of the package, a regression since 3.9.0
  - Fixed the reported size of bundles containing non-ASCII characters in `core-js-builder` and `bundle-package`; the `core-js-builder` summary comment no longer labels the bundle size `w/o comments`, since it counts the comments of the bundled code
- Compat data improvements:
  - **Added [Cloudflare Workers](https://developers.cloudflare.com/workers/) compat data** and the `cloudflare` target in `core-js-compat` / `core-js-builder` (including `esmodules`)
  - **Added [Google Apps Script](https://developers.google.com/apps-script/guides/v8-runtime) compat data** and the `gas` target in `core-js-compat` / `core-js-builder` for the V8 runtime
  - **Added [Ladybird](https://ladybird.org/) 2026.47.7+ compat data**, allowed `ladybird` target in `core-js-compat` / `core-js-builder` (including `esmodules`)
  - **Added [Safari 27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) compat data**:
    - Shipped [Explicit Resource Management](https://github.com/tc39/proposal-explicit-resource-management) features
    - Shipped [`Iterator.{ zip, zipKeyed }`](https://github.com/tc39/proposal-joint-iteration)
    - Shipped [`Iterator.prototype.{ chunks, windows }`](https://github.com/tc39/proposal-iterator-chunking)
    - Shipped [`Iterator.prototype.includes`](https://github.com/tc39/proposal-iterator-includes)
    - Shipped [`Iterator.prototype.join`](https://github.com/tc39/proposal-iterator-join)
    - Fixed [`RegExp.escape`](https://bugs.webkit.org/show_bug.cgi?id=323642) truncating supplementary code points to 16 bits
    - Fixed `Error.isError`
    - Added `DOMException#stack`
  - **`Promise.try` marked as properly supported from the following versions after the switch to `PromiseResolve` semantics in [tc39/ecma262#3883](https://github.com/tc39/ecma262/pull/3883)**:
    - [V8 ~ Chrome 154](https://github.com/v8/v8/commit/5b5d90c5082ed1e6cf293d3008a33b81aae8cfbb)
    - [FF156](https://bugzilla.mozilla.org/show_bug.cgi?id=2062293)
    - Safari 27.3
    - [Bun 1.4.1](https://bun.com/blog/bun-v1.4.1#upgraded-javascriptcore)
  - **`URL` and `URLSearchParams` marked as properly supported from the following versions**:
    - [Bun 1.0.4](https://github.com/oven-sh/bun/pull/5825), where `blob:` URLs inherit the origin of the inner HTTP or HTTPS URL. Bun 0.1.x keeps its native constructors because replacing them can break loading or file access
    - Chrome 130 and Firefox 133, where non-special URLs like `foo://example.org/` expose the host
    - [Safari 15.4 and iOS 15.4](https://bugs.webkit.org/show_bug.cgi?id=232034) reject forbidden host code points
    - NodeJS 21.7 fixes parsing of IPv4 hosts containing percent-encoded digits. Builds targeting NodeJS 18.20.x or 20.12 and later in the 20.x line include the modules but keep the native implementations, including `URL.canParse`
    - Deno 1.44 preserves the `__proto__` record key in `URLSearchParams` with the polyfilled `Object.prototype.__proto__` setter
  - Other web APIs
    - `URL.canParse` marked as properly supported from Chrome 130, FF133, NodeJS 21.7 and Deno 1.44 because it shares the `URL` constructor checks. Deno 1.33-1.37.1 also defined it as non-enumerable
    - `URL.parse` marked as properly supported from Chrome 130 and FF133 because it shares the `URL` constructor checks, and from [NodeJS 22.5](https://github.com/nodejs/node/pull/53720) because earlier versions made it non-enumerable. No longer marked as supported in [Deno](https://github.com/denoland/deno/issues/37104) because it throws when called without a receiver
    - `URL.prototype.toJSON` marked as properly supported from Deno 1.2 instead of 1.0, Safari 14.0.1 instead of 14.0 and iOS 14.3 instead of 14.0. Earlier `URL` constructors mishandle hostname and fragment encoding in Deno or [throw on `new URL(url, undefined)`](https://bugs.webkit.org/show_bug.cgi?id=215734) in WebKit
    - `atob` marked as properly supported from Deno 1.17.3 (missing argument count check), NodeJS 18.11 instead of 18.0 (invalid padding accepted) and Safari 14.0 instead of 10.1 (vertical tabs ignored). No longer marked as supported in Hermes / React Native because invalid input throws the wrong exception
    - `btoa` marked as properly supported from Deno 1.11 because earlier versions do not check the argument count
    - Updated `atob` / `btoa` compat checks for arity, basic encoding and decoding, `btoa(null)` and the error thrown by `atob()` without arguments
    - `atob` / `btoa` marked as properly supported from Bun 0.5.9 instead of 0.1.1 because earlier versions throw the wrong exception for invalid input
    - `queueMicrotask` marked as properly supported from [Deno 1.24.3](https://github.com/denoland/deno/blob/v1.24.3/core/01_core.js#L213) instead of 1.0 because of incorrect arity
    - Marked `self` as unsupported in Bun and Deno because the getter accepts invalid receivers
    - `self` marked as properly supported from Edge 87: unlike Chrome 86, Edge 86 has it as a data property
  - `Array` methods
    - `Array.from` and `%TypedArray%.from` marked as properly supported from Safari 15.0 because Safari 14 accepts primitive iterator results after warmup
    - `Array.fromAsync` no longer marked as supported in [V8](https://issues.chromium.org/issues/511947515) because it closes the iterator on step errors, or in [Firefox](https://bugzilla.mozilla.org/show_bug.cgi?id=2088041) and [Safari](https://bugs.webkit.org/show_bug.cgi?id=326074) because they read `next` after calling the result constructor. Firefox can also [lose the original error during cleanup](https://bugzilla.mozilla.org/show_bug.cgi?id=2078778). The same `next` lookup bug raised the Bun minimum from 1.1.2 to 1.4.4
    - `Array.isArray` marked as supported from Safari 4.1 instead of 4.0 and iOS 4.0 instead of 3.0 because Safari 4.0.5 and iOS 3.2 lack the method
    - `Array.prototype.{ at, findLast, findLastIndex, toReversed, toSpliced }` no longer marked as supported in Hermes / React Native, and `Array.prototype.at` marked as properly supported from Rhino 1.8.0 instead of 1.7.15, because of missing `Array.prototype[@@unscopables]` entries
    - `Array.prototype.concat` marked as properly supported from Chrome 62 instead of Chrome 51 because V8 skipped setting `length` on species results, losing trailing holes
    - `Array.prototype.fill` marked as properly supported from Chrome 48 instead of Chrome 45 because earlier versions read array-like lengths without `ToLength`
    - `Array.prototype.flat` marked as properly supported from Rhino 1.9.0, where it honors `@@species`. `Array.prototype.flatMap` is no longer marked as supported in Rhino because it keeps holes in arrays returned by the callback. Neither method honors `@@species` in Hermes / React Native, so both are now marked as unsupported there
    - Updated `Array.prototype.{ indexOf, lastIndexOf }` compat data
      - FF50 instead of FF47, Edge 15 for `indexOf` and Edge 13 for `lastIndexOf` instead of Edge 12, and no support in IE because earlier implementations truncate array-like lengths to 32 bits
      - Hermes 0.9 instead of 0.1 and no support in Rhino because both methods convert `fromIndex` on empty arrays
      - Safari / iOS 14.0 instead of Safari 7.1 / iOS 8.0 because both methods truncate array-like lengths and `indexOf` converts `fromIndex` on empty arrays
    - `Array.prototype.reverse` marked as properly supported from [Safari 12.0.1](https://bugs.webkit.org/show_bug.cgi?id=188794) and iOS 12.1, which fixed `reverse` mutating other copies of the same array literal. The previous minimums were Safari 12.0.2 and iOS 12.2
    - Updated `Array.prototype.slice` compat data
      - [Chrome and Edge 83](https://issues.chromium.org/issues/42200281) instead of Chrome 51 and Edge 13 because V8 passed `-0` to the species constructor and EdgeHTML skipped setting `length` on empty species results
      - [Firefox 55](https://bugzilla.mozilla.org/show_bug.cgi?id=924058) instead of 48 and [Safari / iOS 14.0](https://bugs.webkit.org/show_bug.cgi?id=211205) instead of 10.0 because earlier versions truncated array-like lengths to 32 bits
      - No longer marked as supported in Rhino because it passes zero to the species constructor regardless of the slice length
    - `Array.prototype.sort` marked as properly supported from Firefox 52 instead of 4 and Ladybird 2026.48.0, and no longer marked as supported in Hermes / React Native and Rhino because affected implementations can read index `0` even when `length` is `1`
    - Marked native `Array.prototype.splice` as unsupported in [V8-based engines](https://issues.chromium.org/issues/42210878#comment18) and EdgeHTML, and as supported from [Firefox 55](https://bugzilla.mozilla.org/show_bug.cgi?id=924058) and [Safari / iOS 14.0](https://bugs.webkit.org/show_bug.cgi?id=211205). These cutoffs account for incorrect length checks near `2 ** 53 - 1`, including rounding in V8 that can reject a valid replacement
    - Marked native `Array.prototype.toSorted` as unsupported in [V8-based engines](https://issues.chromium.org/issues/572892457) because of `SetProperty` invoking inherited setters on single-element results
    - Marked native `Array.prototype.toSpliced` as unsupported in [V8-based engines](https://issues.chromium.org/issues/587994321) because rounding near `2 ** 53 - 1` can change the result length or the copied elements. Marked as properly supported from [Safari / iOS 27.3](https://bugs.webkit.org/show_bug.cgi?id=320830) instead of 16.0 and Bun 1.4.3 instead of 0.1.1 because earlier versions throw `TypeError` instead of `RangeError` when the result length equals that limit
    - `Array.prototype.unshift` marked as properly supported from FF55 instead of FF23 and no longer marked as supported in IE because both mishandle array-like lengths above `2 ** 32 - 1`. IE also moves elements when called without arguments. The minimum is now Edge 16 based on ChakraCore's length handling instead of Edge 12 inherited from IE
  - Buffers, `DataView` and typed arrays
    - `ArrayBuffer` marked as properly supported from Chrome 51, Edge 15, FF51 and NodeJS 6.5 instead of Chrome 28, Edge 14, FF44 and NodeJS 0.11.1 because of missing `ArrayBuffer[@@species]` or `ArrayBuffer.prototype[@@toStringTag]`, and no longer marked as supported in Hermes / React Native and Rhino because of missing `ArrayBuffer[@@species]`
    - `ArrayBuffer.prototype.slice` marked as properly supported from Chrome 52 and Safari 14.1 instead of Chrome 31 and Safari 12.1 because earlier versions return an empty buffer instead of throwing on detached input, and no longer marked as supported in Rhino because it mishandles negative fractional indices
    - `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` marked as properly supported from NodeJS 22.4 and Deno 1.44 because allocation failure can crash the engine
    - Updated `DataView` compat data
      - Chrome 69 instead of 26, NodeJS 11.0 instead of 0.11.0, FF65 instead of FF15, Safari 14.1 instead of 7.1, iOS 14.5 instead of 8.0 and Hermes 0.3 instead of 0.1 because earlier versions report the wrong `DataView.length`
      - Edge 79 instead of 12 because EdgeHTML rejects calls to getters and setters with omitted arguments
      - Rhino 1.9.0 instead of 1.7.13 and no support in IE because of missing `DataView.prototype[@@toStringTag]`
    - `%TypedArray%.prototype.fill` marked as properly supported from Chrome 59 because Chrome 58 converts the value once per element ([V8 fix](https://github.com/v8/v8/commit/2b1b32253bd4f0d6d97ae6c804d8e66eb1bfd07b))
    - `%TypedArray%.prototype.includes` no longer marked as supported in Hermes / React Native because it skips `fromIndex` conversion for non-numeric search values
    - Updated `%TypedArray%.prototype.{ indexOf, lastIndexOf }` compat data
      - [Chrome 59](https://github.com/v8/v8/blob/5.9.211.38/src/builtins/builtins-typedarray.cc#L272-L335), NodeJS 8.3 and no support in Hermes / React Native because both methods skip `fromIndex` conversion for non-numeric search values in affected versions
      - [Safari / iOS 14.0](https://bugs.webkit.org/show_bug.cgi?id=213715) because earlier versions convert `fromIndex` on empty typed arrays and throw when called without arguments
      - [Firefox 47](https://bugzilla.mozilla.org/show_bug.cgi?id=1242043) for `indexOf` because it could return `-0` and [Firefox 53](https://bugzilla.mozilla.org/show_bug.cgi?id=1317311) for `lastIndexOf` because it treated an explicit `undefined` as an omitted `fromIndex`
    - `%TypedArray%.prototype.set` no longer marked as supported in V8-based engines, Safari / iOS and Bun because copying between overlapping views of shared memory can corrupt data
    - `%TypedArray%.prototype.{ sort, toSorted }` marked as properly supported from Deno 2.2.5 because earlier versions sort `Float16Array` elements by their bit patterns when no comparator is supplied
    - `Uint8Array.prototype.{ toBase64, toHex }` marked as properly supported from Chrome 144 instead of 140 because of failures on views of resizable buffers
    - `Uint8Array.prototype.setFromBase64` no longer marked as supported in V8-based engines, Safari / iOS and Bun because it reads past the last chunk that fits. V8 also omits trailing whitespace from `read` when the target still has room
  - `Number` and `Math`
    - `Number.prototype.{ toExponential, toFixed, toPrecision }`
      - All three methods are marked as properly supported from [V8 ~ Chrome 62](https://github.com/v8/v8/blob/6.2-lkgr/src/builtins/builtins-number.cc), [Safari 13.1](https://bugs.webkit.org/show_bug.cgi?id=199163) and Hermes 0.1.1, where they accept up to 100 digits
      - `toPrecision` is marked as properly supported from FF87 because earlier versions round exact integer ties incorrectly
      - `toExponential` and `toFixed` are marked as properly supported from Rhino 1.8.1 because earlier versions mishandle subnormal numbers
      - `toExponential` is no longer marked as supported in Edge 18 because it rounds some decimals incorrectly
      - `toPrecision` is no longer marked as supported in IE and EdgeHTML because of incorrect decimal rounding, or in Rhino because it mishandles subnormal numbers or [loses digits after leading zeros](https://github.com/mozilla/rhino/issues/2586)
    - `Number`, `parseInt`, `parseFloat` and `Number.{ parseInt, parseFloat }` marked as properly supported from Chrome 59, FF52, Safari 12.1 and Rhino 1.8.0, `Number` - from Edge 15, `parseInt` and `parseFloat` no longer marked as supported in IE because older parsers treat `U+180E` as whitespace
    - `Math.log2` marked as properly supported from Chrome 41, FF48 and Rhino 1.9.2 because earlier versions lose precision on powers of two
    - `Math.log10` marked as properly supported from Chrome 44 instead of 38 because Chrome < 41 loses precision on powers of ten and Chrome 41-43 returns `0` for `Math.log10(0.9999999999999999)`
    - `Math.{ acosh, asinh }` marked as supported from [Rhino 1.9.2](https://github.com/mozilla/rhino/releases/tag/Rhino1_9_2_Release)
    - In Rhino, `Math.f16round` is marked as properly supported from 1.9.2 instead of 1.9.0 because of incorrect results for subnormals, `Math.hypot` from 1.9.2 instead of 1.7.13 because of overflow and underflow, and `Math.clz32` from 1.7.15 instead of 1.7.13 because it miscounts leading zeros on some powers of two
    - `Math.cbrt` marked as properly supported from Bun 1.2.6 because earlier glibc builds return `3.0000000000000004` for `Math.cbrt(27)`
    - `Math.tanh` marked as properly supported from Chrome 48 because earlier versions return `NaN` for large arguments and `0` for tiny ones
    - `Math.{ cosh, sinh }` marked as properly supported from Chrome 53, `Math.atanh` - from Chrome 53 and Rhino 1.9.2, `Math.log1p` - from Chrome 39, `Math.{ acosh, asinh, atanh, expm1, log1p }` - from FF48 because earlier versions lose precision
    - `Math.sumPrecise` marked as properly supported from [V8 ~ Chrome 158](https://github.com/v8/v8/commit/b8851805ce36c5db7c2be14d94bef42b8baf5dbf) where the bug with modified prototypes of array iterators was fixed
  - Other ECMAScript built-ins
    - `Error.prototype.toString` marked as supported from Safari 7.1 and iOS 8.0 instead of Safari 8.0 and iOS 9.0
    - `Function.prototype.bind` marked as supported from Safari 5.1.4 instead of 5.1 and iOS 6.0 instead of 5.0 because Safari 5.1-5.1.3 and iOS 5 lack the method
    - `JSON.parse` marked as properly supported from [V8 ~ Chrome 156](https://github.com/v8/v8/commit/93cd21e8254b65c15ff131b2dcadf19beadb559d) and NodeJS 26.12.1 because parsing escaped keys can produce incorrect property names. NodeJS 24.22.1 has the fix too, but builds targeting it still include the module and keep the native parser
    - `Iterator.concat` no longer marked as supported in V8-based engines because it closes the inner iterator when `next` or a getter on the result throws
    - `Iterator.prototype.drop` marked as properly supported from Bun 1.4.0 instead of 1.3.15. Bun shipped the [safe integer check for `limit`](https://github.com/tc39/ecma262/pull/3776) in 1.4.0 and never released 1.3.15, so this correction does not change builds for released Bun versions
    - `Object.{ assign, entries, values }` no longer marked as supported in Hermes / React Native and Rhino because they skip properties that become enumerable during iteration
    - `Object.getOwnPropertyDescriptor`, `Object.hasOwn` and `Object.prototype.{ __defineGetter__, __defineSetter__ }` no longer marked as supported in Rhino
    - `Object.prototype.__lookupSetter__` marked as properly supported from Safari and iOS 9.0 instead of Safari 7.1 and iOS 8.0 because the native method exposes internal setters of the `Symbol` polyfill
    - `Object.freeze` and `Object.isFrozen` marked as properly supported from Chrome 154 instead of 44, Edge 154 instead of 13 and NodeJS 27.0 instead of 3.0. [V8 in Chrome 61-153](https://issues.chromium.org/issues/541491578) can leave sealed arrays and functions writable and report them as frozen. The single minimum for Edge means builds targeting EdgeHTML also include these modules
    - `Object.isSealed` marked as properly supported from Chrome 47 instead of 44 and NodeJS 6.0 instead of 3.0 because earlier versions ignore own symbol properties
    - `Object.isFrozen` and `Object.isSealed` marked as properly supported from Rhino 1.7.14 instead of 1.7.13 because earlier versions ignore own symbol properties
    - `Object.fromEntries` no longer marked as supported in V8-based engines and Rhino because it closes the iterator when an iterator step throws
    - `Array.from`, `WeakMap` and `WeakSet` no longer marked as supported in Rhino because they close the iterator when an iterator step throws
    - `Map`, `Set`, `WeakMap` and `WeakSet` marked as properly supported from Chrome 65 instead of 51, Firefox 60 instead of 53 and Safari 11 instead of 10. `Map`, `Set` and `WeakSet` are no longer marked as supported in EdgeHTML. Affected constructors read the iterator's `next` method on every step instead of once
    - Typed array constructors and `%TypedArray%.{ from, of }` marked as properly supported from Chrome 65 instead of 54 and Firefox 60 instead of 55, and no longer marked as supported in EdgeHTML. The constructors and `from` read `next` on every step. `core-js` replaces `of` along with the constructors
    - `Array.from` marked as properly supported from Chrome 66 instead of 51 and Firefox 77 instead of 53 because a non-callable iterator `return` can mask a callback error. No longer marked as supported in EdgeHTML because it reads `next` on every step
    - `Reflect.construct` marked as properly supported from FF45 instead of FF44 because FF44 ignores `newTarget.prototype` for built-in constructors
    - `Reflect.has` no longer marked as supported in Rhino because it misses indexed properties
    - `Symbol.dispose`, `Symbol.asyncDispose` and `Iterator.prototype[@@dispose]` marked as [shipped in FF141](https://bugzilla.mozilla.org/show_bug.cgi?id=1967744) instead of FF135 - before that, they were available only in Nightly
    - `Function.prototype[@@hasInstance]` marked as supported from Chrome 50 instead of 51
    - `Promise`, its original methods, `finally` and `allSettled` marked as supported from Deno 1.0 instead of 1.24. Replacing the native `Promise` for `unhandledrejection` support broke Web Streams and timers
    - `Map` and `Set` no longer marked as supported in Hermes / React Native because of missing `@@species`
    - `Set.prototype.union` marked as properly supported from [V8 ~ Chrome 133](https://issues.chromium.org/issues/352690887) where it gets the iterator record of a set-like object before cloning `this`
    - `Set.prototype.difference` marked as properly supported from Chrome 131 and NodeJS 24.0 instead of Chrome 128 and NodeJS 22.10 because the `has` branch iterated the receiver instead of its copy
    - `Set.prototype.{ intersection, isDisjointFrom, isSubsetOf, isSupersetOf }` marked as properly supported from Chrome 130 and NodeJS 24.0 instead of Chrome 128 and NodeJS 22.10 because earlier versions mishandle set-like objects with finite sizes of `2 ** 31` or more
    - `Set.prototype.{ difference, isDisjointFrom, isSupersetOf, symmetricDifference }` marked as properly supported from iOS 27.0 because earlier versions [accepted primitive results from `keys().next()`](https://bugs.webkit.org/show_bug.cgi?id=309961) on set-like objects. For the same reason, `Set.prototype.symmetricDifference` is marked as properly supported from Safari 27.0 and Bun 1.3.12
    - `Set.prototype.intersection` marked as properly supported from iOS 18.4 because earlier versions [passed an argument to `keys`](https://bugs.webkit.org/show_bug.cgi?id=280952) on set-like objects
    - `Set.prototype.{ difference, intersection, isDisjointFrom, isSubsetOf, isSupersetOf }` no longer marked as supported in Safari on macOS and Bun because x86_64 builds can treat a set-like object's size of `2 ** 32` as zero. [Fixed in WebKit](https://commits.webkit.org/329166@main)
    - `RegExp` constructor marked as properly supported from Chrome 83 instead of 64, Edge 83 instead of 79 and NodeJS 14.5 instead of 10.0 because [V8 left literal line terminators after backslashes in `RegExp#source`](https://github.com/v8/v8/commit/eea168f8afd94955dc306143e0e1d680a96b050d)
    - `RegExp.prototype.test` marked as properly supported from Chrome 62, FF78 and Safari 11.1 because a non-callable `exec` bypasses the `dotAll` polyfill in native `test`
    - `RegExp.prototype.toString` marked as properly supported from Chrome 51 instead of 50 and NodeJS 6.5 instead of 6.0 because V8 5.0 ignores the public `source` and `flags` properties on regexps. No longer marked as supported in Rhino because it emits literal line terminators
    - `String.prototype[@@iterator]` marked as properly supported from Chrome 49, Edge 15, FF51 and Safari 10.0 instead of Chrome 41, Edge 13, FF36 and Safari 9.0 because of missing `%StringIteratorPrototype%[@@toStringTag]`
    - `String.prototype.{ trimStart, trimLeft }` marked as properly supported from Safari 12.1 instead of 12.0 because Safari 12.0 strips `U+180E` as whitespace
    - `String.prototype.{ padStart, padEnd }` marked as properly supported from Chrome 70 instead of 57 because huge target lengths can produce short strings or throw with an empty filler, and from Safari 10.1 instead of 11.0 because the [Safari 10.0 workaround](https://github.com/zloirock/core-js/issues/280) no longer applies to 10.1
    - `String.prototype.repeat` marked as properly supported from Chrome 49 instead of 41 because repeating an empty string with a huge count could throw
    - `String.prototype.{ match, search }` marked as properly supported from Chrome 64 instead of 51 and NodeJS 10.0 instead of 6.5 because earlier versions try to call `null` values of `@@match` and `@@search`
    - `String.prototype.matchAll` no longer marked as supported in Hermes / React Native because it loses named groups and ignores `RegExp[@@species]`
    - `String.prototype.replace` marked as properly supported from Bun 1.4.0 instead of 0.1.1 and no longer marked as supported in Safari and iOS because affected versions ignore `lastIndex` on non-global sticky regexps
    - `String.prototype.replaceAll` marked as properly supported from Safari 16.5 instead of 13.1, iOS 16.5 instead of 13.4 and Bun 0.7.1 instead of 0.1.1 because [empty `u` matches could split surrogate pairs](https://github.com/WebKit/WebKit/pull/14123) with non-empty string or functional replacements. The fix for empty string replacements shipped later
    - `String.prototype.search` marked as properly supported from Safari and iOS 26.0 and Bun 1.2.18 because earlier versions fail to throw on a read-only `lastIndex` of `-0`. No longer marked as supported in Hermes / React Native because it writes `lastIndex` even when it is already `+0`
    - `String.prototype.split` marked as properly supported from Chrome 60 instead of 54, NodeJS 8.3 instead of 7.0 and FF50 instead of FF49 because earlier versions try to call a `null` `@@split`, and from Safari 11.1 and iOS 11.3 instead of 10.0 because sticky matches could search past `lastIndex` with a patched `exec`
    - `String.fromCodePoint` marked as properly supported from [FF35](https://bugzilla.mozilla.org/show_bug.cgi?id=1062484) instead of FF29 because earlier versions have incorrect arity
  - Engine-specific data corrections
    - Corrected minimum Firefox versions
      - [FF6](https://bugzilla.mozilla.org/show_bug.cgi?id=649575) for `Date.prototype.toISOString`
      - FF33 for `Object.getOwnPropertyNames`
      - [FF48](https://bugzilla.mozilla.org/show_bug.cgi?id=1165052) for `Array.prototype.map`
      - [FF50](https://bugzilla.mozilla.org/show_bug.cgi?id=1054906) for `Symbol.hasInstance`, missing in FF49
      - [FF53](https://bugzilla.mozilla.org/show_bug.cgi?id=1317309) for `String.prototype.match` and [FF55](https://bugzilla.mozilla.org/show_bug.cgi?id=1317397) for `String.prototype.search` instead of FF49. Both accepted symbol arguments through FF52, and `search` wrote `lastIndex` unnecessarily through FF54
      - [FF78](https://bugzilla.mozilla.org/show_bug.cgi?id=1277799) for `DOMException.prototype[@@toStringTag]` and iterable DOM collections because of missing `@@toStringTag`
      - [FF157](https://bugzilla.mozilla.org/show_bug.cgi?id=2062666) for `Iterator.prototype.{ drop, take }`, which now reject finite unsafe integer limits
    - Updated Hermes / React Native compat data
      - Hermes 0.1.1 for `globalThis` and 0.10 for `Math.log2` (earlier versions lose precision on powers of two)
      - Hermes 250829098.0.0 / React Native 0.84 for `Symbol.asyncIterator`, `Error.isError`, `Set.prototype.{ difference, intersection, isDisjointFrom, isSubsetOf, isSupersetOf, symmetricDifference, union }` and `String.prototype.{ isWellFormed, toWellFormed }`
      - Hermes 260318099.0.0 / React Native 0.88 for `Symbol.prototype.description`, `ArrayBuffer.prototype.detached`, `Iterator`, `Iterator.from`, `Iterator.prototype.{ every, filter, find, flatMap, forEach, map, reduce, some, toArray }`, `Map.groupBy`, `Object.groupBy` and `Math.sumPrecise`
      - [React Native 0.89](https://reactnative.dev/blog/2026/12/09/react-native-0.89#structuredclone-and-domexception) for the `DOMException` constructor and its `.stack` property
      - React Native builds now include the DOM collection polyfills because React Native 0.77 added a global `NodeList` with its own `forEach` and iterator and no `@@toStringTag`
    - Fixed IE compat data: `%TypedArray%.prototype.subarray` marked as supported from IE11, the `DOMException` `.stack` patch is no longer required in IE10+
    - Corrected minimum NodeJS versions in the compat data
      - 0.11.0 for `Array.prototype.{ reduce, reduceRight }` because the Chrome 80-82 regression did not affect NodeJS
      - 0.11.2 for `Math.imul`, missing in the V8 version used by NodeJS 0.11.1
      - 0.11.4 for `ArrayBuffer.prototype.slice` and `%TypedArray%.prototype.subarray` because NodeJS switched to V8 typed arrays in that release and earlier versions lack `Uint8ClampedArray`
      - 10.9 for array iterators (`es.array.iterator`) because `Array.prototype.values` was still disabled in 10.8
    - Fixed the minimum Opera version for `btoa` from `10.5` to `10.50` so Opera 10.10 gets the polyfill
    - Corrected Rhino compat data
      - 1.7.13 and later for `Error.prototype.toString`, `ArrayBuffer.isView` and `%TypedArray%.prototype.subarray`
      - 1.7.15 and later for `String.prototype.at`
      - [1.8.0](https://github.com/mozilla/rhino/commit/db117290720838a54126f6a27da117097f539353) and later for `%TypedArray%.prototype.{ copyWithin, every, filter, find, findIndex, forEach, includes, indexOf, join, lastIndexOf, map, reduce, reduceRight, reverse, some, sort, toLocaleString }`
      - [1.9.0](https://github.com/mozilla/rhino/pull/1980) and later for `Promise.withResolvers`
      - [1.9.0](https://github.com/mozilla/rhino/pull/1870) and later for `String.prototype.{ matchAll, replaceAll }` because earlier implementations ignore `@@match` on ordinary objects and `replaceAll` also ignores `@@replace` overrides
      - Removed the incorrect 1.9.0 entry for `Array.fromAsync`, still absent in Rhino 1.9.3
      - `String.fromCodePoint` no longer marked as supported because it [converts each argument to a number twice](https://github.com/mozilla/rhino/issues/2630)
      - `String.prototype.{ endsWith, includes, replace, search, startsWith }` no longer marked as supported
        - `endsWith`, `includes` and `startsWith` ignore `@@match` on ordinary objects
        - `replace` [starts global sticky matches at `lastIndex` instead of zero](https://github.com/mozilla/rhino/issues/2680) in Rhino 1.9.1-1.9.3
        - `search` treats a `lastIndex` of `-0` as `+0`
      - `%TypedArray%.prototype.with` no longer marked as supported because it uses `ToNumber` instead of `ToBigInt` on `BigInt` arrays
      - Builds targeting Rhino now include the `Map`, `Set`, array iterator and string iterator polyfills because native iterators lack the shared prototype needed to inherit iterator helpers
  - Version mappings and data inheritance
    - Mapped Safari 14.1.1 to iOS 14.6 and Safari 14.1.2 to iOS 14.7
    - **Added [Yandex Browser for Android](https://github.com/web-platform-dx/baseline-browser-mapping#list-of-downstream-browsers) compat data mapping**, allowed `yandex-android` target in `core-js-compat` / `core-js-builder`, [#1590](https://github.com/zloirock/core-js/pull/1590)
    - Updated Opera 140+ compat data mapping
    - Chromium-based Edge and Opera no longer inherit support from EdgeHTML and Presto where Chrome requires a later version. The resulting minimum versions also affect builds targeting those older engines
      - Edge 83 instead of 12 for `Array.prototype.{ reduce, reduceRight }` because of a [V8 regression](https://issues.chromium.org/issues/40672866) also present in Chromium-based Edge
      - Opera 21 instead of 10.5 for `atob` because [early Blink versions](https://chromium.googlesource.com/chromium/blink/+/2e24bbd4502fcf96199b455813df9e4d1b5e5c22/Source/wtf/text/Base64.cpp#148) return a non-empty string for `atob(' ')`
      - Opera 24 instead of 12 for `Object.{ defineProperty, defineProperties }` because early Chromium-based versions [mishandle changes to a function's `prototype`](https://issues.chromium.org/issues/41480541) that also make it non-writable
    - Fixed [Opera 120](https://blogs.opera.com/desktop/2025/07/opera-120/) compat data mapping to use the engine version actually shipped. `RegExp.escape`, `SuppressedError`, `DisposableStack`, `AsyncDisposableStack` and `Iterator.prototype[@@dispose]` are no longer marked as supported, a regression since 3.46.0
    - Added Opera for Android [103](https://forums.opera.com/topic/89817/opera-for-android-103), [104](https://forums.opera.com/topic/90033/opera-for-android-104) and [105](https://forums.opera.com/topic/90233/opera-for-android-105) compat data mapping
    - Updated [Electron 46](https://releases.electronjs.org/) and added [Electron 47 nightly](https://releases.electronjs.org/release/v47.0.0-nightly.20261207) compat data mapping
    - Fixed Electron [0.21](https://github.com/electron/electron/blob/v0.21.0/atom/common/chrome_version.h), [0.30](https://github.com/electron/electron/blob/v0.30.0/atom/common/chrome_version.h), [0.31](https://github.com/electron/electron/blob/v0.31.0/atom/common/chrome_version.h) and [1.4](https://github.com/electron/electron/blob/v1.4.0/atom/common/chrome_version.h) compat data mapping to match the older engine versions these releases shipped with
    - Added [Deno 2.9.9](https://github.com/denoland/deno/releases/tag/v2.9.9) compat data mapping for `Iterator.prototype.{ includes, join }`, `Iterator.{ zip, zipKeyed }`, `JSON.parse`, `Math.sumPrecise`, `Object.{ freeze, isFrozen }` and `Promise.try`
    - Fixed [Meta Quest Browser](https://developers.meta.com/vr/release-notes/?search_key=browser) compat data mapping for skipped and odd-numbered releases. `Iterator.prototype.{ drop, take }` are marked as supported from 150.1 instead of 150 to match the first published release in that series. The mapping no longer extrapolates support for `Math.sumPrecise` in Quest Browser 158
    - Fixed Deno [1.1.1](https://github.com/denoland/deno/releases/tag/v1.1.1), [1.2.3](https://github.com/denoland/deno/releases/tag/v1.2.3), [1.5.4](https://github.com/denoland/deno/releases/tag/v1.5.4), [1.7.3](https://github.com/denoland/deno/blob/v1.7.3/Releases.md#173--20210212), [1.22.1](https://github.com/denoland/deno/releases/tag/v1.22.1), [1.25.4](https://github.com/denoland/deno/releases/tag/v1.25.4) and [2.2.5](https://github.com/denoland/deno/releases/tag/v2.2.5) compat data mapping. `AggregateError`, `Promise.any` and `String.prototype.replaceAll` are available from Deno 1.1.1, and `Reflect[@@toStringTag]` is available from Deno 1.2.3
    - Fixed Opera for Android compat data mapping:
      - Targeting [Opera Mobile 10.1](https://github.com/operasoftware/devopera/blob/master/src/blog/_posts/2010-11-09-opera-mobile-10-1-beta-for-android-is-here.md) no longer adds polyfills for `Array.isArray`, `Array.prototype.reverse`, `Date.now`, `Date.prototype.toString`, `Function.prototype.name`, `Object.prototype.__proto__`, `String.prototype.{ big, blink, bold, fixed, italics, small, strike, sub, sup }` and `btoa`
      - [Opera for Android 14](https://github.com/operasoftware/devopera/blob/master/src/blog/_posts/2013-05-21-opera-14-for-android-is-out.md) supports `Array.prototype.{ every, forEach, join, some }`, `Date.prototype.{ toISOString, toJSON }`, `Number.{ isFinite, isNaN }`, `Object.is`, `String.prototype.{ anchor, fontcolor, fontsize, link }` and `%TypedArray%.prototype.subarray`
      - The mapping now accounts for [skipped releases](https://forums.opera.com/topic/26208/missing-android-apks-for-opera-for-android), including the jumps from 30 to 32 and from 37 to 41

### [3.51.0 - 2026.10.19](https://github.com/zloirock/core-js/releases/tag/v3.51.0)
- Changes [v3.50.0...v3.51.0](https://github.com/zloirock/core-js/compare/v3.50.0...v3.51.0) (62 commits)
- [`Iterator` chunking proposal](https://github.com/tc39/proposal-iterator-chunking):
  - Built-ins:
    - `Iterator.prototype.chunks`
    - `Iterator.prototype.windows`
  - Moved to stable ES, [September 2026 TC39 meeting](https://github.com/tc39/proposals/commit/ee92ecf4754feca09a333fcf615b75422bf2c0f9)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespace entries
- [`Iterator` includes proposal](https://github.com/tc39/proposal-iterator-includes):
  - Built-in:
    - `Iterator.prototype.includes`
  - Moved to stable ES, [September 2026 TC39 meeting](https://github.com/tc39/proposals/commit/3c1e9eed79faced589802cd3d1a6c9110747d540)
  - Added `es.` namespace module, `/es/` and `/stable/` namespace entries
- [`Iterator` join proposal](https://github.com/tc39/proposal-iterator-join):
  - Built-in:
    - `Iterator.prototype.join`
  - Moved to stable ES, [September 2026 TC39 meeting](https://github.com/tc39/proposals/commit/3c956df47516ecf49b7a50590ee0d2c3e57c8c0c)
  - Added `es.` namespace module, `/es/` and `/stable/` namespace entries
- Added detection / fix of [`Math.sumPrecise` negative numbers handling WebKit bug](https://github.com/WebKit/WebKit/pull/65558#issuecomment-6148380781)
- Added detection / fix of `Math.sumPrecise` V8 bugs with modified prototypes of [arrays](https://issues.chromium.org/issues/500536164) and [array iterators](https://issues.chromium.org/issues/572987948)
- Added detection / fix of [`RegExp.escape` code points handling WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=323642)
- Added missed detection of imprecise native `Math.asinh` in V8 < 5.4 and Rhino
- Added missed detection of imprecise native `Math.cbrt` in [FF < 48](https://bugzilla.mozilla.org/show_bug.cgi?id=933257) and engines that use glibc `cbrt`
- Fixed [`Promise.{ allKeyed, allSettledKeyed }`](https://github.com/tc39/proposal-await-dictionary) algorithm for sync promises
- Compat data improvements:
  - [`Iterator.{ zip, zipKeyed }`](https://github.com/tc39/proposal-joint-iteration) marked as [shipped in V8 ~ Chrome 153](https://issues.chromium.org/issues/465357675)
  - [`Iterator.prototype.includes`](https://github.com/tc39/proposal-iterator-includes) marked as [shipped in V8 ~ Chrome 154](https://issues.chromium.org/issues/504886973)
  - [`Iterator.prototype.join`](https://github.com/tc39/proposal-iterator-join) marked as [shipped in V8 ~ Chrome 153](https://issues.chromium.org/issues/465715798)
  - [`Promise.{ allKeyed, allSettledKeyed }`](https://github.com/tc39/proposal-await-dictionary) marked as [shipped in FF155](https://bugzilla.mozilla.org/show_bug.cgi?id=2057270)
  - `Iterator.prototype.{ drop, take }` marked as properly supported with [tc39/ecma262/#3776](https://github.com/tc39/ecma262/pull/3776) from FF158
  - [`Iterator.{ zip, zipKeyed }`](https://github.com/tc39/proposal-joint-iteration) marked as shipped in Bun 1.4.0
  - [`Iterator.prototype.{ chunks, windows }`](https://github.com/tc39/proposal-iterator-chunking) marked as shipped in Bun 1.4.0
  - [`Iterator.prototype.join`](https://github.com/tc39/proposal-iterator-join) marked as shipped in Bun 1.4.0
  - Because of a [`Math.sumPrecise` negative numbers handling WebKit bug](https://github.com/WebKit/WebKit/pull/65558#issuecomment-6148380781), this method is marked as not supported in Safari and Bun
  - Because of `Math.sumPrecise` V8 bugs (see above), this method is marked as not supported in Chrome -> all other V8 engines
  - [`RegExp.escape` code points handling WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=323642):
    - Marked as still not fixed in stable Safari
    - Marked as [fixed in Bun 1.4.3](https://bun.com/blog/bun-v1.4.3#javascriptcore-upgrade)
  - Because of imprecision (see above), `Math.asinh` is marked as supported from V8 ~ Chrome 54 and as not supported in Rhino, `Math.cbrt` - from FF48
  - Added [Node 27.0](https://github.com/nodejs/node/pull/66601) compat data mapping
  - [Updated Electron 45 and added 46](https://releases.electronjs.org/) compat data mapping
  - Added Samsung Browser 31 compat data mapping
  - Added Opera for Android [101](https://forums.opera.com/topic/89420/opera-for-android-101) and [102](https://forums.opera.com/topic/89629/opera-for-android-102) compat data mapping

### [3.50.0 - 2026.08.05](https://github.com/zloirock/core-js/releases/tag/v3.50.0)
- Changes [v3.49.0...v3.50.0](https://github.com/zloirock/core-js/compare/v3.49.0...v3.50.0) (138 commits)
- [Joint iteration proposal](https://github.com/tc39/proposal-joint-iteration):
  - Built-ins:
    - `Iterator.zip`
    - `Iterator.zipKeyed`
  - Moved to stable ES, [May 2026 TC39 meeting](https://github.com/tc39/proposals/commit/7e2d9a45e71525984d4c35313a3daeb4260773ef)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespace entries
- [`Iterator` chunking proposal](https://github.com/tc39/proposal-iterator-chunking):
  - Built-ins:
    - `Iterator.prototype.chunks`
    - `Iterator.prototype.windows`
  - Throw a `TypeError` instead of `RangeError` on non-integer number `chunkSize` / `windowSize`, following [tc39/proposal-iterator-chunking/#30](https://github.com/tc39/proposal-iterator-chunking/pull/30)
  - Moved to stage 3, [May 2026 TC39 meeting](https://github.com/tc39/proposals/commit/7226f0af93443025010efcad219115cec7dc8b2a)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- Added [`Iterator` includes stage 3 proposal](https://github.com/tc39/proposal-iterator-includes):
  - Added built-in:
    - `Iterator.prototype.includes`
- Added [`Iterator` join stage 3 proposal](https://github.com/tc39/proposal-iterator-join):
  - Added built-in:
    - `Iterator.prototype.join`
- Added [Await dictionary of Promises stage 3 proposal](https://github.com/tc39/proposal-await-dictionary):
  - Added built-ins:
    - `Promise.allKeyed`
    - `Promise.allSettledKeyed`
- Throw a `RangeError` on finite unsafe integer `limit` in `Iterator.prototype.{ drop, take }`, following [tc39/ecma262/#3776](https://github.com/tc39/ecma262/pull/3776)
- Use `PromiseResolve` semantics in `Promise.try`, following [tc39/ecma262/#3883](https://github.com/tc39/ecma262/pull/3883)
- Added detection of missed [Webkit ~ Safari < 26.2 `Iterator.prototype.flatMap` bug](https://bugs.webkit.org/show_bug.cgi?id=297532) case, [#1538](https://github.com/zloirock/core-js/issues/1538)
- Deno 2.9+ [*replaces* `Object.prototype.__proto__`](https://github.com/denoland/deno/pull/35192) instead of removing it, so the feature detection updated
- Fixed `JSON.stringify` polyfill with an array replacer - keys order now follows the replacer, inherited and non-enumerable properties are no longer ignored, [#1539](https://github.com/zloirock/core-js/issues/1539)
- Make `URL` / `URLSearchParams` parsing a little more correct (char sets, percent coding, etc)
- Ensure opaque paths always roundtrip in URL polyfill (still without adding to feature detection), [whatwg/url#844](https://github.com/whatwg/url/pull/844)
- Fix `URL#toJSON` when `URL#toString` is reassigned after core-js is imported
- Fixed possible crash on some keys in `Symbol.for`
- Some `get-iterator` / `get-iterator-method` fixes
- Fixed `String.prototype.{ match, search }` polyfills conversion order
- Added missed `MAX_SAFE_INTEGER` excess check in `Array.from` and `{ Map, Object }.groupBy` polyfills
- Improved the way of inner iterators cleaning in iterator helpers
- Improved accuracy of `Math.{ asinh, cbrt, log1p }` polyfills with big and small values
- Improved performance of `Uint8Array` base64 methods
- Improved performance of `escape`
- Slight performance improvement for engines with native `Array.prototype.fill` on `ArrayBuffer` constructor and `%TypedArray%.prototype.fill`
- Clarify supported Node versions in `package.json` of some missed packages (just to satisfy `publint`)
- Compat data improvements:
  - Following [tc39/ecma262/#3776](https://github.com/tc39/ecma262/pull/3776), `Iterator.prototype.{ drop, take }` properly supported from:
    - [V8 ~ Chrome 150](https://github.com/v8/v8/commit/ce52c1d84268311648c9362e8d3bbb08fc58bd3c)
    - Safari 27.0
    - Bun 1.4.0
  - Following [tc39/ecma262/#3883](https://github.com/tc39/ecma262/pull/3883), `Promise.try` marked as not properly supported in all engines
  - [`Iterator.prototype.{ chunks, windows }`](https://github.com/tc39/proposal-iterator-chunking) marked as [shipped in FF154](https://bugzilla.mozilla.org/show_bug.cgi?id=2047997)
  - [`Iterator.prototype.includes`](https://github.com/tc39/proposal-iterator-includes) marked as [shipped in FF154](https://bugzilla.mozilla.org/show_bug.cgi?id=2034104)
  - [`Iterator.prototype.includes`](https://github.com/tc39/proposal-iterator-includes) marked as shipped in Bun 1.4.0
  - [`Iterator.prototype.join`](https://github.com/tc39/proposal-iterator-join) marked as [shipped in FF154](https://bugzilla.mozilla.org/show_bug.cgi?id=2047995)
  - [`Array.prototype.includes` WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=309342) marked as fixed in:
    - Safari 27.0
    - Bun 1.3.12
  - [`queueMicrotask` Bun bug](https://github.com/oven-sh/bun/issues/9249) marked as fixed in Bun 1.4.0
  - Added [Node 26.0](https://github.com/nodejs/node/pull/62526) compat data mapping
  - Added [Deno 2.7.8](https://github.com/denoland/deno/releases/tag/v2.7.8), [Deno 2.8.0](https://github.com/denoland/deno/releases/tag/v2.8.0), and [Deno 2.9.4](https://github.com/denoland/deno/releases/tag/v2.9.4) compat data mapping
  - Updated [Electron 42 and added 43, 44, and 45](https://releases.electronjs.org/) compat data mapping
  - Added Samsung Browser 30 compat data mapping
  - Added Oculus Quest Browser 144+ compat data mapping
  - Added Opera for Android [97](https://forums.opera.com/topic/88511/opera-for-android-97), [98](https://forums.opera.com/topic/88625/opera-for-android-98), [99](https://forums.opera.com/topic/88883/opera-for-android-99), and [100](https://forums.opera.com/topic/88999/opera-for-android-100) compat data mapping

### [3.49.0 - 2026.03.16](https://github.com/zloirock/core-js/releases/tag/v3.49.0)
- Changes [v3.48.0...v3.49.0](https://github.com/zloirock/core-js/compare/v3.48.0...v3.49.0) (373 commits)
- [`Iterator.range`](https://github.com/tc39/proposal-iterator.range) updated following the actual spec version
  - Throw a `RangeError` on `NaN` `start` / `end` / `step`
  - Allow `null` as `optionOrStep`
- Improved accuracy of `Math.{ asinh, atanh }` polyfills with big and small values
- Improved accuracy of `Number.prototype.toExponential` polyfills with big and small values
- Improved performance of `atob`, `btoa`, `Uint8Array.fromHex`, `Uint8Array.prototype.setFromHex`, and `Uint8Array.prototype.toHex`, [#1503](https://github.com/zloirock/core-js/issues/1503), [#1464](https://github.com/zloirock/core-js/issues/1464), [#1510](https://github.com/zloirock/core-js/issues/1510), thanks [**@johnzhou721**](https://github.com/johnzhou721)
- Minor performance optimization polyfills of methods from [`Map` upsert proposal](https://github.com/tc39/proposal-upsert)
- Polyfills of methods from [`Map` upsert proposal](https://github.com/tc39/proposal-upsert) from the pure version made generic to make it work with polyfilled and native collections
- Wrap `Symbol.for` in `Symbol.prototype.description` polyfill for correct handling of empty string descriptions
- Fixed [a modern Safari bug](https://bugs.webkit.org/show_bug.cgi?id=309342) in `Array.prototype.includes` with sparse arrays and `fromIndex`
- Fixed one more case (`Iterator.prototype.take`) of a V8 ~ Chromium < 126 [bug](https://issues.chromium.org/issues/336839115)
- Forced replacement of `Iterator.{ concat, zip, zipKeyed }` in the pure version for ensuring proper wrapped `Iterator` instances as the result
- Fixed proxying `.return()` on exhausted iterator from some methods of iterator helpers polyfill to the underlying iterator
- Fixed double `.return()` calling in case of throwing error in this method in the internal `iterate` helper that affected some polyfills
- Fixed closing iterator on `IteratorValue` errors in the internal `iterate` helper that affected some polyfills
- Fixed iterator closing in `Array.from` polyfill on failure to create array property
- Fixed order of arguments validation in `Array.fromAsync` polyfill
- Fixed a lack of counter validation on `MAX_SAFE_INTEGER` in `Array.fromAsync` polyfill
- Fixed order of arguments validation in `Array.prototype.flat` polyfill
- Fixed handling strings as iterables in `Iterator.{ zip, zipKeyed }` polyfills
- Fixed some cases of iterators closing in `Iterator.{ zip, zipKeyed }` polyfills
- Fixed validation of iterators `.next()` results as objects in `Iterator.{ zip, zipKeyed }` polyfills
- Fixed a lack of early error in `Iterator.concat` polyfill on primitive as an iterator
- Fixed buffer mutation exposure in `Iterator.prototype.windows` polyfill
- Fixed iterator closing in `Set.prototype.{ isDisjointFrom, isSupersetOf }` polyfill
- Fixed (updated following the final spec) one more case `Set.prototype.difference` polyfill with updating `this`
- Fixed `DataView.prototype.setFloat16` polyfill in (0, 1) range
- Fixed order of arguments validation in `String.prototype.{ padStart, padEnd }` polyfills
- Fixed order of arguments validation in `String.prototype.{ startsWith, endsWith }` polyfills
- Fixed some cases of `Infinity` handling in `String.prototype.substr` polyfill
- Fixed `String.prototype.repeat` polyfill with a counter exceeding 2 ** 32
- Fixed some cases of chars case in `escape` polyfill
- Fixed named backreferences in `RegExp` NCG polyfill
- Fixed some cases of `RegExp` NCG polyfill in combination with other types of groups
- Fixed some cases of `RegExp` NCG polyfill in combination with `dotAll`
- Fixed `String.prototype.replace` with `sticky` polyfill, [#810](https://github.com/zloirock/core-js/issues/810), [#1514](https://github.com/zloirock/core-js/issues/1514)
- Fixed `RegExp` `sticky` polyfill with alternation
- Fixed handling of some line terminators in case of `multiline` + `sticky` mode in `RegExp` polyfill
- Fixed `.input` slicing on result object with `RegExp` `sticky` mode polyfill
- Fixed handling of empty groups with `global` and `unicode` modes in polyfills
- Fixed `URLSearchParams.prototype.delete` polyfill with duplicate key-value pairs
- Fixed possible removal of unnecessary entries in `URLSearchParams.prototype.delete` polyfill with second argument
- Fixed an error in some cases of non-special URLs without a path in the `URL` polyfill
- Fixed some percent encode cases / character sets in the `URL` polyfill
- Fixed parsing of non-IPv4 hosts ends in a number in the `URL` polyfill
- Fixed some cases of `''` and `null` host handling in the `URL` polyfill
- Fixed host parsing with `hostname = host:port` in the `URL` polyfill
- Fixed host inheritance in some cases of file scheme in the `URL` polyfill
- Fixed block of protocol change for file with empty host in the `URL` polyfill
- Fixed invalid code points handling in UTF-8 decode in the `URLSearchParams` polyfill
- Fixed some cases of serialization in `URL` polyfill (`/.` prefix for non-special URLs with `null` host and path starting with empty segment)
- Fixed `URL` polyfill `.origin` getter with `blob` scheme
- Fixed a lack of error in `URLSearchParams.prototype.set` polyfill on calling only with 1 argument
- Fixed handling invalid UTF-8 continuation bytes in `URLSearchParams` polyfill
- Fixed incomplete sequences with out-of-range continuation bytes handling in `URLSearchParams` polyfill
- Fixed allowing unexpected symbols in scheme in the `URL` polyfill
- Fixed repeated `ToPropertyKey` calling in `Reflect.{ get, set, deleteProperty }` polyfills
- Fixed `Reflect.set` polyfill with some descriptors cases
- Fixed `Reflect.set` polyfill with some non-extensible receiver cases
- Fixed the order of `Reflect.construct` polyfill arguments validation (observable only in the error message)
- Fixed a lack of error in `Reflect.defineProperty` polyfill with malformed descriptor
- Fixed a lack of error in `JSON.parse` polyfill on unterminated object and array literals
- Fixed a lack of error in `JSON.parse` polyfill on numbers with `.`, but without a fraction part
- Fixed a lack of error on `\u{}` in `String.dedent` polyfill
- Fixed some cases of hex escaping in the end of string in `String.dedent` polyfill
- Fixed `%AsyncFromSyncIteratorPrototype%` to make it a little stricter
- Fixed counter in some cases of some `AsyncIterator` methods
- Fixed order of async iterators closing
- Fixed iterator closing in `AsyncIterator.prototype.flatMap` polyfill
- Fixed iterator closing in `AsyncIterator.prototype.map` polyfill on error in underlying iterator `.next()`
- Fixed iterator closing in `AsyncIterator.prototype.take` polyfill with `return: null`
- Fixed validation `.return()` result as object in `AsyncIterator.prototype.take` polyfill
- Fixed a lack of error in `structuredClone` polyfill on attempt to transfer multiple objects, some of which are non-transferable
- Fixed resizable `ArrayBuffer` transferring where `newByteLength` exceeds the original `maxByteLength`
- Fixed possible loss of symbol enumerability in `Object.defineProperty` in `Symbol` polyfill
- Fixed return value of `Object.defineProperty` in `Symbol` polyfill in Android ~ 2
- Fixed order of `%TypedArray%.from` arguments validation
- Fixed a lack of error on passing an `ArrayBuffer` and a negative length to the `%TypedArray%` and `DataView` constructors polyfills
- Fixed some cases of `@@toStringTag` on `%TypedArray%` polyfill
- Fixed some cases of `ToUint8Clamp` conversion
- Fixed `NaN` handling in `Date.prototype.setYear` polyfill
- Fixed false positive on a `WeakMap` validation in the pure version
- Fixed some minor `{ Map, Set }.prototype.forEach` moments in the pure version
- Fixed possible error in `Array.isTemplateObject` polyfill on frozen array
- Fixed semantics of `Observable.from` with multiple subscriptions of the obsolete ECMAScript `Observable` proposal polyfill
- Fixed handling of ending zeroes in the fraction part in `Number.fromString` polyfill
- Fixed `esmodules: intersect` option of `core-js-compat`
- Fixed a lack of `reactnative` alias in `core-js-compat` types
- Fixed a minor logical bug in the debugging output of `core-js-builder`
- Fixed ignorance of the obsolete `blacklist` option of `core-js-builder` - it should be removed only in the next major release
- In case of bugs in `String.prototype.{ match, matchAll, replace, split }` in modern engines, add `s`, `d` and `v` flag support to polyfills of those methods
- Just in case, added an extra input string validation to the polyfill of obsolete `Number.fromString` proposal
- Simplified `iOS` detection
- Many minor stylistic fixes and optimizations
- Compat data improvements:
  - [`Math.sumPrecise`](https://github.com/tc39/proposal-math-sum) marked as [shipped in V8 ~ Chrome 147](https://issues.chromium.org/issues/374310075#comment16)
  - [`Iterator.concat`](https://github.com/tc39/proposal-iterator-sequencing) marked as [shipped in V8 ~ Chrome 146](https://issues.chromium.org/issues/434977727#comment7)
  - [`Iterator.concat`](https://github.com/tc39/proposal-iterator-sequencing) marked as shipped in Safari 26.4
  - Because of [a bug](https://bugs.webkit.org/show_bug.cgi?id=309342), `Array.prototype.includes` marked as not supported in modern Safari
  - Fixed compat data for `parseInt` and `parseFloat`
  - Added Deno [2.6.7](https://github.com/denoland/deno/releases/tag/v2.6.7), [2.7.0](https://github.com/denoland/deno/releases/tag/v2.7.0) and [2.7.2](https://github.com/denoland/deno/releases/tag/v2.7.2) compat data mapping
  - Added Electron 42 compat data mapping
  - Added Opera for Android [95](https://forums.opera.com/topic/87912/opera-for-android-95) and [96](https://forums.opera.com/topic/88254/opera-for-android-96) compat data mapping
  - Added [Oculus Quest Browser 42](https://developers.meta.com/horizon/downloads/package/browser/42.0/) compat data mapping

### [3.48.0 - 2026.01.21](https://github.com/zloirock/core-js/releases/tag/v3.48.0)
- Changes [v3.47.0...v3.48.0](https://github.com/zloirock/core-js/compare/v3.47.0...v3.48.0) (126 commits)
- [`Map` upsert proposal](https://github.com/tc39/proposal-upsert):
  - Built-ins:
    - `Map.prototype.getOrInsert`
    - `Map.prototype.getOrInsertComputed`
    - `WeakMap.prototype.getOrInsert`
    - `WeakMap.prototype.getOrInsertComputed`
  - Moved to stable ES, [January 2026 TC39 meeting](https://github.com/tc39/proposals/commit/131e53d6c9e658c6439831a167ed3f7897daf160)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- Use `CreateDataProperty` / `CreateDataPropertyOrThrow` in some missed cases, [#1497](https://github.com/zloirock/core-js/issues/1497)
- Minor fix / optimization in the `RegExp` constructor (NCG and `dotAll`) polyfill
- Added some more workarounds for a Safari < 13 bug with silent ignore of non-writable array `.length`
- Added detection of a Webkit [bug](https://bugs.webkit.org/show_bug.cgi?id=297532): `Iterator.prototype.flatMap` throws on iterator without `return` method
- Added detection of a V8 ~ Chromium < 144 [bug](https://issues.chromium.org/issues/454630441): `Uint8Array.prototype.setFromHex` throws an error on length-tracking views over ResizableArrayBuffer
- Compat data improvements:
  - [`Map` upsert proposal](https://github.com/tc39/proposal-upsert) features marked as [shipped in V8 ~ Chrome 145](https://issues.chromium.org/issues/434977728#comment4)
  - [Joint iteration proposal](https://github.com/tc39/proposal-joint-iteration) features marked as [shipped in FF148](https://bugzilla.mozilla.org/show_bug.cgi?id=2003333#c8)
  - [`Iterator.concat`](https://github.com/tc39/proposal-iterator-sequencing) marked as shipped in Bun 1.3.7
  - Added [Rhino 1.9.0](https://github.com/mozilla/rhino/releases/tag/Rhino1_9_0_Release) compat data
  - Added [Deno 2.6](https://github.com/denoland/deno/releases/tag/v2.6.0) compat data mapping
  - Added Opera Android [93](https://forums.opera.com/topic/87267/opera-for-android-93) and [94](https://forums.opera.com/topic/87678/opera-for-android-94) compat data mapping
  - Added Electron 41 compat data mapping
  - `Iterator.prototype.flatMap` marked as supported from Safari 26.2 and Bun 1.2.21 because of a [bug](https://bugs.webkit.org/show_bug.cgi?id=297532): throws on iterator without `return` method
  - `Uint8Array.prototype.setFromHex` marked as supported from V8 ~ Chromium 144 because of a [bug](https://issues.chromium.org/issues/454630441): throws an error on length-tracking views over ResizableArrayBuffer

### [3.47.0 - 2025.11.18](https://github.com/zloirock/core-js/releases/tag/v3.47.0)
- Changes [v3.46.0...v3.47.0](https://github.com/zloirock/core-js/compare/v3.46.0...v3.47.0) (117 commits)
- [`JSON.parse` source text access proposal](https://github.com/tc39/proposal-json-parse-with-source):
  - Built-ins:
    - `JSON.isRawJSON`
    - `JSON.parse`
    - `JSON.rawJSON`
    - `JSON.stringify`
  - Moved to stable ES, [November 2025 TC39 meeting](https://x.com/robpalmer2/status/1990603365236289653)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
  - Reworked `JSON.stringify` internals
- [`Iterator` sequencing proposal](https://github.com/tc39/proposal-iterator-sequencing):
  - Built-ins:
    - `Iterator.concat`
  - Moved to stable ES, [November 2025 TC39 meeting](https://github.com/tc39/proposals/commit/33be3cb6d6743c7cc8628c547423f49078c0b655)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [Joint iteration proposal](https://github.com/tc39/proposal-joint-iteration):
  - Built-ins:
    - `Iterator.zip`
    - `Iterator.zipKeyed`
  - Moved to stage 3, [November 2025 TC39 meeting](https://github.com/tc39/proposals/commit/6c0126b8f44323254c93045ee7ec216e49b83ddd)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- Fixed increasing `.size` in `URLSearchParams.prototype.append` polyfill in IE8-
- Compat data improvements:
  - [`Iterator.concat`](https://github.com/tc39/proposal-iterator-sequencing) marked as [shipped in FF147](https://bugzilla.mozilla.org/show_bug.cgi?id=1986672#c4)
  - [`Map` upsert proposal](https://github.com/tc39/proposal-upsert) features marked as shipped in Safari 26.2
  - `Math.sumPrecise` marked as shipped in Safari 26.2
  - `Uint8Array.{ fromBase64, prototype.setFromBase64 }` marked as fixed in Safari 26.2
  - Missed [Explicit Resource Management](https://github.com/tc39/proposal-explicit-resource-management) features [added in Bun 1.3.0](https://bun.com/blog/bun-v1.3#disposablestack-and-asyncdisposablestack)
  - Added Oculus Quest Browser 41 compat data mapping
  - Added Electron 40 compat data mapping

### [3.46.0 - 2025.10.09](https://github.com/zloirock/core-js/releases/tag/v3.46.0)
- Changes [v3.45.1...v3.46.0](https://github.com/zloirock/core-js/compare/v3.45.1...v3.46.0) (116 commits)
- [`Map` upsert stage 3 proposal](https://github.com/tc39/proposal-upsert):
  - Fixed [a FF `WeakMap.prototype.getOrInsertComputed` bug with callback calling before validation a key](https://bugzilla.mozilla.org/show_bug.cgi?id=1988369)
- [`Iterator` chunking proposal](https://github.com/tc39/proposal-iterator-chunking):
  - Built-ins:
    - `Iterator.prototype.chunks`
    - `Iterator.prototype.windows`
  - Moved to stage 2.7, [September 2025 TC39 meeting](https://github.com/tc39/proposals/commit/08e583103c6c244c05a26d9fee518ef8145ba2f6)
  - `Iterator.prototype.sliding` method replaced with an extra parameter of `Iterator.prototype.windows` method, [tc39/proposal-iterator-chunking/#24](https://github.com/tc39/proposal-iterator-chunking/pull/24), [tc39/proposal-iterator-chunking/#26](https://github.com/tc39/proposal-iterator-chunking/pull/26)
- Fixed [`Iterator.zip` and `Iterator.zipKeyed`](https://github.com/tc39/proposal-joint-iteration) behavior with `mode: 'longest'` option, [#1469](https://github.com/zloirock/core-js/issues/1469), thanks [**@lionel-rowe**](https://github.com/lionel-rowe)
- Fixed work of `Object.groupBy` and [`Iterator.zipKeyed`](https://github.com/tc39/proposal-joint-iteration) together with `Symbol` polyfill - some cases of symbol keys on result `null`-prototype object were able to leak out to `for-in`
- Compat data improvements:
  - [`Map` upsert proposal](https://github.com/tc39/proposal-upsert) features marked as shipped from FF144
  - Added [Node 25.0](https://github.com/nodejs/node/pull/59896) compat data mapping
  - Added [Deno 2.5](https://github.com/denoland/deno/releases/tag/v2.5.0) compat data mapping
  - Updated Electron 39 compat data mapping
  - Updated Opera 121+ compat data mapping
  - Added [Opera Android 92](https://forums.opera.com/topic/86530/opera-for-android-92) compat data mapping
  - Added Oculus Quest Browser 40 compat data mapping

### [3.45.1 - 2025.08.20](https://github.com/zloirock/core-js/releases/tag/v3.45.1)
- Changes [v3.45.0...v3.45.1](https://github.com/zloirock/core-js/compare/v3.45.0...v3.45.1) (30 commits)
- Fixed a conflict of native methods from [`Map` upsert proposal](https://github.com/tc39/proposal-upsert) with polyfilled methods in the pure version
- Added `bugs` fields to `package.json` of all packages
- Compat data improvements:
  - [`Map` upsert proposal](https://github.com/tc39/proposal-upsert) features marked as shipped from Bun 1.2.20
  - Added Samsung Internet 29 compat data mapping
  - Added Electron 39 compat data mapping

### [3.45.0 - 2025.08.04](https://github.com/zloirock/core-js/releases/tag/v3.45.0)
- Changes [v3.44.0...v3.45.0](https://github.com/zloirock/core-js/compare/v3.44.0...v3.45.0) (70 commits)
- [`Uint8Array` to / from base64 and hex proposal](https://github.com/tc39/proposal-arraybuffer-base64):
  - Built-ins:
    - `Uint8Array.fromBase64`
    - `Uint8Array.fromHex`
    - `Uint8Array.prototype.setFromBase64`
    - `Uint8Array.prototype.setFromHex`
    - `Uint8Array.prototype.toBase64`
    - `Uint8Array.prototype.toHex`
  - Moved to stable ES, [July 2025 TC39 meeting](https://github.com/tc39/proposals/commit/d41fe182cdb90da3076ab711aae3944ed86bcf18)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
  - Added detection of a Webkit bug: `Uint8Array` fromBase64 / setFromBase64 does not throw an error on incorrect length of base64 string
- [`Math.sumPrecise` proposal](https://github.com/tc39/proposal-math-sum):
  - Built-ins:
    - `Math.sumPrecise`
  - Moved to stable ES, [July 2025 TC39 meeting](https://github.com/tc39/proposals/commit/2616413ace9074bfd444adee9501fae4c8d66fcb)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
- [`Iterator` sequencing proposal](https://github.com/tc39/proposal-iterator-sequencing):
  - Built-ins:
    - `Iterator.concat`
  - Moved to stage 3, [July 2025 TC39 meeting](https://github.com/tc39/proposals/commit/3eebab0f8594673dd08bc709d68c011016074c2e)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- [`Map` upsert proposal](https://github.com/tc39/proposal-upsert):
  - Built-ins:
    - `Map.prototype.getOrInsert`
    - `Map.prototype.getOrInsertComputed`
    - `WeakMap.prototype.getOrInsert`
    - `WeakMap.prototype.getOrInsertComputed`
  - Moved to stage 3, [July 2025 TC39 meeting](https://github.com/tc39/proposals/commit/a9c0dfa4e00ffb69aa4df91d8c0c26b064d67108)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- Added missing dependencies to some entries of static `Iterator` methods
- Fixed [Joint Iteration proposal](https://github.com/tc39/proposal-joint-iteration) in `/stage/` entries
- Compat data improvements:
  - [`Uint8Array` to / from base64 and hex proposal](https://github.com/tc39/proposal-arraybuffer-base64) features marked as [supported from V8 ~ Chromium 140](https://issues.chromium.org/issues/42204568#comment37)
  - [`Uint8Array.{ fromBase64, prototype.setFromBase64 }`](https://github.com/tc39/proposal-arraybuffer-base64) marked as unsupported in Safari and supported only from Bun 1.2.20 because of a bug: it does not throw an error on incorrect length of base64 string
  - `%TypedArray%.prototype.with` marked as fixed in Safari 26.0
  - Updated Electron 38 compat data mapping
  - Added [Opera Android 91](https://forums.opera.com/topic/86005/opera-for-android-91) compat data mapping

### [3.44.0 - 2025.07.07](https://github.com/zloirock/core-js/releases/tag/v3.44.0)
- Changes [v3.43.0...v3.44.0](https://github.com/zloirock/core-js/compare/v3.43.0...v3.44.0) (87 commits)
- [`Uint8Array` to / from base64 and hex stage 3 proposal](https://github.com/tc39/proposal-arraybuffer-base64):
  - Fixed [several V8 bugs](https://github.com/zloirock/core-js/issues/1439) in `Uint8Array.fromBase64` and `Uint8Array.prototype.{ setFromBase64, toBase64, toHex }`, thanks [**@brc-dd**](https://github.com/brc-dd)
- [Joint iteration stage 2.7 proposal](https://github.com/tc39/proposal-joint-iteration):
  - Uses `Get` in `Iterator.zipKeyed`, following [tc39/proposal-joint-iteration#43](https://github.com/tc39/proposal-joint-iteration/pull/43)
- [`Iterator` sequencing stage 2.7 proposal](https://github.com/tc39/proposal-iterator-sequencing):
  - `Iterator.concat` no longer reuses `IteratorResult` object of concatenated iterators, following [tc39/proposal-iterator-sequencing#26](https://github.com/tc39/proposal-iterator-sequencing/pull/26)
- [`Iterator` chunking stage 2 proposal](https://github.com/tc39/proposal-iterator-chunking):
  - Added built-ins:
    - `Iterator.prototype.sliding`
- [`Number.prototype.clamp` stage 2 proposal](https://github.com/tc39/proposal-math-clamp):
  - `clamp` no longer throws an error on `NaN` as `min` or `max`, following [tc39/proposal-math-clamp#d2387791c265edf66fbe2455eab919016717ce6f](https://github.com/tc39/proposal-math-clamp/commit/d2387791c265edf66fbe2455eab919016717ce6f) 
- Fixed some cases of `Set.prototype.{ symmetricDifference, union }` detection
- Added missing dependencies to some entries of static `Iterator` methods
- Added missing `/full/{ instance, number/virtual }/clamp` entries
- Some minor stylistic changes
- Compat data improvements:
  - Added Electron 38 and 39 compat data mapping
  - Added Oculus Quest Browser 38 and 39 compat data mapping
  - `Iterator` helpers marked as fixed and updated following the latest spec changes in Safari 26.0
  - `Set.prototype.{ difference, symmetricDifference, union }` marked as fixed in Safari 26.0
  - `SuppressedError` marked [as fixed](https://bugzilla.mozilla.org/show_bug.cgi?id=1971000) in FF141
  - `Error.isError` marked [as fixed](https://github.com/nodejs/node/pull/58691) in Node 24.3
  - `setImmediate` and `clearImmediate` marked as available [from Deno 2.4](https://github.com/denoland/deno/pull/29877)
  - `Math.sumPrecise` marked as [shipped in Bun 1.2.18](https://github.com/oven-sh/bun/pull/20569)
  - `%TypedArray%.prototype.with` marked as fixed in Bun 1.2.18

### [3.43.0 - 2025.06.09](https://github.com/zloirock/core-js/releases/tag/v3.43.0)
- Changes [v3.42.0...v3.43.0](https://github.com/zloirock/core-js/compare/v3.42.0...v3.43.0) (139 commits)
- [Explicit Resource Management proposals](https://github.com/tc39/proposal-explicit-resource-management):
  - Built-ins:
    - `Symbol.dispose`
    - `Symbol.asyncDispose`
    - `SuppressedError`
    - `DisposableStack`
      - `DisposableStack.prototype.dispose`
      - `DisposableStack.prototype.use`
      - `DisposableStack.prototype.adopt`
      - `DisposableStack.prototype.defer`
      - `DisposableStack.prototype.move`
      - `DisposableStack.prototype[@@dispose]`
    - `AsyncDisposableStack`
      - `AsyncDisposableStack.prototype.disposeAsync`
      - `AsyncDisposableStack.prototype.use`
      - `AsyncDisposableStack.prototype.adopt`
      - `AsyncDisposableStack.prototype.defer`
      - `AsyncDisposableStack.prototype.move`
      - `AsyncDisposableStack.prototype[@@asyncDispose]`
    - `Iterator.prototype[@@dispose]`
    - `AsyncIterator.prototype[@@asyncDispose]`
  - Moved to stable ES, [May 2025 TC39 meeting](https://x.com/robpalmer2/status/1927744934343213085)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
- [`Array.fromAsync` proposal](https://github.com/tc39/proposal-array-from-async):
  - Built-ins:
    - `Array.fromAsync`
  - Moved to stable ES, [May 2025 TC39 meeting](https://github.com/tc39/proposal-array-from-async/issues/14#issuecomment-2916645435)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
- [`Error.isError` proposal](https://github.com/tc39/proposal-is-error):
  - Built-ins:
    - `Error.isError`
  - Moved to stable ES, [May 2025 TC39 meeting](https://github.com/tc39/proposals/commit/a5d4bb99d79f328533d0c36b0cd20597fa12c7a8)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
- Added [Joint iteration stage 2.7 proposal](https://github.com/tc39/proposal-joint-iteration):
  - Added built-ins:
    - `Iterator.zip`
    - `Iterator.zipKeyed`
- Added [`Iterator` chunking stage 2 proposal](https://github.com/tc39/proposal-iterator-chunking):
  - Added built-ins:
    - `Iterator.prototype.chunks`
    - `Iterator.prototype.windows`
- [`Number.prototype.clamp` proposal](https://github.com/tc39/proposal-math-clamp):
  - Built-ins:
    - `Number.prototype.clamp`
  - Moved to stage 2, [May 2025 TC39 meeting](https://github.com/tc39/proposal-math-clamp/commit/a005f28a6a03e175b9671de1c8c70dd5b7b08c2d)
  - `Math.clamp` was replaced with `Number.prototype.clamp`
  - Removed a `RangeError` if `min <= max` or `+0` min and `-0` max, [tc39/proposal-math-clamp/#22](https://github.com/tc39/proposal-math-clamp/issues/22)
- Always check regular expression flags by `flags` getter [PR](https://github.com/tc39/ecma262/pull/2791). Native methods are not fixed, only own implementation updated for:
  - `RegExp.prototype[@@match]`
  - `RegExp.prototype[@@replace]`
- Improved handling of `RegExp` flags in polyfills of some methods in engines without proper support of `RegExp.prototype.flags` and without polyfill of this getter
- Added feature detection for [a WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=288595) that occurs when `this` is updated while `Set.prototype.difference` is being executed
- Added feature detection for [a WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=289430) that occurs when iterator record of a set-like object isn't called before cloning `this` in the following methods:
  - `Set.prototype.symmetricDifference`
  - `Set.prototype.union`
- Added feature detection for [a bug](https://issues.chromium.org/issues/336839115) in V8 ~ Chromium < 126. Following methods should throw an error on invalid iterator:
  - `Iterator.prototype.drop`
  - `Iterator.prototype.filter`
  - `Iterator.prototype.flatMap`
  - `Iterator.prototype.map`
- Added feature detection for [a WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=288714): incorrect exception thrown by `Iterator.from` when underlying iterator's `return` method is `null`
- Added feature detection for a FF bug: incorrect exception thrown by `Array.prototype.with` when index coercion fails
- Added feature detection for a WebKit bug: `TypedArray.prototype.with` should truncate negative fractional index to zero, but instead throws an error
- Worked around a bug of many different tools ([example](https://github.com/zloirock/core-js/pull/1368#issuecomment-2908034690)) with incorrect transforming and breaking JS syntax on getting a method from a number literal
- Fixed deoptimization of the `Promise` polyfill in the pure version
- Added some missed dependencies to `/iterator/flat-map` entries
- Some other minor fixes and improvements
- Compat data improvements:
  - Added [Deno 2.3](https://github.com/denoland/deno/releases/tag/v2.3.0) and [Deno 2.3.2](https://github.com/denoland/deno/releases/tag/v2.3.2) compat data mapping
  - Updated Electron 37 compat data mapping
  - Added Opera Android 90 compat data mapping
  - [`Error.isError`](https://github.com/tc39/proposal-is-error) marked not supported in Node because of [a bug](https://github.com/nodejs/node/issues/56497)
  - `Set.prototype.difference` marked as not supported in Safari and supported only from Bun 1.2.5 because of [a bug](https://bugs.webkit.org/show_bug.cgi?id=288595)
  - `Set.prototype.{ symmetricDifference, union }` marked as not supported in Safari and supported only from Bun 1.2.5 because of [a bug](https://bugs.webkit.org/show_bug.cgi?id=289430)
  - `Iterator.from` marked as not supported in Safari and supported only from Bun 1.2.5 because of [a bug](https://bugs.webkit.org/show_bug.cgi?id=288714)
  - Iterators closing on early errors in `Iterator` helpers marked as implemented from FF141
  - `Array.prototype.with` marked as supported only from FF140 because it throws an incorrect exception when index coercion fails
  - `TypedArray.prototype.with` marked as unsupported in Bun and Safari because it should truncate negative fractional index to zero, but instead throws an error
  - `DisposableStack` and `AsyncDisposableStack` marked as [shipped in FF141](https://bugzilla.mozilla.org/show_bug.cgi?id=1967744) (`SuppressedError` has [a bug](https://bugzilla.mozilla.org/show_bug.cgi?id=1971000))
  - `AsyncDisposableStack` bugs marked as fixed in Deno 2.3.2
  - `SuppressedError` bugs ([extra arguments support](https://github.com/oven-sh/bun/issues/9283) and [arity](https://github.com/oven-sh/bun/issues/9282)) marked as fixed in Bun 1.2.15

### [3.42.0 - 2025.04.30](https://github.com/zloirock/core-js/releases/tag/v3.42.0)
- Changes [v3.41.0...v3.42.0](https://github.com/zloirock/core-js/compare/v3.41.0...v3.42.0) (142 commits)
- [`Map` upsert proposal](https://github.com/tc39/proposal-upsert):
  - Moved to stage 2.7, [April 2025 TC39 meeting](https://x.com/robpalmer2/status/1911882240109261148)
  - Validation order of `WeakMap.prototype.getOrInsertComputed` updated following [tc39/proposal-upsert#79](https://github.com/tc39/proposal-upsert/pull/79)
  - Built-ins:
    - `Map.prototype.getOrInsert`
    - `Map.prototype.getOrInsertComputed`
    - `WeakMap.prototype.getOrInsert`
    - `WeakMap.prototype.getOrInsertComputed`
- Don't call well-known `Symbol` methods for `RegExp` on primitive values following [tc39/ecma262#3009](https://github.com/tc39/ecma262/pull/3009):
  - For avoid performance regression, temporarily, only in own `core-js` implementations
  - Built-ins:
    - `String.prototype.matchAll`
    - `String.prototype.match`
    - `String.prototype.replaceAll`
    - `String.prototype.replace`
    - `String.prototype.search`
    - `String.prototype.split`
- Added workaround for the [`Uint8Array.prototype.setFromBase64`](https://github.com/tc39/proposal-arraybuffer-base64) [bug](https://bugs.webkit.org/show_bug.cgi?id=290829) in some of Linux builds of WebKit
- Implemented early-error iterator closing following [tc39/ecma262#3467](https://github.com/tc39/ecma262/pull/3467), including fix of [a WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=291195), in the following methods:
  - `Iterator.prototype.drop`
  - `Iterator.prototype.every`
  - `Iterator.prototype.filter`
  - `Iterator.prototype.find`
  - `Iterator.prototype.flatMap`
  - `Iterator.prototype.forEach`
  - `Iterator.prototype.map`
  - `Iterator.prototype.reduce`
  - `Iterator.prototype.some`
  - `Iterator.prototype.take`
- Fixed missing forced replacement of [`AsyncIterator` helpers](https://github.com/tc39/proposal-async-iterator-helpers)
- Added closing of sync iterator when async wrapper yields a rejection following [tc39/ecma262#2600](https://github.com/tc39/ecma262/pull/2600). Affected methods:
  - [`Array.fromAsync`](https://github.com/tc39/proposal-array-from-async) (due to the lack of async feature detection capability - temporarily, only in own `core-js` implementation)
  - [`AsyncIterator.from`](https://github.com/tc39/proposal-async-iterator-helpers)
  - [`Iterator.prototype.toAsync`](https://github.com/tc39/proposal-async-iterator-helpers)
- Added detection for throwing on `undefined` initial parameter in `Iterator.prototype.reduce` (see [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=291651))
- `core-js-compat` and `core-js-builder` API:
  - Added `'intersect'` support for `targets.esmodules` (Babel 7 behavior)
  - Fixed handling of `targets.esmodules: true` (Babel 7 behavior)
- Compat data improvements:
  - Raised the Chromium threshold for `DisposableStack`, `SuppressedError` and `Iterator.prototype[@@dispose]` from 134 to 136 because some 135 builds disabled [Explicit Resource Management](https://github.com/tc39/proposal-explicit-resource-management)
  - [`RegExp.escape`](https://github.com/tc39/proposal-regex-escaping) marked as [shipped from V8 ~ Chromium 136](https://issues.chromium.org/issues/353856236#comment17)
  - [`Error.isError`](https://github.com/tc39/proposal-is-error) marked as [shipped from FF138](https://bugzilla.mozilla.org/show_bug.cgi?id=1952249)
  - [Explicit Resource Management](https://github.com/tc39/proposal-explicit-resource-management) features re-enabled in [Deno 2.2.10](https://github.com/denoland/deno/releases/tag/v2.2.10)
  - [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) features marked as supported from Deno 1.38.1 since it seems they were disabled in 1.38.0
  - `Iterator.prototype.{ drop, reduce, take }` methods marked as fixed in Bun 1.2.11
  - Added [NodeJS 24.0](https://github.com/nodejs/node/pull/57609) compat data mapping
  - Updated Electron 36 and added Electron 37 compat data mapping
  - Added Opera Android [88](https://forums.opera.com/topic/83800/opera-for-android-88) and [89](https://forums.opera.com/topic/84437/opera-for-android-89) compat data mapping
  - Added Oculus Quest Browser 37 compat data mapping

### [3.41.0 - 2025.03.01](https://github.com/zloirock/core-js/releases/tag/v3.41.0)
- Changes [v3.40.0...v3.41.0](https://github.com/zloirock/core-js/compare/v3.40.0...v3.41.0) (85 commits)
- [`RegExp.escape` proposal](https://github.com/tc39/proposal-regex-escaping):
  - Built-ins:
    - `RegExp.escape`
  - Moved to stable ES, [February 2025 TC39 meeting](https://github.com/tc39/proposals/commit/b81fa9bccf4b51f33de0cbe797976a84d05d4b76)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
- [`Float16` proposal](https://github.com/tc39/proposal-float16array):
  - Built-ins:
    - `Math.f16round`
    - `DataView.prototype.getFloat16`
    - `DataView.prototype.setFloat16`
  - Moved to stable ES, [February 2025 TC39 meeting](https://github.com/tc39/proposals/commit/b81fa9bccf4b51f33de0cbe797976a84d05d4b76)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [`Math.clamp` stage 1 proposal](https://github.com/tc39/proposal-math-clamp):
  - Built-ins:
    - `Math.clamp`
  - Extracted from [old `Math` extensions proposal](https://github.com/rwaldron/proposal-math-extensions), [February 2025 TC39 meeting](https://github.com/tc39/proposals/commit/0c24594aab19a50b86d0db7248cac5eb0ae35621)
  - Added arguments validation
  - Added new entries
- Added a workaround of a V8 `AsyncDisposableStack` bug, [tc39/proposal-explicit-resource-management/256](https://github.com/tc39/proposal-explicit-resource-management/issues/256)
- Compat data improvements:
  - [`DisposableStack`, `SuppressedError` and `Iterator.prototype[@@dispose]`](https://github.com/tc39/proposal-explicit-resource-management) marked as [shipped from V8 ~ Chromium 134](https://issues.chromium.org/issues/42203506#comment24)
  - [`Error.isError`](https://github.com/tc39/proposal-is-error) added and marked as [shipped from V8 ~ Chromium 134](https://issues.chromium.org/issues/382104870#comment4)
  - [`Math.f16round` and `DataView.prototype.{ getFloat16, setFloat16 }`](https://github.com/tc39/proposal-float16array) marked as [shipped from V8 ~ Chromium 135](https://issues.chromium.org/issues/42203953#comment36)
  - [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) features marked as [shipped from Safari 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes#New-Features)
  - [`JSON.parse` source text access proposal](https://github.com/tc39/proposal-json-parse-with-source) features marked as [shipped from Safari 18.4](https://developer.apple.com/documentation/safari-release-notes/safari-18_4-release-notes#New-Features)
  - [`Math.sumPrecise`](https://github.com/tc39/proposal-math-sum) marked as shipped from FF137
  - Added [Deno 2.2](https://github.com/denoland/deno/releases/tag/v2.2.0) compat data and compat data mapping
    - Explicit Resource Management features are available in V8 ~ Chromium 134, but not in Deno 2.2 based on it
  - Updated Electron 35 and added Electron 36 compat data mapping
  - Updated [Opera Android 87](https://forums.opera.com/topic/75836/opera-for-android-87) compat data mapping
  - Added Samsung Internet 28 compat data mapping
  - Added Oculus Quest Browser 36 compat data mapping

### [3.40.0 - 2025.01.08](https://github.com/zloirock/core-js/releases/tag/v3.40.0)
- Changes [v3.39.0...v3.40.0](https://github.com/zloirock/core-js/compare/v3.39.0...v3.40.0) (130 commits)
- Added [`Error.isError` stage 3 proposal](https://github.com/tc39/proposal-is-error):
  - Added built-ins:
    - `Error.isError`
  - We have no bulletproof way to polyfill this method / check if the object is an error, so it's a rather naive implementation that is marked as `.sham`
- [Explicit Resource Management stage 3 proposal](https://github.com/tc39/proposal-explicit-resource-management):
  - Updated the way async disposing of only sync disposable resources, [tc39/proposal-explicit-resource-management/218](https://github.com/tc39/proposal-explicit-resource-management/pull/218)
- [`Iterator` sequencing stage 2.7 proposal](https://github.com/tc39/proposal-iterator-sequencing):
  - Reuse `IteratorResult` objects when possible, [tc39/proposal-iterator-sequencing/17](https://github.com/tc39/proposal-iterator-sequencing/issues/17), [tc39/proposal-iterator-sequencing/18](https://github.com/tc39/proposal-iterator-sequencing/pull/18), December 2024 TC39 meeting
- Added a fix of [V8 < 12.8](https://issues.chromium.org/issues/351332634) / [NodeJS < 22.10](https://github.com/nodejs/node/pull/54883) bug with handling infinite length of set-like objects in `Set` methods
- Optimized `DataView.prototype.{ getFloat16, setFloat16 }` performance, [#1379](https://github.com/zloirock/core-js/pull/1379), thanks [**@LeviPesin**](https://github.com/LeviPesin)
- Dropped unneeded feature detection of non-standard `%TypedArray%.prototype.toSpliced`
- Dropped possible re-usage of some non-standard / early stage features (like `Math.scale`) available on global
- Some other minor improvements
- Compat data improvements:
  - [`RegExp.escape`](https://github.com/tc39/proposal-regex-escaping) marked as shipped from Safari 18.2
  - [`Promise.try`](https://github.com/tc39/proposal-promise-try) marked as shipped from Safari 18.2
  - [`Math.f16round` and `DataView.prototype.{ getFloat16, setFloat16 }`](https://github.com/tc39/proposal-float16array) marked as shipped from Safari 18.2
  - [`Uint8Array` to / from base64 and hex proposal](https://github.com/tc39/proposal-arraybuffer-base64) methods marked as shipped from Safari 18.2
  - [`JSON.parse` source text access proposal](https://github.com/tc39/proposal-json-parse-with-source) features marked as [shipped from FF135](https://bugzilla.mozilla.org/show_bug.cgi?id=1934622)
  - [`RegExp.escape`](https://github.com/tc39/proposal-regex-escaping) marked as shipped [from FF134](https://bugzilla.mozilla.org/show_bug.cgi?id=1918235)
  - [`Promise.try`](https://github.com/tc39/proposal-promise-try) marked as shipped from FF134
  - [`Symbol.dispose`, `Symbol.asyncDispose` and `Iterator.prototype[@@dispose]`](https://github.com/tc39/proposal-explicit-resource-management) marked as shipped from FF135
  - [`JSON.parse` source text access proposal](https://github.com/tc39/proposal-json-parse-with-source) features marked as shipped from Bun 1.1.43
  - Fixed NodeJS version where `URL.parse` was added - 22.1 instead of 22.0
  - Added [Deno 2.1](https://github.com/denoland/deno/releases/tag/v2.1.0) compat data mapping
  - Added [Rhino 1.8.0](https://github.com/mozilla/rhino/releases/tag/Rhino1_8_0_Release) compat data with significant number of modern features
  - Added Electron 35 compat data mapping
  - Updated Opera 115+ compat data mapping
  - Added Opera Android [86](https://forums.opera.com/topic/75006/opera-for-android-86) and 87 compat data mapping

### [3.39.0 - 2024.10.31](https://github.com/zloirock/core-js/releases/tag/v3.39.0)
- Changes [v3.38.1...v3.39.0](https://github.com/zloirock/core-js/compare/v3.38.1...v3.39.0)
- [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers):
  - Built-ins:
    - `Iterator`
      - `Iterator.from`
      - `Iterator.prototype.drop`
      - `Iterator.prototype.every`
      - `Iterator.prototype.filter`
      - `Iterator.prototype.find`
      - `Iterator.prototype.flatMap`
      - `Iterator.prototype.forEach`
      - `Iterator.prototype.map`
      - `Iterator.prototype.reduce`
      - `Iterator.prototype.some`
      - `Iterator.prototype.take`
      - `Iterator.prototype.toArray`
      - `Iterator.prototype[@@toStringTag]`
  - Moved to stable ES, [October 2024 TC39 meeting](https://github.com/tc39/proposal-iterator-helpers/issues/284#event-14549961807)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [`Promise.try`](https://github.com/tc39/proposal-promise-try):
  - Built-ins:
    - `Promise.try`
  - Moved to stable ES, [October 2024 TC39 meeting](https://github.com/tc39/proposal-promise-try/commit/53d3351687274952b3b88f3ad024d9d68a9c1c93)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
  - Fixed `/actual|full/promise/try` entries for the callback arguments support
- [`Math.sumPrecise` proposal](https://github.com/tc39/proposal-math-sum):
  - Built-ins:
    - `Math.sumPrecise`
  - Moved to stage 3, [October 2024 TC39 meeting](https://github.com/tc39/proposal-math-sum/issues/19)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- Added [`Iterator` sequencing stage 2.7 proposal](https://github.com/tc39/proposal-iterator-sequencing):
  - Added built-ins:
    - `Iterator.concat`
- [`Map` upsert stage 2 proposal](https://github.com/tc39/proposal-upsert):
  - [Updated to the new API following the October 2024 TC39 meeting](https://github.com/tc39/proposal-upsert/pull/58)
  - Added built-ins:
    - `Map.prototype.getOrInsert`
    - `Map.prototype.getOrInsertComputed`
    - `WeakMap.prototype.getOrInsert`
    - `WeakMap.prototype.getOrInsertComputed`
- [Extractors proposal](https://github.com/tc39/proposal-extractors) moved to stage 2, [October 2024 TC39 meeting](https://github.com/tc39/proposals/commit/11bc489049fc5ce59b21e98a670a84f153a29a80)
- Usage of `@@species` pattern removed from `%TypedArray%` and `ArrayBuffer` methods, [tc39/ecma262/3450](https://github.com/tc39/ecma262/pull/3450):
  - Built-ins:
    - `%TypedArray%.prototype.filter`
    - `%TypedArray%.prototype.filterReject`
    - `%TypedArray%.prototype.map`
    - `%TypedArray%.prototype.slice`
    - `%TypedArray%.prototype.subarray`
    - `ArrayBuffer.prototype.slice`
- Some other minor improvements
- Compat data improvements:
  - [`Uint8Array` to / from base64 and hex proposal](https://github.com/tc39/proposal-arraybuffer-base64) methods marked as [shipped from FF133](https://bugzilla.mozilla.org/show_bug.cgi?id=1917885#c9)
  - Added [NodeJS 23.0](https://nodejs.org/en/blog/release/v23.0.0) compat data mapping
  - `self` descriptor [is fixed](https://github.com/denoland/deno/issues/24683) in Deno 1.46.0
  - Added Deno [1.46](https://github.com/denoland/deno/releases/tag/v1.46.0) and [2.0](https://github.com/denoland/deno/releases/tag/v2.0.0) compat data mapping
  - [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) methods marked as [shipped from Bun 1.1.31](https://github.com/oven-sh/bun/pull/14455)
  - Added Electron 34 and updated Electron 33 compat data mapping
  - Added [Opera Android 85](https://forums.opera.com/topic/74256/opera-for-android-85) compat data mapping
  - Added Oculus Quest Browser 35 compat data mapping

### [3.38.1 - 2024.08.20](https://github.com/zloirock/core-js/releases/tag/v3.38.1)
- Changes [v3.38.0...v3.38.1](https://github.com/zloirock/core-js/compare/v3.38.0...v3.38.1)
- Fixed some cases of `URLSearchParams` percent decoding, [#1357](https://github.com/zloirock/core-js/issues/1357), [#1361](https://github.com/zloirock/core-js/pull/1361), thanks [**@slowcheetah**](https://github.com/slowcheetah)
- Some stylistic changes and minor optimizations
- Compat data improvements:
  - [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) methods marked as [shipped from FF131](https://bugzilla.mozilla.org/show_bug.cgi?id=1896390)
  - [`Math.f16round` and `DataView.prototype.{ getFloat16, setFloat16 }`](https://github.com/tc39/proposal-float16array) marked as shipped from Bun 1.1.23
  - [`RegExp.escape`](https://github.com/tc39/proposal-regex-escaping) marked as shipped from Bun 1.1.22
  - [`Promise.try`](https://github.com/tc39/proposal-promise-try) marked as shipped from Bun 1.1.22
  - [`Uint8Array` to / from base64 and hex proposal](https://github.com/tc39/proposal-arraybuffer-base64) methods marked as shipped from Bun 1.1.22
  - Added [Hermes 0.13](https://github.com/facebook/hermes/releases/tag/v0.13.0) compat data, similar to React Native 0.75 Hermes
  - Added [Opera Android 84](https://forums.opera.com/topic/73545/opera-for-android-84) compat data mapping

### [3.38.0 - 2024.08.05](https://github.com/zloirock/core-js/releases/tag/v3.38.0)
- Changes [v3.37.1...v3.38.0](https://github.com/zloirock/core-js/compare/v3.37.1...v3.38.0)
- [`RegExp.escape` proposal](https://github.com/tc39/proposal-regex-escaping):
  - Built-ins:
    - `RegExp.escape`
  - Moved to stage 3, [June 2024](https://github.com/tc39/proposals/commit/4b8ee265248abfa2c88ed71b3c541ddd5a2eaffe) and [July 2024](https://github.com/tc39/proposals/commit/bdb2eea6c5e41a52f2d6047d7de1a31b5d188c4f) TC39 meetings
  - Updated the way of escaping, [regex-escaping/77](https://github.com/tc39/proposal-regex-escaping/pull/77)
  - Throw an error on non-strings, [regex-escaping/58](https://github.com/tc39/proposal-regex-escaping/pull/58)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- [`Promise.try` proposal](https://github.com/tc39/proposal-promise-try):
  - Built-ins:
    - `Promise.try`
  - Moved to stage 3, [June 2024 TC39 meeting](https://github.com/tc39/proposals/commit/de20984cd7f7bc616682c557cb839abc100422cb)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
- [`Uint8Array` to / from base64 and hex stage 3 proposal](https://github.com/tc39/proposal-arraybuffer-base64):
  - Built-ins:
    - `Uint8Array.fromBase64`
    - `Uint8Array.fromHex`
    - `Uint8Array.prototype.setFromBase64`
    - `Uint8Array.prototype.setFromHex`
    - `Uint8Array.prototype.toBase64`
    - `Uint8Array.prototype.toHex`
  - Added `Uint8Array.prototype.{ setFromBase64, setFromHex }` methods
  - Added `Uint8Array.fromBase64` and `Uint8Array.prototype.setFromBase64` `lastChunkHandling` option, [proposal-arraybuffer-base64/33](https://github.com/tc39/proposal-arraybuffer-base64/pull/33)
  - Added `Uint8Array.prototype.toBase64` `omitPadding` option, [proposal-arraybuffer-base64/60](https://github.com/tc39/proposal-arraybuffer-base64/pull/60)
  - Added throwing a `TypeError` on arrays backed by detached buffers
  - Unconditional forced replacement changed to feature detection
- Fixed `RegExp` named capture groups polyfill in combination with non-capturing groups, [#1352](https://github.com/zloirock/core-js/pull/1352), thanks [**@Ulop**](https://github.com/Ulop)
- Improved some cases of environment detection
- Uses [`process.getBuiltinModule`](https://nodejs.org/docs/latest/api/process.html#processgetbuiltinmoduleid) for getting built-in NodeJS modules where it's available
- Uses `https` instead of `http` in `URL` constructor feature detection to avoid extra notifications from some overly vigilant security scanners, [#1345](https://github.com/zloirock/core-js/issues/1345)
- Some minor optimizations
- Updated `browserslist` in `core-js-compat` dependencies that fixes an upstream issue with incorrect interpretation of some `browserslist` queries, [#1344](https://github.com/zloirock/core-js/issues/1344), [browserslist/829](https://github.com/browserslist/browserslist/issues/829), [browserslist/836](https://github.com/browserslist/browserslist/pull/836)
- Compat data improvements:
  - Added [Safari 18.0](https://webkit.org/blog/15443/news-from-wwdc24-webkit-in-safari-18-beta/) compat data:
    - Fixed [`Object.groupBy` and `Map.groupBy`](https://github.com/tc39/proposal-array-grouping) to [work for non-objects](https://bugs.webkit.org/show_bug.cgi?id=271524)
    - Fixed [throwing a `RangeError` if `Set` methods are called on an object with negative size property](https://bugs.webkit.org/show_bug.cgi?id=267494)
    - Fixed [`Set.prototype.symmetricDifference` to call `this.has` in each iteration](https://bugs.webkit.org/show_bug.cgi?id=272679)
    - Fixed [`Array.fromAsync`](https://github.com/tc39/proposal-array-from-async) to [not call the `Array` constructor twice](https://bugs.webkit.org/show_bug.cgi?id=271703)
    - Added [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse)
  - [`Math.f16round` and `DataView.prototype.{ getFloat16, setFloat16 }`](https://github.com/tc39/proposal-float16array) marked as [shipped from FF129](https://bugzilla.mozilla.org/show_bug.cgi?id=1903329)
  - [`Symbol.asyncDispose`](https://github.com/tc39/proposal-explicit-resource-management) added and marked as supported from V8 ~ Chromium 127
  - [`Promise.try`](https://github.com/tc39/proposal-promise-try) added and marked as supported [from V8 ~ Chromium 128](https://chromestatus.com/feature/6315704705089536)
  - Added Deno [1.44](https://github.com/denoland/deno/releases/tag/v1.44.0) and [1.45](https://github.com/denoland/deno/releases/tag/v1.45.0) compat data mapping
  - `self` descriptor [is broken in Deno 1.45.3](https://github.com/denoland/deno/issues/24683) (again)
  - Added Electron 32 and 33 compat data mapping
  - Added [Opera Android 83](https://forums.opera.com/topic/72570/opera-for-android-83) compat data mapping
  - Added Samsung Internet 27 compat data mapping
  - Added Oculus Quest Browser 34 compat data mapping

### [3.37.1 - 2024.05.14](https://github.com/zloirock/core-js/releases/tag/v3.37.1)
- Changes [v3.37.0...v3.37.1](https://github.com/zloirock/core-js/compare/v3.37.0...v3.37.1)
- Fixed [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse) feature detection for some specific cases
- Compat data improvements:
  - [`Set` methods proposal](https://github.com/tc39/proposal-set-methods) added and marked as [supported from FF 127](https://bugzilla.mozilla.org/show_bug.cgi?id=1868423)
  - [`Symbol.dispose`](https://github.com/tc39/proposal-explicit-resource-management) added and marked as supported from V8 ~ Chromium 125
  - [`Math.f16round` and `DataView.prototype.{ getFloat16, setFloat16 }`](https://github.com/tc39/proposal-float16array) added and marked as [supported from Deno 1.43](https://github.com/denoland/deno/pull/23490)
  - [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse) added and marked as [supported from Chromium 126](https://chromestatus.com/feature/6301071388704768)
  - [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse) added and marked as [supported from NodeJS 22.0](https://github.com/nodejs/node/pull/52280)
  - [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse) added and marked as [supported from Deno 1.43](https://github.com/denoland/deno/pull/23318)
  - Added [Rhino 1.7.15](https://github.com/mozilla/rhino/releases/tag/Rhino1_7_15_Release) compat data, many features marked as supported
  - Added [NodeJS 22.0](https://nodejs.org/en/blog/release/v22.0.0) compat data mapping
  - Added [Deno 1.43](https://github.com/denoland/deno/releases/tag/v1.43.0) compat data mapping
  - Added Electron 31 compat data mapping
  - Updated [Opera Android 82](https://forums.opera.com/topic/71513/opera-for-android-82) compat data mapping
  - Added Samsung Internet 26 compat data mapping
  - Added Oculus Quest Browser 33 compat data mapping

### [3.37.0 - 2024.04.17](https://github.com/zloirock/core-js/releases/tag/v3.37.0)
- Changes [v3.36.1...v3.37.0](https://github.com/zloirock/core-js/compare/v3.36.1...v3.37.0)
- [New `Set` methods proposal](https://github.com/tc39/proposal-set-methods):
  - Built-ins:
    - `Set.prototype.intersection`
    - `Set.prototype.union`
    - `Set.prototype.difference`
    - `Set.prototype.symmetricDifference`
    - `Set.prototype.isSubsetOf`
    - `Set.prototype.isSupersetOf`
    - `Set.prototype.isDisjointFrom`
  - Moved to stable ES, [April 2024 TC39 meeting](https://github.com/tc39/proposals/commit/bda5a6bccbaca183e193f9e680889ea5b5462ce4)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [Explicit Resource Management stage 3 proposal](https://github.com/tc39/proposal-explicit-resource-management):
  - Some minor updates like [explicit-resource-management/217](https://github.com/tc39/proposal-explicit-resource-management/pull/217)
- Added [`Math.sumPrecise` stage 2.7 proposal](https://github.com/tc39/proposal-math-sum/):
  - Built-ins:
    - `Math.sumPrecise`
- [`Promise.try` proposal](https://github.com/tc39/proposal-promise-try):
  - Built-ins:
    - `Promise.try`
  - Added optional arguments support, [promise-try/16](https://github.com/tc39/proposal-promise-try/pull/16)
  - Moved to stage 2.7, [April 2024 TC39 meeting](https://github.com/tc39/proposals/commit/301fc9c7eef2344d2b443f32a9c24ecd5fbdbec0)
- [`RegExp.escape` stage 2 proposal](https://github.com/tc39/proposal-regex-escaping):
  - Moved to hex-escape semantics, [regex-escaping/67](https://github.com/tc39/proposal-regex-escaping/pull/67)
    - It's not the final change of the way of escaping, waiting for [regex-escaping/77](https://github.com/tc39/proposal-regex-escaping/pull/77) soon
- [Pattern matching stage 1 proposal](https://github.com/tc39/proposal-pattern-matching):
  - Built-ins:
    - `Symbol.customMatcher`
  - Once again, [the used well-known symbol was renamed](https://github.com/tc39/proposal-pattern-matching/pull/295)
  - Added new entries for that
- Added [Extractors stage 1 proposal](https://github.com/tc39/proposal-extractors):
  - Built-ins:
    - `Symbol.customMatcher`
  - Since the `Symbol.customMatcher` well-known symbol from the pattern matching proposal is also used in the exactors proposal, added an entry also for this proposal
- Added [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse), [url/825](https://github.com/whatwg/url/pull/825)
- Engines bugs fixes:
  - Added a fix of [Safari `{ Object, Map }.groupBy` bug that does not support iterable primitives](https://bugs.webkit.org/show_bug.cgi?id=271524)
  - Added a fix of [Safari bug with double call of constructor in `Array.fromAsync`](https://bugs.webkit.org/show_bug.cgi?id=271703)
- Compat data improvements:
  - [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse) added and marked as supported [from FF 126](https://bugzilla.mozilla.org/show_bug.cgi?id=1887611)
  - [`URL.parse`](https://url.spec.whatwg.org/#dom-url-parse) added and marked as supported [from Bun 1.1.4](https://github.com/oven-sh/bun/pull/10129)
  - [`URL.canParse`](https://url.spec.whatwg.org/#dom-url-canparse) fixed and marked as supported [from Bun 1.1.0](https://github.com/oven-sh/bun/pull/9710)
  - [New `Set` methods](https://github.com/tc39/proposal-set-methods) fixed in JavaScriptCore and marked as supported from Bun 1.1.1
  - Added Opera Android 82 compat data mapping

### [3.36.1 - 2024.03.19](https://github.com/zloirock/core-js/releases/tag/v3.36.1)
- Changes [v3.36.0...v3.36.1](https://github.com/zloirock/core-js/compare/v3.36.0...v3.36.1)
- Fixed some validation cases in `Object.setPrototypeOf`, [#1329](https://github.com/zloirock/core-js/issues/1329), thanks [**@stonechoe**](https://github.com/stonechoe)
- Fixed the order of validations in `Array.from`, [#1331](https://github.com/zloirock/core-js/pull/1331), thanks [**@stonechoe**](https://github.com/stonechoe)
- Added a fix of [Bun `queueMicrotask` arity](https://github.com/oven-sh/bun/issues/9249)
- Added a fix of [Bun `URL.canParse` arity](https://github.com/oven-sh/bun/issues/9250)
- Added a fix of Bun `SuppressedError` [extra arguments support](https://github.com/oven-sh/bun/issues/9283) and [arity](https://github.com/oven-sh/bun/issues/9282)
- Compat data improvements:
  - [`value` argument of `URLSearchParams.prototype.{ has, delete }`](https://url.spec.whatwg.org/#dom-urlsearchparams-delete) marked as supported [from Bun 1.0.31](https://github.com/oven-sh/bun/issues/9263)
  - Added React Native 0.74 Hermes compat data, `Array.prototype.{ toSpliced, toReversed, with }` and `atob` marked as supported
  - Added Deno 1.41.3 compat data mapping
  - Added Opera Android 81 compat data mapping
  - Added Samsung Internet 25 compat data mapping
  - Added Oculus Quest Browser 32 compat data mapping
  - Updated Electron 30 compat data mapping

### [3.36.0 - 2024.02.14](https://github.com/zloirock/core-js/releases/tag/v3.36.0)
- [`ArrayBuffer.prototype.transfer` and friends proposal](https://github.com/tc39/proposal-arraybuffer-transfer):
  - Built-ins:
    - `ArrayBuffer.prototype.detached`
    - `ArrayBuffer.prototype.transfer`
    - `ArrayBuffer.prototype.transferToFixedLength`
  - Moved to stable ES, [February 2024 TC39 meeting](https://github.com/tc39/proposals/commit/c84d3dde9a7d8ee4410ffa28624fc4c39247faca)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [`Uint8Array` to / from base64 and hex proposal](https://github.com/tc39/proposal-arraybuffer-base64):
  - Methods:
    - `Uint8Array.fromBase64`
    - `Uint8Array.fromHex`
    - `Uint8Array.prototype.toBase64`
    - `Uint8Array.prototype.toHex`
  - Moved to stage 3, [February 2024 TC39 meeting](https://github.com/tc39/proposals/commit/278ab28b8f849f2110d770e7b034b7ef59f14daf)
  - Added `/actual/` namespace entries
  - Skipped adding new methods of writing to existing arrays to clarification some moments
- [`Promise.try` proposal](https://github.com/tc39/proposal-promise-try) has been resurrected and moved to stage 2, [February 2024 TC39 meeting](https://github.com/tc39/proposal-promise-try/issues/15)
- Added an entry point for [the new TC39 proposals stage](https://tc39.es/process-document/) - `core-js/stage/2.7` - still empty
- Fixed regression in `Set.prototype.intersection` feature detection
- Fixed a missed check in `Array.prototype.{ indexOf, lastIndexOf, includes }`, [#1325](https://github.com/zloirock/core-js/issues/1325), thanks [**@stonechoe**](https://github.com/stonechoe)
- Fixed a missed check in `Array.prototype.{ reduce, reduceRight }`, [#1327](https://github.com/zloirock/core-js/issues/1327), thanks [**@stonechoe**](https://github.com/stonechoe)
- Fixed `Array.from` and some other methods with proxy targets, [#1322](https://github.com/zloirock/core-js/issues/1322), thanks [**@stonechoe**](https://github.com/stonechoe)
- Fixed dependencies loading for modules from `ArrayBuffer.prototype.transfer` and friends proposal in some specific cases in IE10-
- Dropped context workaround from collection static methods entries since with current methods semantic it's no longer required
- Added instance methods polyfills to entries of collections static methods that produce collection instances
- Added missed `Date.prototype.toJSON` to `JSON.stringify` entries dependencies
- Added debugging info in some missed cases
- Compat data improvements:
  - [`{ Map, Object }.groupBy`](https://github.com/tc39/proposal-array-grouping), [`Promise.withResolvers`](https://github.com/tc39/proposal-promise-with-resolvers), [`ArrayBuffer.prototype.transfer` and friends](https://github.com/tc39/proposal-arraybuffer-transfer) marked as supported from [Safari 17.4](https://developer.apple.com/documentation/safari-release-notes/safari-17_4-release-notes#JavaScript)
  - [New `Set` methods](https://github.com/tc39/proposal-set-methods) [fixed](https://bugs.chromium.org/p/v8/issues/detail?id=14559#c4) and marked as supported from V8 ~ Chrome 123
  - Added [Deno 1.40](https://deno.com/blog/v1.40) compat data mapping
  - `Symbol.metadata` marked as supported from [Deno 1.40.4](https://github.com/denoland/deno/releases/tag/v1.40.4)
  - Updated Electron 30 compat data mapping

### [3.35.1 - 2024.01.21](https://github.com/zloirock/core-js/releases/tag/v3.35.1)
- Fixed internal `ToLength` operation with bigints, [#1318](https://github.com/zloirock/core-js/issues/1318)
- Removed significant redundant code from `String.prototype.split` polyfill
- Fixed setting names of methods with symbol keys in some old engines
- Minor fix of prototype methods export logic in the pure version
- Compat data improvements:
  - [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) methods marked as supported from V8 ~ Chrome 122
  - Note that V8 ~ Chrome 122 add [`Set` methods](https://github.com/tc39/proposal-set-methods), but they have [a bug](https://bugs.chromium.org/p/v8/issues/detail?id=14559) [similar to Safari](https://bugs.webkit.org/show_bug.cgi?id=267494)
  - `self` marked as fixed from Bun 1.0.22
  - [`SuppressedError` and `Symbol.{ dispose, asyncDispose }`](https://github.com/tc39/proposal-explicit-resource-management) marked as [supported from Bun 1.0.23](https://bun.sh/blog/bun-v1.0.23#resource-management-is-now-supported)
  - Added Oculus Quest Browser 31 compat data mapping
  - Updated Electron 29 and added Electron 30 compat data mapping

### [3.35.0 - 2023.12.29](https://github.com/zloirock/core-js/releases/tag/v3.35.0)
- [`{ Map, Set, WeakMap, WeakSet }.{ from, of }`](https://github.com/tc39/proposal-setmap-offrom) became non-generic, following [this](https://github.com/tc39/proposal-setmap-offrom/issues/16#issuecomment-1843346541) and some other notes. Now they can be invoked without `this`, but no longer return subclass instances
- Fixed handling some cases of non-enumerable symbol keys from `Symbol` polyfill
- Removed unneeded NodeJS domains-related logic from `queueMicrotask` polyfill
- Fixed subclassing of wrapped `ArrayBuffer`
- Refactoring, many different minor optimizations
- Compat data improvements:
  - [`Array.fromAsync`](https://github.com/tc39/proposal-array-from-async) marked as [supported from V8 ~ Chrome 121](https://bugs.chromium.org/p/v8/issues/detail?id=13321#c13)
  - It seems that the ancient [`Array.prototype.push` bug](https://bugs.chromium.org/p/v8/issues/detail?id=12681) is fixed in V8 ~ Chrome 122 (Hallelujah!)
  - [`ArrayBuffer.prototype.transfer` and friends proposal](https://github.com/tc39/proposal-arraybuffer-transfer) features marked as [supported from FF 122](https://bugzilla.mozilla.org/show_bug.cgi?id=1865103#c8) and Bun 1.0.19
  - [`Object.groupBy` and `Map.groupBy`](https://github.com/tc39/proposal-array-grouping) marked as supported from Bun 1.0.19
  - Since [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) methods are still not disabled in Deno, the web compatibility issue why it was disabled in Chromium makes no sense for Deno and fixed in the spec, they marked as supported from Deno 1.37
  - Added Opera Android 80 and updated [Opera Android 79](https://forums.opera.com/topic/68490/opera-for-android-79) compat data mapping
  - Added Samsung Internet 24 compat data mapping

### [3.34.0 - 2023.12.06](https://github.com/zloirock/core-js/releases/tag/v3.34.0)
- [`Array` grouping proposal](https://github.com/tc39/proposal-array-grouping):
  - Methods:
    - `Object.groupBy`
    - `Map.groupBy`
  - Moved to stable ES, [November 2023 TC39 meeting](https://github.com/tc39/proposal-array-grouping/issues/60)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [`Promise.withResolvers` proposal](https://github.com/tc39/proposal-promise-with-resolvers):
  - Method:
    - `Promise.withResolvers`
  - Moved to stable ES, [November 2023 TC39 meeting](https://twitter.com/robpalmer2/status/1729216597623976407)
  - Added `es.` namespace module, `/es/` and `/stable/` namespaces entries
- Fixed a web incompatibility issue of [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers), [proposal-iterator-helpers/287](https://github.com/tc39/proposal-iterator-helpers/pull/287) and some following changes, November 2023 TC39 meeting
- Added [`Uint8Array` to / from base64 and hex stage 2 proposal](https://github.com/tc39/proposal-arraybuffer-base64):
  - Methods:
    - `Uint8Array.fromBase64`
    - `Uint8Array.fromHex`
    - `Uint8Array.prototype.toBase64`
    - `Uint8Array.prototype.toHex`
- Relaxed some specific cases of [`Number.fromString`](https://github.com/tc39/proposal-number-fromstring) validation before clarification of [proposal-number-fromstring/24](https://github.com/tc39/proposal-number-fromstring/issues/24)
- Fixed `@@toStringTag` property descriptors on DOM collections, [#1312](https://github.com/zloirock/core-js/issues/1312)
- Fixed the order of arguments validation in `Array` iteration methods, [#1313](https://github.com/zloirock/core-js/issues/1313)
- Some minor `atob` / `btoa` improvements
- Compat data improvements:
  - [`Promise.withResolvers`](https://github.com/tc39/proposal-promise-with-resolvers) marked as shipped from FF121

### [3.33.3 - 2023.11.20](https://github.com/zloirock/core-js/releases/tag/v3.33.3)
- Fixed an issue getting the global object on Duktape, [#1303](https://github.com/zloirock/core-js/issues/1303)
- Avoid sharing internal `[[DedentMap]]` from [`String.dedent` proposal](https://github.com/tc39/proposal-string-dedent) between `core-js` instances before stabilization of the proposal
- Some internal untangling
- Compat data improvements:
  - Added [Deno 1.38](https://deno.com/blog/v1.38) compat data mapping
  - [`Array.fromAsync`](https://github.com/tc39/proposal-array-from-async) marked as [supported from Deno 1.38](https://github.com/denoland/deno/pull/21048)
  - [`Symbol.{ dispose, asyncDispose }`](https://github.com/tc39/proposal-explicit-resource-management) marked as [supported from Deno 1.38](https://github.com/denoland/deno/pull/20845)
  - Added Opera Android 79 compat data mapping
  - Added Oculus Quest Browser 30 compat data mapping
  - Updated Electron 28 and 29 compat data mapping

### [3.33.2 - 2023.10.31](https://github.com/zloirock/core-js/releases/tag/v3.33.2)
- Simplified `structuredClone` polyfill, avoided second tree pass in cases of transferring
- Added support of [`SuppressedError`](https://github.com/tc39/proposal-explicit-resource-management#the-suppressederror-error) to `structuredClone` polyfill
- Removed unspecified unnecessary `ArrayBuffer` and `DataView` dependencies of `structuredClone` lack of which could cause errors in some entries in IE10-
- Fixed handling of fractional number part in [`Number.fromString`](https://github.com/tc39/proposal-number-fromstring)
- Compat data improvements:
  - [`URL.canParse`](https://url.spec.whatwg.org/#dom-url-canparse) marked as [supported from Chromium 120](https://bugs.chromium.org/p/chromium/issues/detail?id=1425839)
  - Updated Opera Android 78 compat data mapping
  - Added Electron 29 compat data mapping

### [3.33.1 - 2023.10.20](https://github.com/zloirock/core-js/releases/tag/v3.33.1)
- Added one more workaround of possible error with `Symbol` polyfill on global object, [#1289](https://github.com/zloirock/core-js/issues/1289#issuecomment-1768411444)
- Directly specified `type: commonjs` in `package.json` of all packages to avoid potential breakage in future Node versions, see [this issue](https://github.com/nodejs/TSC/issues/1445)
- Prevented potential issue with lack of some dependencies after automatic optimization polyfills of some methods in the pure version
- Some minor internal fixes and optimizations
- Compat data improvements:
  - [`String.prototype.{ isWellFormed, toWellFormed }`](https://github.com/tc39/proposal-is-usv-string) marked as [supported from FF119](https://bugzilla.mozilla.org/show_bug.cgi?id=1850755)
  - Added React Native 0.73 Hermes compat data, mainly fixes of [some issues](https://github.com/facebook/hermes/issues/770)
  - Added [NodeJS 21.0 compat data mapping](https://nodejs.org/en/blog/release/v21.0.0)

### [3.33.0 - 2023.10.02](https://github.com/zloirock/core-js/releases/tag/v3.33.0)
- Re-introduced [`RegExp` escaping stage 2 proposal](https://github.com/tc39/proposal-regex-escaping), September 2023 TC39 meeting:
  - Added `RegExp.escape` method with the new set of symbols for escaping
  - Some years ago, it was presented in `core-js`, but it was removed after rejecting the old version of this proposal
- Added [`ArrayBuffer.prototype.{ transfer, transferToFixedLength }`](https://github.com/tc39/proposal-arraybuffer-transfer) and support transferring of `ArrayBuffer`s via [`structuredClone`](https://html.spec.whatwg.org/multipage/structured-data.html#dom-structuredclone) to engines with `MessageChannel`
- Optimized [`Math.f16round`](https://github.com/tc39/proposal-float16array) polyfill
- Fixed [some conversion cases](https://github.com/petamoriken/float16/issues/1046) of [`Math.f16round` and `DataView.prototype.{ getFloat16, setFloat16 }`](https://github.com/tc39/proposal-float16array)
- Fully forced polyfilling of [the TC39 `Observable` proposal](https://github.com/tc39/proposal-observable) because of incompatibility with [the new WHATWG `Observable` proposal](https://github.com/WICG/observable)
- Added an extra workaround of errors with exotic environment objects in `Symbol` polyfill, [#1289](https://github.com/zloirock/core-js/issues/1289)
- Some minor fixes and stylistic changes
- Compat data improvements:
  - V8 unshipped [`Iterator` helpers](https://github.com/tc39/proposal-iterator-helpers) because of [some Web compatibility issues](https://github.com/tc39/proposal-iterator-helpers/issues/286)
  - [`Promise.withResolvers`](https://github.com/tc39/proposal-promise-with-resolvers) marked as [supported from V8 ~ Chrome 119](https://chromestatus.com/feature/5810984110784512)
  - [`Array` grouping proposal](https://github.com/tc39/proposal-array-grouping) features marked as [supported from FF119](https://bugzilla.mozilla.org/show_bug.cgi?id=1792650#c9)
  - [`value` argument of `URLSearchParams.prototype.{ has, delete }`](https://url.spec.whatwg.org/#dom-urlsearchparams-delete) marked as properly supported from V8 ~ Chrome 118
  - [`URL.canParse`](https://url.spec.whatwg.org/#dom-url-canparse) and [`URLSearchParams.prototype.size`](https://url.spec.whatwg.org/#dom-urlsearchparams-size) marked as [supported from Bun 1.0.2](https://github.com/oven-sh/bun/releases/tag/bun-v1.0.2)
  - Added Deno 1.37 compat data mapping
  - Added Electron 28 compat data mapping
  - Added Opera Android 78 compat data mapping

### [3.32.2 - 2023.09.07](https://github.com/zloirock/core-js/releases/tag/v3.32.2)
- Fixed `structuredClone` feature detection `core-js@3.32.1` bug, [#1288](https://github.com/zloirock/core-js/issues/1288)
- Added a workaround of old WebKit + `eval` bug, [#1287](https://github.com/zloirock/core-js/pull/1287)
- Compat data improvements:
  - Added Samsung Internet 23 compat data mapping
  - Added Quest Browser 29 compat data mapping

### [3.32.1 - 2023.08.19](https://github.com/zloirock/core-js/releases/tag/v3.32.1)
- Fixed some cases of IEEE754 rounding, [#1279](https://github.com/zloirock/core-js/issues/1279), thanks [**@petamoriken**](https://github.com/petamoriken)
- Prevented injection `process` polyfill to `core-js` via some bundlers or `esm.sh`, [#1277](https://github.com/zloirock/core-js/issues/1277)
- Some minor fixes and stylistic changes
- Compat data improvements:
  - [`Promise.withResolvers`](https://github.com/tc39/proposal-promise-with-resolvers) marked as supported [from Bun 0.7.1](https://bun.sh/blog/bun-v0.7.1#bun-ismainthread-and-promise-withresolvers)
  - Added Opera Android 77 compat data mapping
  - Updated Electron 27 compat data mapping

### [3.32.0 - 2023.07.28](https://github.com/zloirock/core-js/releases/tag/v3.32.0)
- [`Array` grouping proposal](https://github.com/tc39/proposal-array-grouping), July 2023 TC39 meeting updates:
  - [Moved back to stage 3](https://github.com/tc39/proposal-array-grouping/issues/54)
  - Added `/actual/` namespaces entries, unconditional forced replacement changed to feature detection
- [`Promise.withResolvers` proposal](https://github.com/tc39/proposal-promise-with-resolvers), July 2023 TC39 meeting updates:
  - [Moved to stage 3](https://github.com/tc39/proposal-promise-with-resolvers/pull/18)
  - Added `/actual/` namespaces entries, unconditional forced replacement changed to feature detection
- [`Set` methods stage 3 proposal](https://github.com/tc39/proposal-set-methods), July 2023 TC39 meeting updates:
  - Throw on negative `Set` sizes, [proposal-set-methods/88](https://github.com/tc39/proposal-set-methods/pull/88)
  - Removed `IsCallable` check in `GetKeysIterator`, [proposal-set-methods/101](https://github.com/tc39/proposal-set-methods/pull/101)
- [Iterator Helpers stage 3 proposal](https://github.com/tc39/proposal-iterator-helpers):
  - Avoid creating observable `String` wrapper objects, July 2023 TC39 meeting update, [proposal-iterator-helpers/281](https://github.com/tc39/proposal-iterator-helpers/pull/281)
  - `Iterator` is not constructible from the active function object (works as an abstract class)
- Async explicit resource management:
  - Moved back into [the initial proposal](https://github.com/tc39/proposal-explicit-resource-management) -> moved to stage 3, [proposal-explicit-resource-management/154](https://github.com/tc39/proposal-explicit-resource-management/pull/154)
  - Added `/actual/` namespace entries, unconditional forced replacement changed to feature detection
  - Ignore return value of `[@@dispose]()` method when hint is `async-dispose`, [proposal-explicit-resource-management/180](https://github.com/tc39/proposal-explicit-resource-management/pull/180)
  - Added ticks for empty resources, [proposal-explicit-resource-management/163](https://github.com/tc39/proposal-explicit-resource-management/pull/163)
- Added some methods from [`Float16Array` stage 3 proposal](https://github.com/tc39/proposal-float16array):
  - There are some reason why I don't want to add `Float16Array` right now, however, make sense to add some methods from this proposal.
  - Methods:
    - `Math.f16round`
    - `DataView.prototype.getFloat16`
    - `DataView.prototype.setFloat16`
- Added [`DataView` get / set `Uint8Clamped` methods stage 1 proposal](https://github.com/tc39/proposal-dataview-get-set-uint8clamped):
  - Methods:
    - `DataView.prototype.getUint8Clamped`
    - `DataView.prototype.setUint8Clamped`
- Used strict mode in some missed cases, [#1269](https://github.com/zloirock/core-js/issues/1269)
- Fixed [a Chromium 117 bug](https://bugs.chromium.org/p/v8/issues/detail?id=14222) in `value` argument of `URLSearchParams.prototype.{ has, delete }`
- Fixed early WebKit ~ Safari 17.0 beta `Set` methods implementation by the actual spec
- Fixed incorrect `Symbol.{ dispose, asyncDispose }` descriptors from [NodeJS 20.4](https://github.com/nodejs/node/issues/48699) / transpilers helpers / userland code
- Fixed forced polyfilling of some iterator helpers that should return wrapped iterator in the pure version
- Fixed and exposed [`AsyncIteratorPrototype` `core-js/configurator` option](https://core-js.io/docs/features/proposals/async-iterator-helpers#h-caveats), [#1268](https://github.com/zloirock/core-js/issues/1268)
- Compat data improvements:
  - Sync [`Iterator` helpers proposal](https://github.com/tc39/proposal-iterator-helpers) features marked as [supported](https://chromestatus.com/feature/5102502917177344) from V8 ~ Chrome 117
  - [`Array` grouping proposal](https://github.com/tc39/proposal-array-grouping) features marked as [supported](https://chromestatus.com/feature/5714791975878656) from V8 ~ Chrome 117
  - Mark `Symbol.{ dispose, asyncDispose }` as supported from NodeJS 20.5.0 (as mentioned above, NodeJS 20.4.0 add it, but [with incorrect descriptors](https://github.com/nodejs/node/issues/48699))
  - Added Electron 27 compat data mapping

### [3.31.1 - 2023.07.06](https://github.com/zloirock/core-js/releases/tag/v3.31.1)
- Fixed a `structuredClone` bug with cloning views of transferred buffers, [#1265](https://github.com/zloirock/core-js/issues/1265)
- Fixed the order of arguments validation in `DataView` methods
- Allowed cloning of [`Float16Array`](https://github.com/tc39/proposal-float16array) in `structuredClone`
- Compat data improvements:
  - [`Set` methods proposal](https://github.com/tc39/proposal-set-methods) marked as [supported from Safari 17.0](https://developer.apple.com/documentation/safari-release-notes/safari-17-release-notes#JavaScript)
  - New `URL` features: [`URL.canParse`](https://url.spec.whatwg.org/#dom-url-canparse), [`URLSearchParams.prototype.size`](https://url.spec.whatwg.org/#dom-urlsearchparams-size) and [`value` argument of `URLSearchParams.prototype.{ has, delete }`](https://url.spec.whatwg.org/#dom-urlsearchparams-delete) marked as [supported from Safari 17.0](https://developer.apple.com/documentation/safari-release-notes/safari-17-release-notes#Web-API)
  - `value` argument of `URLSearchParams.prototype.{ has, delete }` marked as supported from [Deno 1.35](https://github.com/denoland/deno/pull/19654)
  - `AggregateError` and well-formed `JSON.stringify` marked as [supported React Native 0.72 Hermes](https://reactnative.dev/blog/2023/06/21/0.72-metro-package-exports-symlinks#more-ecmascript-support-in-hermes)
  - Added Deno 1.35 compat data mapping
  - Added Quest Browser 28 compat data mapping
  - Added missing NodeJS 12.16-12.22 compat data mapping
  - Updated Opera Android 76 compat data mapping

### [3.31.0 - 2023.06.12](https://github.com/zloirock/core-js/releases/tag/v3.31.0)
- [Well-formed Unicode strings proposal](https://github.com/tc39/proposal-is-usv-string):
  - Methods:
    - `String.prototype.isWellFormed` method
    - `String.prototype.toWellFormed` method
  - Moved to stable ES, [May 2023 TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2023-05/may-15.md#well-formed-unicode-strings-for-stage-4)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- [`Array` grouping proposal](https://github.com/tc39/proposal-array-grouping), [May 2023 TC39 meeting updates](https://github.com/tc39/notes/blob/main/meetings/2023-05/may-16.md#arrayprototypegroup-rename-for-web-compatibility):
  - Because of the [web compat issue](https://github.com/tc39/proposal-array-grouping/issues/44), [moved from prototype to static methods](https://github.com/tc39/proposal-array-grouping/pull/47). Added:
    - `Object.groupBy` method
    - `Map.groupBy` method (with the actual semantic - with a minor difference it was present [in the collections methods stage 1 proposal](https://github.com/tc39/proposal-collection-methods))
  - Demoted to stage 2
- [Decorator Metadata proposal](https://github.com/tc39/proposal-decorator-metadata), [May 2023 TC39 meeting updates](https://github.com/tc39/notes/blob/main/meetings/2023-05/may-16.md#decorator-metadata-for-stage-3):
  - Moved to stage 3
  - Added `Function.prototype[Symbol.metadata]` (`=== null`)
  - Added `/actual/` entries
- [Iterator Helpers stage 3 proposal](https://github.com/tc39/proposal-iterator-helpers):
  - Changed `Symbol.iterator` fallback from callable check to `undefined` / `null` check, [May 2023 TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2023-05/may-16.md#iterator-helpers-should-symboliterator-fallback-be-a-callable-check-or-an-undefinednull-check), [proposal-iterator-helpers/272](https://github.com/tc39/proposal-iterator-helpers/pull/272)
  - Removed `IsCallable` check on `NextMethod`, deferring errors to `Call` site, [May 2023 TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2023-05/may-16.md#iterator-helpers-should-malformed-iterators-fail-early-or-fail-only-when-iterated), [proposal-iterator-helpers/274](https://github.com/tc39/proposal-iterator-helpers/pull/274)
- Added [`Promise.withResolvers` stage 2 proposal](https://github.com/tc39/proposal-promise-with-resolvers):
  - `Promise.withResolvers` method
- [`Symbol` predicates stage 2 proposal](https://github.com/tc39/proposal-symbol-predicates):
  - The methods renamed to end with `Symbol`, [May 2023 TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2023-05/may-15.md#symbol-predicates):
    - `Symbol.isRegistered` -> `Symbol.isRegisteredSymbol` method
    - `Symbol.isWellKnown` -> `Symbol.isWellKnownSymbol` method
- Added `value` argument of `URLSearchParams.prototype.{ has, delete }`, [url/735](https://github.com/whatwg/url/pull/735)
- Fixed some cases of increasing buffer size in `ArrayBuffer.prototype.{ transfer, transferToFixedLength }` polyfills
- Fixed awaiting async `AsyncDisposableStack.prototype.adopt` callback, [#1258](https://github.com/zloirock/core-js/issues/1258)
- Fixed `URLSearchParams#size` in ES3 engines (IE8-)
- Added a workaround in `Object.{ entries, values }` for some IE versions bug with invisible integer keys on `null`-prototype objects
- Added TypeScript definitions to `core-js-compat`, [#1235](https://github.com/zloirock/core-js/issues/1235), thanks [**@susnux**](https://github.com/susnux)
- Compat data improvements:
  - [`Set.prototype.difference`](https://github.com/tc39/proposal-set-methods) that was missed in Bun because of [a bug](https://github.com/oven-sh/bun/issues/2309) added in 0.6.0
  - `Array.prototype.{ group, groupToMap }` marked as no longer supported in WebKit runtimes because of the mentioned above web compat issue. For example, it's disabled from Bun 0.6.2
  - Methods from the [change `Array` by copy proposal](https://github.com/tc39/proposal-change-array-by-copy) marked as supported from FF115
  - [`Array.fromAsync`](https://github.com/tc39/proposal-array-from-async) marked as supported from FF115
  - [`URL.canParse`](https://url.spec.whatwg.org/#dom-url-canparse) marked as supported from FF115
  - `value` argument of `URLSearchParams.prototype.{ has, delete }` marked as supported from [NodeJS 20.2.0](https://github.com/nodejs/node/pull/47885) and FF115
  - Added Deno 1.34 compat data mapping
  - Added Electron 26 compat data mapping
  - Added Samsung Internet 22 compat data mapping
  - Added Opera Android 75 and 76 compat data mapping
  - Added Quest Browser 27 compat data mapping

### [3.30.2 - 2023.05.07](https://github.com/zloirock/core-js/releases/tag/v3.30.2)
- Added a fix for a NodeJS 20.0.0 [bug](https://github.com/nodejs/node/issues/47612) with cloning `File` via `structuredClone`
- Added protection from Terser unsafe `String` optimization, [#1242](https://github.com/zloirock/core-js/issues/1242)
- Added a workaround for getting proper global object in Figma plugins, [#1231](https://github.com/zloirock/core-js/issues/1231)
- Compat data improvements:
  - Added NodeJS 20.0 compat data mapping
  - Added Deno 1.33 compat data mapping
  - [`URL.canParse`](https://url.spec.whatwg.org/#dom-url-canparse) marked as supported (fixed) from [NodeJS 20.1.0](https://github.com/nodejs/node/pull/47513) and [Deno 1.33.2](https://github.com/denoland/deno/pull/18896)

### [3.30.1 - 2023.04.14](https://github.com/zloirock/core-js/releases/tag/v3.30.1)
- Added a fix for a NodeJS 19.9.0 `URL.canParse` [bug](https://github.com/nodejs/node/issues/47505)
- Compat data improvements:
  - [`JSON.parse` source text access proposal](https://github.com/tc39/proposal-json-parse-with-source) features marked as [supported](https://chromestatus.com/feature/5121582673428480) from V8 ~ Chrome 114
  - [`ArrayBuffer.prototype.transfer` and friends proposal](https://github.com/tc39/proposal-arraybuffer-transfer) features marked as [supported](https://chromestatus.com/feature/5073244152922112) from V8 ~ Chrome 114
  - [`URLSearchParams.prototype.size`](https://github.com/whatwg/url/pull/734) marked as supported from V8 ~ Chrome 113

### [3.30.0 - 2023.04.04](https://github.com/zloirock/core-js/releases/tag/v3.30.0)
- Added [`URL.canParse` method](https://url.spec.whatwg.org/#dom-url-canparse), [url/763](https://github.com/whatwg/url/pull/763)
- [`Set` methods proposal](https://github.com/tc39/proposal-set-methods):
  - Removed sort from `Set.prototype.intersection`, [March 2023 TC39 meeting](https://github.com/babel/proposals/issues/87#issuecomment-1478610425), [proposal-set-methods/94](https://github.com/tc39/proposal-set-methods/pull/94)
- Iterator Helpers proposals ([sync](https://github.com/tc39/proposal-iterator-helpers), [async](https://github.com/tc39/proposal-async-iterator-helpers)):
  - Validate arguments before opening iterator, [March 2023 TC39 meeting](https://github.com/babel/proposals/issues/87#issuecomment-1478412430), [proposal-iterator-helpers/265](https://github.com/tc39/proposal-iterator-helpers/pull/265)
- Explicit Resource Management proposals ([sync](https://github.com/tc39/proposal-explicit-resource-management), [async](https://github.com/tc39/proposal-async-explicit-resource-management)):
  - `(Async)DisposableStack.prototype.move` marks the original stack as disposed, [#1226](https://github.com/zloirock/core-js/issues/1226)
  - Some simplifications like [proposal-explicit-resource-management/150](https://github.com/tc39/proposal-explicit-resource-management/pull/150)
- [`Iterator.range` proposal](https://github.com/tc39/proposal-iterator.range):
  - Moved to Stage 2, [March 2023 TC39 meeting](https://github.com/babel/proposals/issues/87#issuecomment-1480266760)
- [Decorator Metadata proposal](https://github.com/tc39/proposal-decorator-metadata):
  - Returned to usage `Symbol.metadata`, [March 2023 TC39 meeting](https://github.com/babel/proposals/issues/87#issuecomment-1478790137), [proposal-decorator-metadata/12](https://github.com/tc39/proposal-decorator-metadata/pull/12)
- Compat data improvements:
  - [`URLSearchParams.prototype.size`](https://github.com/whatwg/url/pull/734) marked as supported from FF112, NodeJS 19.8 and Deno 1.32
  - Added Safari 16.4 compat data
  - Added Deno 1.32 compat data mapping
  - Added Electron 25 and updated 24 compat data mapping
  - Added Samsung Internet 21 compat data mapping
  - Added Quest Browser 26 compat data mapping
  - Updated Opera Android 74 compat data

### [3.29.1 - 2023.03.13](https://github.com/zloirock/core-js/releases/tag/v3.29.1)
- Fixed dependencies of some entries
- Fixed `ToString` conversion / built-ins nature of some accessors
- [`String.prototype.{ isWellFormed, toWellFormed }`](https://github.com/tc39/proposal-is-usv-string) marked as supported from V8 ~ Chrome 111
- Added Opera Android 74 compat data mapping

### [3.29.0 - 2023.02.27](https://github.com/zloirock/core-js/releases/tag/v3.29.0)
- Added `URLSearchParams.prototype.size` getter, [url/734](https://github.com/whatwg/url/pull/734)
- Allowed cloning resizable `ArrayBuffer`s in the `structuredClone` polyfill
- Fixed wrong export in `/(stable|actual|full)/instance/unshift` entries, [#1207](https://github.com/zloirock/core-js/issues/1207)
- Compat data improvements:
  - [`Set` methods proposal](https://github.com/tc39/proposal-set-methods) marked as supported from Bun 0.5.7
  - `String.prototype.toWellFormed` marked as fixed from Bun 0.5.7
  - Added Deno 1.31 compat data mapping

### [3.28.0 - 2023.02.14](https://github.com/zloirock/core-js/releases/tag/v3.28.0)
- [Change `Array` by copy proposal](https://github.com/tc39/proposal-change-array-by-copy):
  - Methods:
    - `Array.prototype.toReversed`
    - `Array.prototype.toSorted`
    - `Array.prototype.toSpliced`
    - `Array.prototype.with`
    - `%TypedArray%.prototype.toReversed`
    - `%TypedArray%.prototype.toSorted`
    - `%TypedArray%.prototype.with`
  - Moved to stable ES, [January 2023 TC39 meeting](https://github.com/babel/proposals/issues/86#issuecomment-1409261397)
  - Added `es.` namespace modules, `/es/` and `/stable/` namespaces entries
- Added [`JSON.parse` source text access Stage 3 proposal](https://github.com/tc39/proposal-json-parse-with-source)
  - Methods:
    - `JSON.parse` patched to support `source` in `reviver` function arguments
    - `JSON.rawJSON`
    - `JSON.isRawJSON`
    - `JSON.stringify` patched to support `JSON.rawJSON`
- Added [`ArrayBuffer.prototype.transfer` and friends Stage 3 proposal](https://github.com/tc39/proposal-arraybuffer-transfer):
  - Built-ins:
    - `ArrayBuffer.prototype.detached`
    - `ArrayBuffer.prototype.transfer` (only in runtimes with native `structuredClone` with `ArrayBuffer` transfer support)
    - `ArrayBuffer.prototype.transferToFixedLength` (only in runtimes with native `structuredClone` with `ArrayBuffer` transfer support)
  - In backwards, in runtimes with native `ArrayBuffer.prototype.transfer`, but without proper `structuredClone`, added `ArrayBuffer` transfer support to `structuredClone` polyfill
- [Iterator Helpers](https://github.com/tc39/proposal-iterator-helpers) proposal:
  - Split into 2 ([sync](https://github.com/tc39/proposal-iterator-helpers) and [async](https://github.com/tc39/proposal-async-iterator-helpers)) proposals, async version moved back to Stage 2, [January 2023 TC39 meeting](https://github.com/babel/proposals/issues/86#issuecomment-1410926068)
  - Allowed interleaved mapping in `AsyncIterator` helpers, [proposal-iterator-helpers/262](https://github.com/tc39/proposal-iterator-helpers/pull/262)
- [Explicit Resource Management](https://github.com/tc39/proposal-explicit-resource-management) Stage 3 and [Async Explicit Resource Management](https://github.com/tc39/proposal-async-explicit-resource-management/) Stage 2 proposals:
  - `InstallErrorCause` removed from `SuppressedError`, [January 2023 TC39 meeting](https://github.com/babel/proposals/issues/86#issuecomment-1410889704), [proposal-explicit-resource-management/145](https://github.com/tc39/proposal-explicit-resource-management/pull/146)
  - Simplified internal behavior of `{ AsyncDisposableStack, DisposableStack }.prototype.use`, [proposal-explicit-resource-management/143](https://github.com/tc39/proposal-explicit-resource-management/pull/143)
- Added [`Symbol` predicates Stage 2 proposal](https://github.com/tc39/proposal-symbol-predicates)
  - Methods:
    - `Symbol.isRegistered`
    - `Symbol.isWellKnown`
- `Number.range` Stage 1 proposal and method [renamed to `Iterator.range`](https://github.com/tc39/proposal-iterator.range)
- `Function.prototype.unThis` Stage 0 proposal and method [renamed to `Function.prototype.demethodize`](https://github.com/js-choi/proposal-function-demethodize)
- Fixed [Safari `String.prototype.toWellFormed` `ToString` conversion bug](https://bugs.webkit.org/show_bug.cgi?id=251757)
- Improved some cases handling of array-replacer in `JSON.stringify` symbols handling fix
- Fixed many other old `JSON.{ parse, stringify }` bugs (numbers instead of strings as keys in replacer, handling negative zeroes, spaces, some more handling symbols cases, etc.)
- Fixed configurability and `ToString` conversion of some accessors
- Added throwing proper errors on an incorrect context in some `ArrayBuffer` and `DataView` methods
- Some minor `DataView` and `%TypedArray%` polyfills optimizations
- Added proper error on the excess number of trailing `=` in the `atob` polyfill
- Fixed theoretically possible ReDoS vulnerabilities in `String.prototype.{ trim, trimEnd, trimRight }`, `parse(Int|Float)`, `Number`, `atob`, and `URL` polyfills in some ancient engines
- Compat data improvements:
  - `RegExp.prototype.flags` marked as fixed from V8 ~ Chrome 111
  - Added Opera Android 73 compat data mapping
- Added TypeScript definitions to `core-js-builder`

### [3.27.2 - 2023.01.19](https://github.com/zloirock/core-js/releases/tag/v3.27.2)
- [`Set` methods proposal](https://github.com/tc39/proposal-set-methods) updates:
  - Closing of iterators of `Set`-like objects on early exit, [proposal-set-methods/85](https://github.com/tc39/proposal-set-methods/pull/85)
  - Some other minor internal changes
- Added one more workaround of a `webpack` dev server bug on IE global methods, [#1161](https://github.com/zloirock/core-js/issues/1161)
- Fixed possible `String.{ raw, cooked }` error with empty template array
- Used non-standard V8 `Error.captureStackTrace` instead of stack parsing in new error classes / wrappers where it's possible
- Added detection correctness of iteration to `Promise.{ allSettled, any }` feature detection, Hermes issue
- Compat data improvements:
  - [Change `Array` by copy proposal](https://github.com/tc39/proposal-change-array-by-copy) marked as supported from V8 ~ Chrome 110
  - Added Samsung Internet 20 compat data mapping
  - Added Quest Browser 25 compat data mapping
  - Added React Native 0.71 Hermes compat data
  - Added Electron 23 and 24 compat data mapping
  - `self` marked as fixed in Deno 1.29.3, [deno/17362](https://github.com/denoland/deno/pull/17362)
- Minor tweaks of minification settings for `core-js-bundle`
- Refactoring, some minor fixes, improvements, optimizations

### [3.27.1 - 2022.12.30](https://github.com/zloirock/core-js/releases/tag/v3.27.1)
- Fixed a Chakra-based MS Edge (18-) bug that unfreeze (O_o) frozen arrays used as `WeakMap` keys
- Fixing of the previous bug also fixes some cases of `String.dedent` in MS Edge
- Fixed dependencies of some entries

### [3.27.0 - 2022.12.26](https://github.com/zloirock/core-js/releases/tag/v3.27.0)
- [Iterator Helpers](https://github.com/tc39/proposal-iterator-helpers) proposal:
  - Built-ins:
    - `Iterator`
      - `Iterator.from`
      - `Iterator.prototype.drop`
      - `Iterator.prototype.every`
      - `Iterator.prototype.filter`
      - `Iterator.prototype.find`
      - `Iterator.prototype.flatMap`
      - `Iterator.prototype.forEach`
      - `Iterator.prototype.map`
      - `Iterator.prototype.reduce`
      - `Iterator.prototype.some`
      - `Iterator.prototype.take`
      - `Iterator.prototype.toArray`
      - `Iterator.prototype.toAsync`
      - `Iterator.prototype[@@toStringTag]`
    - `AsyncIterator`
      - `AsyncIterator.from`
      - `AsyncIterator.prototype.drop`
      - `AsyncIterator.prototype.every`
      - `AsyncIterator.prototype.filter`
      - `AsyncIterator.prototype.find`
      - `AsyncIterator.prototype.flatMap`
      - `AsyncIterator.prototype.forEach`
      - `AsyncIterator.prototype.map`
      - `AsyncIterator.prototype.reduce`
      - `AsyncIterator.prototype.some`
      - `AsyncIterator.prototype.take`
      - `AsyncIterator.prototype.toArray`
      - `AsyncIterator.prototype[@@toStringTag]`
  - Moved to Stage 3, [November 2022 TC39 meeting](https://github.com/babel/proposals/issues/85#issuecomment-1333474304)
  - Added `/actual/` entries, unconditional forced replacement disabled for features that survived to Stage 3
  - `.from` accept strings, `.flatMap` throws on strings returned from the callback, [proposal-iterator-helpers/244](https://github.com/tc39/proposal-iterator-helpers/pull/244), [proposal-iterator-helpers/250](https://github.com/tc39/proposal-iterator-helpers/pull/250)
  - `.from` and `.flatMap` throws on non-object *iterators*, [proposal-iterator-helpers/253](https://github.com/tc39/proposal-iterator-helpers/pull/253)
- [`Set` methods proposal](https://github.com/tc39/proposal-set-methods):
  - Built-ins:
    - `Set.prototype.intersection`
    - `Set.prototype.union`
    - `Set.prototype.difference`
    - `Set.prototype.symmetricDifference`
    - `Set.prototype.isSubsetOf`
    - `Set.prototype.isSupersetOf`
    - `Set.prototype.isDisjointFrom`
  - Moved to Stage 3, [November 2022 TC39 meeting](https://github.com/babel/proposals/issues/85#issuecomment-1332175557)
  - Reimplemented with [new semantics](https://tc39.es/proposal-set-methods/):
    - Optimized performance (iteration over lowest set)
    - Accepted only `Set`-like objects as an argument, not all iterables
    - Accepted only `Set`s as `this`, no `@@species` support, and other minor changes
  - Added `/actual/` entries, unconditional forced replacement changed to feature detection
  - For avoiding breaking changes:
    - New versions of methods are implemented as new modules and available in new entries or entries where old versions of methods were not available before (like `/actual/` namespace)
    - In entries where they were available before (like `/full/` namespace), those methods are available with fallbacks to old semantics (in addition to `Set`-like, they accept iterable objects). This behavior will be removed from the next major release
- [Well-Formed Unicode Strings](https://github.com/tc39/proposal-is-usv-string) proposal:
  - Methods:
    - `String.prototype.isWellFormed`
    - `String.prototype.toWellFormed`
  - Moved to Stage 3, [November 2022 TC39 meeting](https://github.com/babel/proposals/issues/85#issuecomment-1332180862)
  - Added `/actual/` entries, disabled unconditional forced replacement
- [Explicit resource management](https://github.com/tc39/proposal-explicit-resource-management) Stage 3 and [Async explicit resource management](https://github.com/tc39/proposal-async-explicit-resource-management) Stage 2 proposals:
  - Renamed from "`using` statement" and [split into 2 (sync and async) proposals](https://github.com/tc39/proposal-explicit-resource-management/pull/131)
  - In addition to already present well-known symbols, added new built-ins:
    - `Symbol.dispose`
    - `Symbol.asyncDispose`
    - `SuppressedError`
    - `DisposableStack`
      - `DisposableStack.prototype.dispose`
      - `DisposableStack.prototype.use`
      - `DisposableStack.prototype.adopt`
      - `DisposableStack.prototype.defer`
      - `DisposableStack.prototype.move`
      - `DisposableStack.prototype[@@dispose]`
    - `AsyncDisposableStack`
      - `AsyncDisposableStack.prototype.disposeAsync`
      - `AsyncDisposableStack.prototype.use`
      - `AsyncDisposableStack.prototype.adopt`
      - `AsyncDisposableStack.prototype.defer`
      - `AsyncDisposableStack.prototype.move`
      - `AsyncDisposableStack.prototype[@@asyncDispose]`
    - `Iterator.prototype[@@dispose]`
    - `AsyncIterator.prototype[@@asyncDispose]`
  - Sync version of this proposal moved to Stage 3, [November 2022 TC39 meeting](https://github.com/babel/proposals/issues/85#issuecomment-1333747094)
  - Added `/actual/` namespace entries for Stage 3 proposal
- Added [`String.dedent` stage 2 proposal](https://github.com/tc39/proposal-string-dedent)
  - Method `String.dedent`
  - Throws an error on non-frozen raw templates for avoiding possible breaking changes in the future, [proposal-string-dedent/75](https://github.com/tc39/proposal-string-dedent/issues/75)
- [Compat data targets](https://github.com/zloirock/core-js/tree/master/packages/core-js-compat#targets-option) improvements:
  - [React Native from 0.70 shipped with Hermes as the default engine.](https://reactnative.dev/blog/2022/07/08/hermes-as-the-default) However, bundled Hermes versions differ from standalone Hermes releases. So added **`react-native`** target for React Native with bundled Hermes.
  - [According to the documentation](https://developer.oculus.com/documentation/web/browser-intro/), Oculus Browser was renamed to Meta Quest Browser, so `oculus` target was renamed to **`quest`**.
  - `opera_mobile` target name is confusing since it contains data for the Chromium-based Android version, but iOS Opera is Safari-based. So `opera_mobile` target was renamed to **`opera-android`**.
  - `android` target name is also confusing for someone - that means Android WebView, some think thinks that it's Chrome for Android, but they have some differences. For avoiding confusion, added **`chrome-android`** target.
  - For consistency with two previous cases, added **`firefox-android`** target.
  - For avoiding breaking changes, the `oculus` and `opera_mobile` fields are available in the compat data till the next major release.
- Compat data improvements:
  - [`Array.fromAsync`](https://github.com/tc39/proposal-array-from-async) marked as supported from Bun 0.3.0
  - [`String.prototype.{ isWellFormed, toWellFormed }`](https://github.com/tc39/proposal-is-usv-string) marked as supported from Bun 0.4.0
  - [Change `Array` by copy proposal](https://github.com/tc39/proposal-change-array-by-copy) marked as supported from Deno 1.27, [deno/16429](https://github.com/denoland/deno/pull/16429)
  - Added Deno 1.28 / 1.29 compat data mapping
  - Added NodeJS 19.2 compat data mapping
  - Added Samsung Internet 19.0 compat data mapping
  - Added Quest Browser 24.0 compat data mapping
  - Fixed the first version in the Chromium-based Edge compat data mapping
- `{ Map, WeakMap }.prototype.emplace` became stricter [by the spec draft](https://tc39.es/proposal-upsert/)
- Smoothed behavior of some conflicting proposals
- Removed some generic behavior (like `@@species` pattern) of some `.prototype` methods from the [new collections methods proposal](https://github.com/tc39/proposal-collection-methods) and the [`Array` deduplication proposal](https://github.com/tc39/proposal-array-unique) that *most likely* will not be implemented since it contradicts the current TC39 policy
- Added pure version of the `Number` constructor, [#1154](https://github.com/zloirock/core-js/issues/1154), [#1155](https://github.com/zloirock/core-js/issues/1155), thanks [@trosos](https://github.com/trosos)
- Added `set(Timeout|Interval|Immediate)` extra arguments fix for Bun 0.3.0- (similarly to IE9-), [bun/1633](https://github.com/oven-sh/bun/issues/1633)
- Fixed handling of sparse arrays in `structuredClone`, [#1156](https://github.com/zloirock/core-js/issues/1156)
- Fixed a theoretically possible future conflict of polyfills definitions in the pure version
- Some refactoring and optimization

### [3.26.1 - 2022.11.14](https://github.com/zloirock/core-js/releases/tag/v3.26.1)
- Disabled forced replacing of `Array.fromAsync` since it's on Stage 3
- Avoiding a check of the target in the internal `function-uncurry-this` helper where it's not required - minor optimization and preventing problems in some broken environments, a workaround of [#1141](https://github.com/zloirock/core-js/issues/1141)
- V8 will not ship `Array.prototype.{ group, groupToMap }` in V8 ~ Chromium 108, [proposal-array-grouping/44](https://github.com/tc39/proposal-array-grouping/issues/44#issuecomment-1306311107)

### [3.26.0 - 2022.10.24](https://github.com/zloirock/core-js/releases/tag/v3.26.0)
- [`Array.fromAsync` proposal](https://github.com/tc39/proposal-array-from-async):
  - Moved to Stage 3, [September TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2022-09/sep-14.md#arrayfromasync-for-stage-3)
  - Avoid observable side effects of `%Array.prototype.values%` usage in array-like branch, [proposal-array-from-async/30](https://github.com/tc39/proposal-array-from-async/pull/30)
- Added [well-formed unicode strings stage 2 proposal](https://github.com/tc39/proposal-is-usv-string):
  - `String.prototype.isWellFormed`
  - `String.prototype.toWellFormed`
- Recent updates of the [iterator helpers proposal](https://github.com/tc39/proposal-iterator-helpers):
  - Added a counter parameter to helpers, [proposal-iterator-helpers/211](https://github.com/tc39/proposal-iterator-helpers/pull/211)
  - Don't await non-objects returned from functions passed to `AsyncIterator` helpers, [proposal-iterator-helpers/239](https://github.com/tc39/proposal-iterator-helpers/pull/239)
  - `{ Iterator, AsyncIterator }.prototype.flatMap` supports returning both - iterables and iterators, [proposal-iterator-helpers/233](https://github.com/tc39/proposal-iterator-helpers/pull/233)
  - Early exit on broken `.next` in missed cases of `{ Iterator, AsyncIterator }.from`, [proposal-iterator-helpers/232](https://github.com/tc39/proposal-iterator-helpers/pull/232)
- Added `self` polyfill as a part of [The Minimum Common Web Platform API](https://min-common-api.proposal.wintertc.org/), [specification](https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-self), [#1118](https://github.com/zloirock/core-js/issues/1118)
- Added `inverse` option to `core-js-compat`, [#1119](https://github.com/zloirock/core-js/issues/1119)
- Added `format` option to `core-js-builder`, [#1120](https://github.com/zloirock/core-js/issues/1120)
- Added NodeJS 19.0 compat data
- Added Deno 1.26 and 1.27 compat data
- Added Opera Android 72 compat data mapping
- Updated Electron 22 compat data mapping

### [3.25.5 - 2022.10.04](https://github.com/zloirock/core-js/releases/tag/v3.25.5)
- Fixed regression with an error on reuse of some built-in methods from another realm, [#1133](https://github.com/zloirock/core-js/issues/1133)

### [3.25.4 - 2022.10.03](https://github.com/zloirock/core-js/releases/tag/v3.25.4)
- Added a workaround of a Nashorn bug with `Function.prototype.{ call, apply, bind }` on string methods, [#1128](https://github.com/zloirock/core-js/issues/1128)
- Updated lists of `[Serializable]` and `[Transferable]` objects in the `structuredClone` polyfill. Mainly, for better error messages if polyfilling of cloning such types is impossible
- `Array.prototype.{ group, groupToMap }` marked as [supported from V8 ~ Chromium 108](https://chromestatus.com/feature/5714791975878656)
- Added Electron 22 compat data mapping

### [3.25.3 - 2022.09.26](https://github.com/zloirock/core-js/releases/tag/v3.25.3)
- Forced polyfilling of `Array.prototype.groupToMap` in the pure version for returning wrapped `Map` instances
- Fixed existence of `Array.prototype.{ findLast, findLastIndex }` in `/stage/4` entry
- Added Opera Android 71 compat data mapping
- Some stylistic changes

### [3.25.2 - 2022.09.19](https://github.com/zloirock/core-js/releases/tag/v3.25.2)
- Considering `document.all` as a callable in some missed cases
- Added Safari 16.0 compat data
- Added iOS Safari 16.0 compat data mapping
- Fixed some ancient iOS Safari versions compat data mapping

### [3.25.1 - 2022.09.08](https://github.com/zloirock/core-js/releases/tag/v3.25.1)
- Added some fixes and workarounds of FF30- typed arrays bug that does not properly convert objects to numbers
- Added `sideEffects` field to `core-js-pure` `package.json` for better tree shaking, [#1117](https://github.com/zloirock/core-js/issues/1117)
- Dropped `semver` dependency from `core-js-compat`
  - `semver` package (ironically) added [a breaking change and dropped NodeJS 8 support in the minor `7.1` version](https://github.com/npm/node-semver/commit/d61f828e64260a0a097f26210f5500), after that `semver` in `core-js-compat` was pinned to `7.0` since for avoiding breaking changes it should support NodeJS 8. However, since `core-js-compat` is usually used with other packages that use `semver` dependency, it causes multiple duplication of `semver` in dependencies. So I decided to remove `semver` dependency and replace it with a couple of simple helpers.
- Added Bun 0.1.6-0.1.11 compat data
- Added Deno 1.25 compat data mapping
- Updated Electron 21 compat data mapping
- Some stylistic changes, minor fixes, and improvements

### [3.25.0 - 2022.08.25](https://github.com/zloirock/core-js/releases/tag/v3.25.0)
- Added [`Object.prototype.__proto__`](https://tc39.es/ecma262/#sec-object.prototype.__proto__) polyfill
  - It's optional, legacy, and in some cases (mainly because of developers' mistakes) can cause problems, but [some libraries depend on it](https://github.com/denoland/deno/issues/13321), and most code can't work without the proper libraries' ecosystem
  - Only for modern engines where this feature is missed (like Deno), it's not installed in IE10- since here we have no proper way setting of the prototype
  - Without fixes of early implementations where it's not an accessor since those fixes are impossible
  - Only for the global version
- Considering `document.all` as an object in some missed cases, see [ECMAScript Annex B 3.6](https://tc39.es/ecma262/#sec-IsHTMLDDA-internal-slot)
- Avoiding unnecessary promise creation and validation result in `%WrapForValid(Async)IteratorPrototype%.return`, [proposal-iterator-helpers/215](https://github.com/tc39/proposal-iterator-helpers/pull/215)
- Fixed omitting the result of proxying `.return` in `%IteratorHelperPrototype%.return`, [#1116](https://github.com/zloirock/core-js/issues/1116)
- Fixed the order creation of properties of iteration result object of some iterators (`value` should be created before `done`)
- Fixed some cases of Safari < 13 bug - silent on non-writable array `.length` setting
- Fixed `ArrayBuffer.length` in V8 ~ Chrome 27-
- Relaxed condition of re-usage native `WeakMap` for internal states with multiple `core-js` copies
- Availability cloning of `FileList` in the `structuredClone` polyfill extended to some more old engines versions
- Some stylistic changes and minor fixes
- Throwing a `TypeError` in `core-js-compat` / `core-js-builder` in case of passing invalid module names / filters for avoiding unexpected result, related to [#1115](https://github.com/zloirock/core-js/issues/1115)
- Added missed NodeJS 13.2 to `esmodules` `core-js-compat` / `core-js-builder` target
- Added Electron 21 compat data mapping
- Added Oculus Browser 23.0 compat data mapping

### [3.24.1 - 2022.07.30](https://github.com/zloirock/core-js/releases/tag/v3.24.1)
- NodeJS is ignored in `IS_BROWSER` detection to avoid a false positive with `jsdom`, [#1110](https://github.com/zloirock/core-js/issues/1110)
- Fixed detection of `@@species` support in `Promise` in some old engines
- `{ Array, %TypedArray% }.prototype.{ findLast, findLastIndex }` marked as shipped [in FF104](https://bugzilla.mozilla.org/show_bug.cgi?id=1775026)
- Added iOS Safari 15.6 compat data mapping
- Fixed Opera 15 compat data mapping

### [3.24.0 - 2022.07.25](https://github.com/zloirock/core-js/releases/tag/v3.24.0)
- Recent updates of the [iterator helpers proposal](https://github.com/tc39/proposal-iterator-helpers), [#1101](https://github.com/zloirock/core-js/issues/1101):
  - `.asIndexedPairs` renamed to `.indexed`, [proposal-iterator-helpers/183](https://github.com/tc39/proposal-iterator-helpers/pull/183):
    - `Iterator.prototype.asIndexedPairs` -> `Iterator.prototype.indexed`
    - `AsyncIterator.prototype.asIndexedPairs` -> `AsyncIterator.prototype.indexed`
  - Avoid exposing spec fiction `%AsyncFromSyncIteratorPrototype%` in `AsyncIterator.from` and `Iterator.prototype.toAsync`, [proposal-iterator-helpers/182](https://github.com/tc39/proposal-iterator-helpers/pull/182), [proposal-iterator-helpers/202](https://github.com/tc39/proposal-iterator-helpers/pull/202)
  - Avoid unnecessary promise creation in `%WrapForValidAsyncIteratorPrototype%.next`, [proposal-iterator-helpers/197](https://github.com/tc39/proposal-iterator-helpers/pull/197)
  - Do not validate value in `%WrapForValid(Async)IteratorPrototype%.next`, [proposal-iterator-helpers/197](https://github.com/tc39/proposal-iterator-helpers/pull/197) and [proposal-iterator-helpers/205](https://github.com/tc39/proposal-iterator-helpers/pull/205)
  - Do not forward the parameter of `.next` / `.return` to an underlying iterator by the extended iterator protocol, a part of [proposal-iterator-helpers/194](https://github.com/tc39/proposal-iterator-helpers/pull/194)
  - `.throw` methods removed from all wrappers / helpers prototypes, a part of [proposal-iterator-helpers/194](https://github.com/tc39/proposal-iterator-helpers/pull/194)
  - Close inner iterators of `{ Iterator, AsyncIterator }.prototype.flatMap` proxy iterators on `.return`, [proposal-iterator-helpers/195](https://github.com/tc39/proposal-iterator-helpers/pull/195)
  - Throw `RangeError` on `NaN` in `{ Iterator, AsyncIterator }.prototype.{ drop, take }`, [proposal-iterator-helpers/181](https://github.com/tc39/proposal-iterator-helpers/pull/181)
  - Many other updates and fixes of this proposal
- `%TypedArray%.prototype.toSpliced` method removed from the [change array by copy proposal](https://github.com/tc39/proposal-change-array-by-copy) and marked as obsolete in `core-js`, [proposal-change-array-by-copy/88](https://github.com/tc39/proposal-change-array-by-copy/issues/88)
- Polyfill `Promise` with `unhandledrejection` event support (browser style) in Deno < [1.24](https://github.com/denoland/deno/releases/tag/v1.24.0)
- Available new targets in `core-js-compat` / `core-js-builder` and added compat data for them:
  - Bun (`bun`), compat data for 0.1.1-0.1.5, [#1103](https://github.com/zloirock/core-js/issues/1103)
  - Hermes (`hermes`), compat data for 0.1-0.11, [#1099](https://github.com/zloirock/core-js/issues/1099)
  - Oculus Browser (`oculus`), compat data mapping for 3.0-22.0, [#1098](https://github.com/zloirock/core-js/issues/1098)
- Added Samsung Internet 18.0 compat data mapping

### [3.23.5 - 2022.07.18](https://github.com/zloirock/core-js/releases/tag/v3.23.5)
- Fixed a typo in the `structuredClone` feature detection, [#1106](https://github.com/zloirock/core-js/issues/1106)
- Added Opera Android 70 compat data mapping

### [3.23.4 - 2022.07.10](https://github.com/zloirock/core-js/releases/tag/v3.23.4)
- Added a workaround of the Bun ~ 0.1.1 [bug](https://github.com/oven-sh/bun/issues/399) that define some globals with incorrect property descriptors and that causes a crash of `core-js`
- Added a fix of the FF103+ `structuredClone` bugs ([1774866](https://bugzilla.mozilla.org/show_bug.cgi?id=1774866) (fixed in FF104) and [1777321](https://bugzilla.mozilla.org/show_bug.cgi?id=1777321) (still not fixed)) that now can clone errors, but `.stack` of the clone is an empty string
- Fixed `{ Map, WeakMap }.prototype.emplace` logic, [#1102](https://github.com/zloirock/core-js/issues/1102)
- Fixed order of errors throwing on iterator helpers

### [3.23.3 - 2022.06.26](https://github.com/zloirock/core-js/releases/tag/v3.23.3)
- Changed the order of operations in `%TypedArray%.prototype.toSpliced` following [proposal-change-array-by-copy/89](https://github.com/tc39/proposal-change-array-by-copy/issues/89)
- Fixed regression of some IE8- issues

### [3.23.2 - 2022.06.21](https://github.com/zloirock/core-js/releases/tag/v3.23.2)
- Avoided creation of extra properties for the handling of `%TypedArray%` constructors in new methods, [#1092 (comment)](https://github.com/zloirock/core-js/issues/1092#issuecomment-1158760512)
- Added Deno 1.23 compat data mapping

### [3.23.1 - 2022.06.14](https://github.com/zloirock/core-js/releases/tag/v3.23.1)
- Fixed possible error on multiple `core-js` copies, [#1091](https://github.com/zloirock/core-js/issues/1091)
- Added `v` flag to `RegExp.prototype.flags` implementation in case if current V8 bugs will not be fixed before this flag implementation

### [3.23.0 - 2022.06.14](https://github.com/zloirock/core-js/releases/tag/v3.23.0)
- [`Array` find from last](https://github.com/tc39/proposal-array-find-from-last) moved to the stable ES, according to June 2022 TC39 meeting:
  - `Array.prototype.findLast`
  - `Array.prototype.findLastIndex`
  - `%TypedArray%.prototype.findLast`
  - `%TypedArray%.prototype.findLastIndex`
- Methods from [the `Array` grouping proposal](https://github.com/tc39/proposal-array-grouping) [renamed](https://github.com/tc39/proposal-array-grouping/pull/39), according to June 2022 TC39 meeting:
  - `Array.prototype.groupBy` -> `Array.prototype.group`
  - `Array.prototype.groupByToMap` -> `Array.prototype.groupToMap`
- Changed the order of operations in `%TypedArray%.prototype.with` following [proposal-change-array-by-copy/86](https://github.com/tc39/proposal-change-array-by-copy/issues/86), according to June 2022 TC39 meeting
- [Decorator Metadata proposal](https://github.com/tc39/proposal-decorator-metadata) extracted from [Decorators proposal](https://github.com/tc39/proposal-decorators) as a separate stage 2 proposal, according to March 2022 TC39 meeting, `Symbol.metadataKey` replaces `Symbol.metadata`
- Added `Array.prototype.push` polyfill with some fixes for modern engines
- Added `Array.prototype.unshift` polyfill with some fixes for modern engines
- Fixed a bug in the order of getting flags in `RegExp.prototype.flags` in the actual version of V8
- Fixed property descriptors of some `Math` and `Number` constants
- Added a workaround of V8 `ArrayBufferDetaching` protector cell invalidation and performance degradation on `structuredClone` feature detection, one more case of [#679](https://github.com/zloirock/core-js/issues/679)
- Added detection of NodeJS [bug](https://github.com/nodejs/node/issues/41038) in `structuredClone` that can not clone `DOMException` (just in case for future versions that will fix other issues)
- Compat data:
  - Added NodeJS 18.3 compat data mapping
  - Added and fixed Deno 1.22 and 1.21 compat data mapping
  - Added Opera Android 69 compat data mapping
  - Updated Electron 20.0 compat data mapping

### [3.22.8 - 2022.06.02](https://github.com/zloirock/core-js/releases/tag/v3.22.8)
- Fixed possible multiple call of `ToBigInt` / `ToNumber` conversion of the argument passed to `%TypedArray%.prototype.fill` in V8 ~ Chrome < 59, Safari < 14.1, FF < 55, Edge <=18
- Fixed some cases of `DeletePropertyOrThrow` in IE9-
- Fixed the kind of error (`TypeError` instead of `Error`) on incorrect `exec` result in `RegExp.prototype.test` polyfill
- Fixed dependencies of `{ actual, full, features }/typed-array/at` entries
- Added Electron 20.0 compat data mapping
- Added iOS Safari 15.5 compat data mapping
- Refactoring

### [3.22.7 - 2022.05.24](https://github.com/zloirock/core-js/releases/tag/v3.22.7)
- Added a workaround for V8 ~ Chrome 53 bug with non-writable prototype of some methods, [#1083](https://github.com/zloirock/core-js/issues/1083)

### [3.22.6 - 2022.05.23](https://github.com/zloirock/core-js/releases/tag/v3.22.6)
- Fixed possible double call of `ToNumber` conversion on arguments of `Math.{ fround, trunc }` polyfills
- `Array.prototype.includes` marked as [fixed](https://bugzilla.mozilla.org/show_bug.cgi?id=1767541) in FF102

### [3.22.5 - 2022.05.10](https://github.com/zloirock/core-js/releases/tag/v3.22.5)
- Ensured that polyfilled constructors `.prototype` is non-writable
- Ensured that polyfilled methods `.prototype` is not defined
- Added detection and fix of a V8 ~ Chrome <103 [bug](https://bugs.chromium.org/p/v8/issues/detail?id=12542) of `struturedClone` that returns `null` if cloned object contains multiple references to one error

### [3.22.4 - 2022.05.03](https://github.com/zloirock/core-js/releases/tag/v3.22.4)
- Ensured proper `.length` of polyfilled functions even in compressed code (excepting some ancient engines)
- Ensured proper `.name` of polyfilled accessors (excepting some ancient engines)
- Ensured proper source / `ToString` conversion of polyfilled accessors
- Actualized Rhino compat data
- Refactoring

### [3.22.3 - 2022.04.28](https://github.com/zloirock/core-js/releases/tag/v3.22.3)
- Added a fix for FF99+ `Array.prototype.includes` broken on sparse arrays

### [3.22.2 - 2022.04.21](https://github.com/zloirock/core-js/releases/tag/v3.22.2)
- Fixed `URLSearchParams` in IE8- that was broken in the previous release
- Fixed `__lookupGetter__` entries

### [3.22.1 - 2022.04.20](https://github.com/zloirock/core-js/releases/tag/v3.22.1)
- Improved some cases of `RegExp` flags handling
- Prevented experimental warning in NodeJS ~ 18.0 on detection `fetch` API
- Added NodeJS 18.0 compat data

### [3.22.0 - 2022.04.15](https://github.com/zloirock/core-js/releases/tag/v3.22.0)
- [Change `Array` by copy proposal](https://github.com/tc39/proposal-change-array-by-copy):
  - Moved to Stage 3, [March TC39 meeting](https://github.com/babel/proposals/issues/81#issuecomment-1083449843)
  - Disabled forced replacement and added `/actual/` entry points for methods from this proposal
  - `Array.prototype.toSpliced` throws a `TypeError` instead of `RangeError` if the result length is more than `MAX_SAFE_INTEGER`, [proposal-change-array-by-copy/70](https://github.com/tc39/proposal-change-array-by-copy/pull/70)
- Added some more `atob` / `btoa` fixes:
  - NodeJS <17.9 `atob` does not ignore spaces, [node/42530](https://github.com/nodejs/node/issues/42530)
  - Actual NodeJS `atob` does not validate encoding, [node/42646](https://github.com/nodejs/node/issues/42646)
  - FF26- implementation does not properly convert argument to string
  - IE / Edge <16 implementation have wrong arity
- Added `/full/` namespace as the replacement for `/features/` since it's more descriptive in context of the rest namespaces (`/es/` ⊆ `/stable/` ⊆ `/actual/` ⊆ `/full/`)
- Avoided propagation of removed parts of proposals to upper stages. For example, `%TypedArray%.prototype.groupBy` was removed from the `Array` grouping proposal a long time ago. We can't completely remove this method since it's a breaking change. But this proposal has been promoted to stage 3 - so the proposal should be promoted without this method, this method should not be available in `/actual/` entries - but it should be available in early-stage entries to avoid breakage.
- Significant internal refactoring and splitting of modules (but without exposing to public API since it will be a breaking change - it will be exposed in the next major version)
- Bug fixes:
  - Fixed work of non-standard V8 `Error` features with wrapped `Error` constructors, [#1061](https://github.com/zloirock/core-js/issues/1061)
  - `null` and `undefined` allowed as the second argument of `structuredClone`, [#1056](https://github.com/zloirock/core-js/issues/1056)
- Tooling:
  - Stabilized proposals are filtered out from the `core-js-compat` -> `core-js-builder` -> `core-js-bundle` output. That mean that if the output contains, for example, `es.object.has-own`, the legacy reference to it, `esnext.object.has-own`, no longer added.
  - Aligned modules filters of [`core-js-builder`](https://github.com/zloirock/core-js/tree/master/packages/core-js-builder) and [`core-js-compat`](https://github.com/zloirock/core-js/tree/master/packages/core-js-compat), now it's `modules` and `exclude` options
  - Added support of entry points, modules, regexes, and arrays of them to those filters
  - Missed `targets` option of `core-js-compat` means that the `targets` filter just will not be applied, so the result will contain modules required for all possible engines
- Compat data:
  - `.stack` property on `DOMException` marked as supported from Deno [1.15](https://github.com/denoland/deno/releases/tag/v1.15.0)
  - Added Deno 1.21 compat data mapping
  - Added Electron 19.0 and updated 18.0 compat data mapping
  - Added Samsung Internet 17.0 compat data mapping
  - Added Opera Android 68 compat data mapping

### [3.21.1 - 2022.02.17](https://github.com/zloirock/core-js/releases/tag/v3.21.1)
- Added a [bug](https://bugs.webkit.org/show_bug.cgi?id=236541)fix for the WebKit `Array.prototype.{ groupBy, groupByToMap }` implementation
- `core-js-compat` targets parser transforms engine names to lower case
- `atob` / `btoa` marked as [fixed](https://github.com/nodejs/node/pull/41478) in NodeJS 17.5
- Added Electron 18.0 compat data mapping
- Added Deno 1.20 compat data mapping

### [3.21.0 - 2022.02.02](https://github.com/zloirock/core-js/releases/tag/v3.21.0)
- Added [Base64 utility methods](https://developer.mozilla.org/en-US/docs/Glossary/Base64):
  - `atob`
  - `btoa`
- Added the proper validation of arguments to some methods from web standards
- Forced replacement of all features from early-stage proposals for avoiding possible web compatibility issues in the future
- Added Rhino 1.7.14 compat data
- Added Deno 1.19 compat data mapping
- Added Opera Android 66 and 67 compat data mapping
- Added iOS Safari 15.3 and 15.4 compat data mapping

### [3.20.3 - 2022.01.15](https://github.com/zloirock/core-js/releases/tag/v3.20.3)
- Detects and replaces broken third-party `Function#bind` polyfills, uses only native `Function#bind` in the internals
- `structuredClone` should throw an error if no arguments passed
- Changed the structure of notes in `__core-js_shared__`

### [3.20.2 - 2022.01.02](https://github.com/zloirock/core-js/releases/tag/v3.20.2)
- Added a fix of [a V8 ~ Chrome 36- `Object.{ defineProperty, defineProperties }` bug](https://bugs.chromium.org/p/v8/issues/detail?id=3334), [Babel issue](https://github.com/babel/babel/issues/14056)
- Added fixes of some different `%TypedArray%.prototype.set` bugs, affects modern engines (like Chrome < 95 or Safari < 14.1)

### [3.20.1 - 2021.12.23](https://github.com/zloirock/core-js/releases/tag/v3.20.1)
- Fixed the order of calling reactions of already fulfilled / rejected promises in `Promise.prototype.then`, [#1026](https://github.com/zloirock/core-js/issues/1026)
- Fixed possible memory leak in specific promise chains
- Fixed some missed dependencies of entries
- Added Deno 1.18 compat data mapping

### [3.20.0 - 2021.12.16](https://github.com/zloirock/core-js/releases/tag/v3.20.0)
- Added `structuredClone` method [from the HTML spec](https://html.spec.whatwg.org/multipage/structured-data.html#dom-structuredclone), [see MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)
  - Includes all cases of cloning and transferring of required ECMAScript and platform types that can be polyfilled, for the details see [the caveats](https://github.com/zloirock/core-js/blob/v3.20.0/README.md#caveats-when-using-structuredclone-polyfill)
  - Uses native structured cloning algorithm implementations where it's possible
  - Includes the new semantic of errors cloning from [`html/5749`](https://github.com/whatwg/html/pull/5749)
- Added `DOMException` polyfill, [the Web IDL spec](https://webidl.spec.whatwg.org/#idl-DOMException), [see MDN](https://developer.mozilla.org/en-US/docs/Web/API/DOMException)
  - Includes `DOMException` and its attributes polyfills with fixes of many different engines bugs
  - Includes `DOMException#stack` property polyfill in engines that should have it
  - Reuses native `DOMException` implementations where it's possible (for example, in old NodeJS where it's not exposed as global)
- Added [support of `cause` on all Error types](https://github.com/tc39/proposal-error-cause)
- Added `Error.prototype.toString` method polyfill with fixes of many different bugs of JS engines
- Added `Number.prototype.toExponential` method polyfill with fixes of many different bugs of JS engines
- [`Array` grouping proposal](https://github.com/tc39/proposal-array-grouping):
  - Moved to stage 3
  - Added `Array.prototype.groupByToMap` method
  - Removed `@@species` support
- Added [change `Array` by copy stage 2 proposal](https://github.com/tc39/proposal-change-array-by-copy):
  - `Array.prototype.toReversed`
  - `Array.prototype.toSorted`
  - `Array.prototype.toSpliced`
  - `Array.prototype.with`
  - `%TypedArray%.prototype.toReversed`
  - `%TypedArray%.prototype.toSorted`
  - `%TypedArray%.prototype.toSpliced`
  - `%TypedArray%.prototype.with`
- Added `Iterator.prototype.toAsync` method from [the iterator helpers stage 2 proposal](https://github.com/tc39/proposal-iterator-helpers)
- [`Array.fromAsync` proposal](https://github.com/tc39/proposal-array-from-async) moved to stage 2
- Added [`String.cooked` stage 1 proposal](https://github.com/tc39/proposal-string-cooked)
- Added [`Function.prototype.unThis` stage 0 proposal](https://github.com/js-choi/proposal-function-demethodize)
- Added [`Function.{ isCallable, isConstructor }` stage 0 proposal](https://github.com/caitp/TC39-Proposals/blob/trunk/tc39-reflect-isconstructor-iscallable.md):
  - `Function.isCallable`
  - `Function.isConstructor`
- Added a workaround of most cases breakage modern `String#at` after loading obsolete `String#at` proposal module, [#1019](https://github.com/zloirock/core-js/issues/1019)
- Fixed `Array.prototype.{ values, @@iterator }.name` in V8 ~ Chrome 45-
- Fixed validation of typed arrays in typed arrays iteration methods in V8 ~ Chrome 50-
- Extension of the API, [#1012](https://github.com/zloirock/core-js/issues/1012)
  - Added a new `core-js/actual/**` namespace
  - Added entry points for each finished post-ES6 proposal

### [3.19.3 - 2021.12.06](https://github.com/zloirock/core-js/releases/tag/v3.19.3)
- Fixed internal slots check in methods of some built-in types, [#1017](https://github.com/zloirock/core-js/issues/1017)
- Fixed `URLSearchParams` iterator `.next` that should be enumerable [by the spec](https://webidl.spec.whatwg.org/#es-iterator-prototype-object)
- Refactored `Subscription`
- Added NodeJS 17.2 compat data mapping

### [3.19.2 - 2021.11.29](https://github.com/zloirock/core-js/releases/tag/v3.19.2)
- Added a workaround for a UC Browser specific version bug with unobservable `RegExp#sticky` flag, [#1008](https://github.com/zloirock/core-js/issues/1008), [#1015](https://github.com/zloirock/core-js/issues/1015)
- Added handling of comments and specific spaces to `Function#name` polyfill, [#1010](https://github.com/zloirock/core-js/issues/1010), thanks [@ildar-shaimordanov](https://github.com/ildar-shaimordanov)
- Prevented some theoretical cases of breaking / observing the internal state by patching `Array.prototype[@@species]`
- Refactored `URL` and `URLSearchParams`
- Added iOS Safari 15.2 compat data mapping
- Added Electron 17.0 compat data mapping
- Updated Deno compat data mapping

### [3.19.1 - 2021.11.03](https://github.com/zloirock/core-js/releases/tag/v3.19.1)
- Added a workaround for FF26- bug where `ArrayBuffer`s are non-extensible, but `Object.isExtensible` does not report it:
  - Fixed in `Object.{ isExtensible, isSealed, isFrozen }` and `Reflect.isExtensible`
  - Fixed handling of `ArrayBuffer`s as collections keys
- Fixed `Object#toString` on `AggregateError` in IE10-
- Fixed possible lack of dependencies of `WeakMap` in IE8-
- `.findLast` methods family marked as supported [from Chrome 97](https://chromestatus.com/features#milestone%3D97)
- Fixed inheritance of Electron compat data `web.` modules
- Fixed Safari 15.1 compat data (some features were not added)
- Added iOS Safari 15.1 compat data mapping

### [3.19.0 - 2021.10.25](https://github.com/zloirock/core-js/releases/tag/v3.19.0)
- Most built-ins are encapsulated in `core-js` for preventing possible cases of breaking / observing the internal state by patching / deleting of them
  - Avoid `.call` / `.apply` prototype methods that could be patched
  - Avoid `instanceof` operator - implicit `.prototype` / `@@hasInstance` access that could be patched
  - Avoid `RegExp#test`, `String#match` and some over methods - implicit `.exec` and `RegExp` well-known symbols access that could be patched
- Clearing of `Error` stack from extra entries experimentally added to `AggregateError`, [#996](https://github.com/zloirock/core-js/pull/996), in case lack of problems it will be extended to other cases
- In engines with native `Symbol` support, new well-known symbols created with usage `Symbol.for` for ensuring the same keys in different realms, [#998](https://github.com/zloirock/core-js/issues/998)
- Added a workaround of [a BrowserFS NodeJS `process` polyfill bug](https://github.com/jvilk/bfs-process/issues/5) that incorrectly reports V8 version that's used in some cases of `core-js` feature detection
- Fixed normalization of `message` `AggregateError` argument
- Fixed order of arguments conversion in `Math.scale`, [a spec draft bug](https://github.com/rwaldron/proposal-math-extensions/issues/24)
- Fixed `core-js-builder` work in NodeJS 17, added a workaround of [`webpack` + NodeJS 17 issue](https://github.com/webpack/webpack/issues/14532)
- Added NodeJS 17.0 compat data mapping
- Added Opera Android 65 compat data mapping
- Updated Electron 16.0 compat data mapping
- Many other minor fixes and improvements

### [3.18.3 - 2021.10.13](https://github.com/zloirock/core-js/releases/tag/v3.18.3)
- Fixed the prototype chain of `AggregateError` constructor that should contain `Error` constructor
- Fixed incorrect `AggregateError.prototype` properties descriptors
- Fixed `InstallErrorCause` internal operation
- Added NodeJS 16.11 compat data mapping
- Added Deno 1.16 compat data mapping
- `Object.hasOwn` marked as supported from Safari 15.1

### [3.18.2 - 2021.10.06](https://github.com/zloirock/core-js/releases/tag/v3.18.2)
- Early `{ Array, %TypedArray% }.fromAsync` errors moved to the promise, per the latest changes of the spec draft
- Internal `ToInteger(OrInfinity)` operation returns `+0` for `-0` argument, ES2020+ update
- Fixed theoretical problems with handling bigint in `Number` constructor wrapper
- Fixed `String.raw` with extra arguments
- Fixed some missed dependencies in entry points
- Some other minor fixes and improvements
- Refactoring

### [3.18.1 - 2021.09.27](https://github.com/zloirock/core-js/releases/tag/v3.18.1)
- Fixed `String.prototype.substr` feature detection and compat data
- Removed mistakenly added `.forEach` from prototypes of some DOM collections where it shouldn't be, [#988](https://github.com/zloirock/core-js/issues/988), [#987](https://github.com/zloirock/core-js/issues/987), thanks [@moorejs](https://github.com/moorejs)
- Added `cause` to `AggregateError` constructor implementation (still without adding to the feature detection)
- Families of `.at` and `.findLast` methods marked as supported in Safari TP
- Added Electron 16.0 compat data mapping

### [3.18.0 - 2021.09.20](https://github.com/zloirock/core-js/releases/tag/v3.18.0)
- Added [`Array.fromAsync` stage 1 proposal](https://github.com/tc39/proposal-array-from-async):
  - `Array.fromAsync`
  - `%TypedArray%.fromAsync`
- `.name` and `.toString()` on polyfilled functions improved in many different cases
- Improved internal `IsConstructor` and `IsCallable` checks
- Fixed some internal cases of `GetMethod` operation
- Fixed a bug of MS Edge 18- `parseInt` / `parseFloat` with boxed symbols
- Fixed `es.array.{ index-of, last-index-of }` compat data
- Added Deno 1.15 compat data mapping
- Some other minor fixes and optimizations

### [3.17.3 - 2021.09.09](https://github.com/zloirock/core-js/releases/tag/v3.17.3)
- Fixed some possible problems related to possible extension of `%IteratorPrototype%` and `%AsyncIteratorPrototype%` in the future
- Fixed `DOMTokenList.prototype.{ forEach, @@iterator, keys, values, entries }` in old WebKit versions where `element.classList` is not an instance of global `DOMTokenList`
- Added NodeJS 16.9 compat data mapping
- Added Samsung Internet 16.0 compat data mapping

### [3.17.2 - 2021.09.03](https://github.com/zloirock/core-js/releases/tag/v3.17.2)
- Fixed missed cases of ES3 reserved words usage, related to [#980](https://github.com/zloirock/core-js/issues/980)
- Fixed dependencies in one missed entry point
- Some other minor fixes and optimizations

### [3.17.1 - 2021.09.02](https://github.com/zloirock/core-js/releases/tag/v3.17.1)
- Fixed missed `modules-by-versions` data

### [3.17.0 - 2021.09.02](https://github.com/zloirock/core-js/releases/tag/v3.17.0)
- [Accessible `Object.prototype.hasOwnProperty` (`Object.hasOwn`) proposal](https://github.com/tc39/proposal-accessible-object-hasownproperty) moved to the stable ES, [per August 2021 TC39 meeting](https://github.com/babel/proposals/issues/76#issuecomment-909288348)
- [Relative indexing method (`.at`) proposal](https://github.com/tc39/proposal-relative-indexing-method) moved to the stable ES, [per August 2021 TC39 meeting](https://github.com/babel/proposals/issues/76#issuecomment-909285053)
- Exposed by default the stable version of `String.prototype.at`. It was not exposed because of the conflict with the alternative obsolete proposal (that will be completely removed in the next major version). For the backward compatibility, in the case of loading this proposal, it will be overwritten.
- Some more iteration closing fixes
- Fixed an ES3 reserved words usage, [#980](https://github.com/zloirock/core-js/issues/980)

### [3.16.4 - 2021.08.29](https://github.com/zloirock/core-js/releases/tag/v3.16.4)
- `AsyncFromSyncIterator` made stricter, related mainly to `AsyncIterator.from` and `AsyncIterator.prototype.flatMap`
- Handling of optional `.next` arguments in `(Async)Iterator` methods is aligned with the current spec draft (mainly - ignoring the first passed to `.next` argument in built-in generators)
- Behavior of `.next`, `.return`, `.throw` methods on `AsyncIterator` helpers proxy iterators aligned with the current spec draft (built-in async generators) (mainly - some early errors moved to returned promises)
- Fixed some cases of safe iteration closing
- Fixed dependencies of some entry points

### [3.16.3 - 2021.08.25](https://github.com/zloirock/core-js/releases/tag/v3.16.3)
- Fixed `CreateAsyncFromSyncIterator` semantic in `AsyncIterator.from`, related to [#765](https://github.com/zloirock/core-js/issues/765)
- Added a workaround of a specific case of broken `Object.prototype`, [#973](https://github.com/zloirock/core-js/issues/973)

### [3.16.2 - 2021.08.17](https://github.com/zloirock/core-js/releases/tag/v3.16.2)
- Added a workaround of a Closure Compiler unsafe optimization, [#972](https://github.com/zloirock/core-js/issues/972)
- One more fix crashing of `Object.create(null)` on WSH, [#970](https://github.com/zloirock/core-js/issues/970)
- Added Deno 1.14 compat data mapping

### [3.16.1 - 2021.08.09](https://github.com/zloirock/core-js/releases/tag/v3.16.1)
- Fixed microtask implementation on iOS Pebble, [#967](https://github.com/zloirock/core-js/issues/967)
- Fixed some entry points
- Improved old Safari compat data

### [3.16.0 - 2021.07.30](https://github.com/zloirock/core-js/releases/tag/v3.16.0)
- [`Array` find from last proposal](https://github.com/tc39/proposal-array-find-from-last) moved to the stage 3, [July 2021 TC39 meeting](https://github.com/tc39/proposal-array-find-from-last/pull/47)
- [`Array` filtering stage 1 proposal](https://github.com/tc39/proposal-array-filtering):
  - `Array.prototype.filterReject` replaces `Array.prototype.filterOut`
  - `%TypedArray%.prototype.filterReject` replaces `%TypedArray%.prototype.filterOut`
- Added [`Array` grouping stage 1 proposal](https://github.com/tc39/proposal-array-grouping):
  - `Array.prototype.groupBy`
  - `%TypedArray%.prototype.groupBy`
- Work with symbols made stricter: some missed before cases of methods that should throw an error on symbols now works as they should
- Handling `@@toPrimitive` in some cases of `ToPrimitive` internal logic made stricter
- Fixed work of `Request` with polyfilled `URLSearchParams`, [#965](https://github.com/zloirock/core-js/issues/965)
- Fixed possible exposing of collections elements metadata in some cases, [#427](https://github.com/zloirock/core-js/issues/427)
- Fixed crashing of `Object.create(null)` on WSH, [#966](https://github.com/zloirock/core-js/issues/966)
- Fixed some cases of typed arrays subclassing logic
- Fixed a minor bug related to string conversion in `RegExp#exec`
- Fixed `Date.prototype.getYear` feature detection
- Fixed content of some entry points
- Some minor optimizations and refactoring
- Deno:
  - Added Deno support (sure, after bundling since Deno does not support CommonJS)
  - Allowed `deno` target in `core-js-compat` / `core-js-builder`
  - A bundle for Deno published on [deno.land/x/corejs](https://deno.land/x/corejs)
- Added / updated compat data / mapping:
  - Deno 1.0-1.13
  - NodeJS up to 16.6
  - iOS Safari up to 15.0
  - Samsung Internet up to 15.0
  - Opera Android up to 64
  - `Object.hasOwn` marked as supported from [V8 9.3](https://chromestatus.com/feature/5662263404920832) and [FF92](https://bugzilla.mozilla.org/show_bug.cgi?id=1721149)
  - `Date.prototype.getYear` marked as not supported in IE8-
- Added `summary` option to `core-js-builder`, see more info in the [`README`](https://github.com/zloirock/core-js/blob/master/packages/core-js-builder/README.md), [#910](https://github.com/zloirock/core-js/issues/910)

### [3.15.2 - 2021.06.29](https://github.com/zloirock/core-js/releases/tag/v3.15.2)
- Worked around breakage related to `zone.js` loaded before `core-js`, [#953](https://github.com/zloirock/core-js/issues/953)
- Added NodeJS 16.4 -> Chrome 91 compat data mapping

### [3.15.1 - 2021.06.23](https://github.com/zloirock/core-js/releases/tag/v3.15.1)
- Fixed cloning of regex through `RegExp` constructor, [#948](https://github.com/zloirock/core-js/issues/948)

### [3.15.0 - 2021.06.21](https://github.com/zloirock/core-js/releases/tag/v3.15.0)
- Added `RegExp` named capture groups polyfill, [#521](https://github.com/zloirock/core-js/issues/521), [#944](https://github.com/zloirock/core-js/issues/944)
- Added `RegExp` `dotAll` flag polyfill, [#792](https://github.com/zloirock/core-js/issues/792), [#944](https://github.com/zloirock/core-js/issues/944)
- Added missed polyfills of [Annex B](https://tc39.es/ecma262/#sec-additional-built-in-properties) features (required mainly for some non-browser engines), [#336](https://github.com/zloirock/core-js/issues/336), [#945](https://github.com/zloirock/core-js/issues/945):
  - `escape`
  - `unescape`
  - `String.prototype.substr`
  - `Date.prototype.getYear`
  - `Date.prototype.setYear`
  - `Date.prototype.toGMTString`
- Fixed detection of forbidden host code points in `URL` polyfill
- Allowed `rhino` target in `core-js-compat` / `core-js-builder`, added compat data for `rhino` 1.7.13, [#942](https://github.com/zloirock/core-js/issues/942), thanks [@gausie](https://github.com/gausie)
- `.at` marked as supported from FF90

### [3.14.0 - 2021.06.05](https://github.com/zloirock/core-js/releases/tag/v3.14.0)
- Added polyfill of stable sort in `{ Array, %TypedArray% }.prototype.sort`, [#769](https://github.com/zloirock/core-js/issues/769), [#941](https://github.com/zloirock/core-js/issues/941)
- Fixed `Safari` 14.0- `%TypedArray%.prototype.sort` validation of arguments bug
- `.at` marked as supported from V8 9.2

### [3.13.1 - 2021.05.29](https://github.com/zloirock/core-js/releases/tag/v3.13.1)
- Overwrites `get-own-property-symbols` third-party `Symbol` polyfill if it's used since it causes a stack overflow, [#774](https://github.com/zloirock/core-js/issues/774)
- Added a workaround of possible browser crash on `Object.prototype` accessors methods in WebKit ~ Android 4.0, [#232](https://github.com/zloirock/core-js/issues/232)

### [3.13.0 - 2021.05.26](https://github.com/zloirock/core-js/releases/tag/v3.13.0)
- Accessible `Object#hasOwnProperty` (`Object.hasOwn`) proposal moved to the stage 3, [May 2021 TC39 meeting](https://github.com/babel/proposals/issues/74#issuecomment-848121673)

### [3.12.1 - 2021.05.09](https://github.com/zloirock/core-js/releases/tag/v3.12.1)
- Fixed some cases of `Function#toString` with multiple `core-js` instances
- Fixed some possible `String#split` polyfill problems in V8 5.1

### [3.12.0 - 2021.05.06](https://github.com/zloirock/core-js/releases/tag/v3.12.0)
- Added well-known symbol `Symbol.metadata` for [decorators stage 2 proposal](https://github.com/tc39/proposal-decorators)
- Added well-known symbol `Symbol.matcher` for [pattern matching stage 1 proposal](https://github.com/tc39/proposal-pattern-matching)
- Fixed regression of V8 ~ Node 0.12 `String(Symbol())` bug, [#933](https://github.com/zloirock/core-js/issues/933)

### [3.11.3 - 2021.05.05](https://github.com/zloirock/core-js/releases/tag/v3.11.3)
- Native promise-based APIs `Promise#{ catch, finally }` returns polyfilled `Promise` instances when it's required

### [3.11.2 - 2021.05.03](https://github.com/zloirock/core-js/releases/tag/v3.11.2)
- Added a workaround of WebKit ~ iOS 10.3 Safari `Promise` bug, [#932](https://github.com/zloirock/core-js/issues/932)
- `Promise#then` of incorrect native `Promise` implementations with correct subclassing no longer wrapped
- Changed the order of `Promise` feature detection, removed unhandled rejection tracking check in non-browser non-node platforms

### [3.11.1 - 2021.04.28](https://github.com/zloirock/core-js/releases/tag/v3.11.1)
- Made `instanceof Promise` and `.constructor === Promise` work with polyfilled `Promise` for all native promise-based APIs
- Added a workaround for some buggy V8 versions \~4.5 related to fixing of `%TypedArray%` static methods, [#564](https://github.com/zloirock/core-js/issues/564)

### [3.11.0 - 2021.04.22](https://github.com/zloirock/core-js/releases/tag/v3.11.0)
- Added [accessible `Object#hasOwnProperty` stage 2 proposal](https://github.com/tc39/proposal-accessible-object-hasownproperty)
  - `Object.hasOwn` method
- Fixed a possible `RegExp` constructor problem with multiple global `core-js` instances

### [3.10.2 - 2021.04.19](https://github.com/zloirock/core-js/releases/tag/v3.10.2)
- `URL` and `URLSearchParams` marked as supported from Safari 14.0
- Polyfilled built-in constructors protected from calling on instances

### [3.10.1 - 2021.04.08](https://github.com/zloirock/core-js/releases/tag/v3.10.1)
- Prevented possible `RegExp#split` problems in old engines, [#751](https://github.com/zloirock/core-js/issues/751), [#919](https://github.com/zloirock/core-js/issues/919)
- Detection of Safari 10 string padding bug extended to some Safari-based browsers

### [3.10.0 - 2021.03.31](https://github.com/zloirock/core-js/releases/tag/v3.10.0)
- [`Array` find from last proposal](https://github.com/tc39/proposal-array-find-from-last) moved to the stage 2, [March TC39 meeting](https://github.com/babel/proposals/issues/71#issuecomment-795916535)
- Prevented possible `RegExp#exec` problems in some old engines, [#920](https://github.com/zloirock/core-js/issues/920)
- Updated compat data mapping:
  - NodeJS up to 16.0
  - Electron up to 13.0
  - Samsung Internet up to 14.0
  - Opera Android up to 62
  - The rest automatically

### [3.9.1 - 2021.03.01](https://github.com/zloirock/core-js/releases/tag/v3.9.1)
- Added a workaround for Chrome 38-40 bug which does not allow to inherit symbols (incl. well-known) from DOM collections prototypes to instances, [#37](https://github.com/zloirock/core-js/issues/37)
- Used `NumericRangeIterator` as toStringTag instead of `RangeIterator` in `{ Number, BigInt }.range` iterator, per [this PR](https://github.com/tc39/proposal-iterator.range/pull/46)
- TypedArray constructors marked as supported from Safari 14.0
- Updated compat data mapping for iOS Safari and Opera for Android

### [3.9.0 - 2021.02.19](https://github.com/zloirock/core-js/releases/tag/v3.9.0)
- Added [`Array` find from last stage 1 proposal](https://github.com/tc39/proposal-array-find-from-last)
  - `Array#findLast`
  - `Array#findLastIndex`
  - `%TypedArray%#findLast`
  - `%TypedArray%#findLastIndex`
- Added `%TypedArray%#uniqueBy` method for [array deduplication stage 1 proposal](https://github.com/tc39/proposal-array-unique)
  - `%TypedArray%#uniqueBy`
- Dropped `ToLength` detection from array methods feature detection which could cause hanging FF11-21 and some versions of old WebKit, [#764](https://github.com/zloirock/core-js/issues/764)
- Minified bundle from `core-js-bundle` uses `terser` instead of `uglify-js`

### [3.8.3 - 2021.01.19](https://github.com/zloirock/core-js/releases/tag/v3.8.3)
- Fixed some more issues related to FF44- legacy `Iterator`, [#906](https://github.com/zloirock/core-js/issues/906)

### [3.8.2 - 2021.01.03](https://github.com/zloirock/core-js/releases/tag/v3.8.2)
- Fixed handling of special replacements patterns in `String#replaceAll`, [#900](https://github.com/zloirock/core-js/issues/900)
- Fixed iterators dependencies of `Promise.any` and `Promise.allSettled` entries
- Fixed microtask implementation on WebOS, [#898](https://github.com/zloirock/core-js/issues/898), [#901](https://github.com/zloirock/core-js/issues/901)

### [3.8.1 - 2020.12.06](https://github.com/zloirock/core-js/releases/tag/v3.8.1)
- Fixed work of new `%TypedArray%` methods on `BigInt` arrays
- Added ESNext methods to ES3 workaround for `Number` constructor wrapper

### [3.8.0 - 2020.11.26](https://github.com/zloirock/core-js/releases/tag/v3.8.0)
- Added [relative indexing method stage 3 proposal](https://github.com/tc39/proposal-relative-indexing-method)
  - `Array#at`
  - `%TypedArray%#at`
- Added [`Number.range` stage 1 proposal](https://github.com/tc39/proposal-iterator.range)
  - `Number.range`
  - `BigInt.range`
- Added [array filtering stage 1 proposal](https://github.com/tc39/proposal-array-filtering)
  - `Array#filterOut`
  - `%TypedArray%#filterOut`
- Added [array deduplication stage 1 proposal](https://github.com/tc39/proposal-array-unique)
  - `Array#uniqueBy`
- Added code points / code units explicit feature detection in `String#at` for preventing breakage code which use obsolete `String#at` proposal polyfill
- Added the missed `(es|stable)/instance/replace-all` entries
- Updated compat data mapping for Opera - from Opera 69, the difference with Chrome versions increased to 14
- Compat data mapping for modern Android WebView to Chrome moved from targets parser directly to compat data
- Deprecate `core-js-builder` `blacklist` option in favor of `exclude`

### [2.6.12 [LEGACY] - 2020.11.26](https://github.com/zloirock/core-js/releases/tag/v2.6.12)
- Added code points / code units explicit feature detection in `String#at` for preventing breakage code which use obsolete `String#at` proposal polyfill
- Added `OPEN_SOURCE_CONTRIBUTOR` detection in `postinstall`
- Added Drone CI detection in `postinstall`

### [3.7.0 - 2020.11.06](https://github.com/zloirock/core-js/releases/tag/v3.7.0)
- `String#replaceAll` moved to the stable ES, [per June TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2020-06/june-2.md#stringprototypereplaceall-for-stage-4)
- `Promise.any` and `AggregateError` moved to the stable ES, [per July TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2020-07/july-21.md#promiseany--aggregateerror-for-stage-4)
- Added `Reflect[@@toStringTag]`, [per July TC39 meeting](https://github.com/tc39/ecma262/pull/2057)
- Forced replacement of `Array#{ reduce, reduceRight }` in Chrome 80-82 because of [a bug](https://bugs.chromium.org/p/chromium/issues/detail?id=1049982), [#766](https://github.com/zloirock/core-js/issues/766)
- Following the changes in [the `upsert` proposal](https://github.com/tc39/proposal-upsert), `{ Map, WeakMap }#emplace` replace `{ Map, WeakMap }#upsert`, these obsolete methods will be removed in the next major release
- [By the current spec](https://tc39.es/ecma262/#sec-aggregate-error-constructor), `AggregateError#errors` is own data property
- Added correct iteration closing in the iteration helpers according to the current version of [the proposal](https://tc39.es/proposal-iterator-helpers)
- `process.nextTick` have a less priority than `Promise` in the microtask implementation, [#855](https://github.com/zloirock/core-js/issues/855)
- Fixed microtask implementation in engines with `MutationObserver`, but without `document`, [#865](https://github.com/zloirock/core-js/issues/865), [#866](https://github.com/zloirock/core-js/issues/866)
- Fixed `core-js-builder` with an empty (after the targets engines or another filtration) modules list, [#822](https://github.com/zloirock/core-js/issues/822)
- Fixed possible twice call of `window.onunhandledrejection`, [#760](https://github.com/zloirock/core-js/issues/760)
- Fixed some possible problems related multiple global copies of `core-js`, [#880](https://github.com/zloirock/core-js/issues/880)
- Added a workaround for 3rd party `Reflect.set` polyfill bug, [#847](https://github.com/zloirock/core-js/issues/847)
- Updated compat data:
  - Chrome up to 86
  - FF up to 82
  - Safari up to 14
- Updated compat data mapping:
  - iOS up to 14
  - NodeJS up to 15.0
  - Electron up to 11.0
  - Samsung Internet up to 13.0
  - Opera Android up to 60
  - The rest automatically
- Updated all required dependencies

### [3.6.5 - 2020.04.09](https://github.com/zloirock/core-js/releases/tag/v3.6.5)
- Updated Browserslist [#755](https://github.com/zloirock/core-js/issues/755)
- Fixed `setImmediate` in Safari [#770](https://github.com/zloirock/core-js/issues/770), thanks [@dtinth](https://github.com/dtinth)
- Fixed some regexp, thanks [@scottarc](https://github.com/scottarc)
- Added OPEN_SOURCE_CONTRIBUTOR detection in `postinstall`, thanks [@scottarc](https://github.com/scottarc)
- Added Drone CI in `postinstall` CI detection [#781](https://github.com/zloirock/core-js/issues/781)

### [3.6.4 - 2020.01.14](https://github.com/zloirock/core-js/releases/tag/v3.6.4)
- Prevented a possible almost infinite loop in non-standard implementations of some backward iteration array methods

### [3.6.3 - 2020.01.11](https://github.com/zloirock/core-js/releases/tag/v3.6.3)
- Fixed replacement of substitutes of undefined capture groups in `.replace` in Safari 13.0-, [#471](https://github.com/zloirock/core-js/issues/471), [#745](https://github.com/zloirock/core-js/issues/745), thanks [@mattclough1](https://github.com/mattclough1)
- Improved compat data for old engines

### [3.6.2 - 2020.01.07](https://github.com/zloirock/core-js/releases/tag/v3.6.2)
- Fixed early implementations of `Array#{ every, forEach, includes, indexOf, lastIndexOf, reduce, reduceRight, slice, some, splice }` for the usage of `ToLength`
- Added `RegExp#exec` dependency to methods which depends on the correctness of logic of this method (`3.6.0-3.6.1` issue), [#741](https://github.com/zloirock/core-js/issues/741)
- Refactored some internals

### [3.6.1 - 2019.12.25](https://github.com/zloirock/core-js/releases/tag/v3.6.1)
- Fixed a bug related `Symbol` with multiple copies of `core-js` (for `3.4.2-3.6.0`), [#736](https://github.com/zloirock/core-js/issues/736)
- Refactored some tools

### [3.6.0 - 2019.12.19](https://github.com/zloirock/core-js/releases/tag/v3.6.0)
- Added support of sticky (`y`) `RegExp` flag, [#372](https://github.com/zloirock/core-js/issues/372), [#732](https://github.com/zloirock/core-js/issues/732), [#492](https://github.com/zloirock/core-js/issues/492), thanks [@cvle](https://github.com/cvle) and [@nicolo-ribaudo](https://github.com/nicolo-ribaudo)
- Added `RegExp#test` delegation to `RegExp#exec`, [#732](https://github.com/zloirock/core-js/issues/732), thanks [@cvle](https://github.com/cvle)
- Fixed some cases of `Object.create(null)` in IE8-, [#727](https://github.com/zloirock/core-js/issues/727), [#728](https://github.com/zloirock/core-js/issues/728), thanks [@aleen42](https://github.com/aleen42)
- Allowed object of minimum environment versions as `core-js-compat` and `core-js-builder` `targets` argument
- Allowed corresponding to Babel `targets.esmodules`, `targets.browsers`, `targets.node` options in `core-js-compat` and `core-js-builder`
- Engines in compat data and results of targets parsing sorted alphabetically
- Fixed `features/instance/match-all` entry compat data
- Fixed `Array.prototype[@@unscopables]` descriptor (was writable)
- Added Samsung Internet 11 compat data mapping

### [3.5.0 - 2019.12.12](https://github.com/zloirock/core-js/releases/tag/v3.5.0)
- Added [object iteration stage 1 proposal](https://github.com/tc39/proposal-object-iteration):
  - `Object.iterateKeys`
  - `Object.iterateValues`
  - `Object.iterateEntries`

### [3.4.8 - 2019.12.09](https://github.com/zloirock/core-js/releases/tag/v3.4.8)
- Added one more workaround for broken in previous versions `inspectSource` helper, [#719](https://github.com/zloirock/core-js/issues/719)
- Added Opera Mobile compat data
- Updated Samsung Internet, iOS, old Node and Android compat data mapping
- `es.string.match-all` marked as completely supported in FF73
- Generate `core-js-compat/modules` since often we need just the list of `core-js` modules

### [2.6.11 [LEGACY] - 2019.12.09](https://github.com/zloirock/core-js/releases/tag/v2.6.11)
- Returned usage of `node -e` in the `postinstall` scripts for better cross-platform compatibility, [#582](https://github.com/zloirock/core-js/issues/582)
- Improved CI detection in the `postinstall` script, [#707](https://github.com/zloirock/core-js/issues/707)

### [3.4.7 - 2019.12.03](https://github.com/zloirock/core-js/releases/tag/v3.4.7)
- Fixed an NPM publishing issue

### [3.4.6 - 2019.12.03](https://github.com/zloirock/core-js/releases/tag/v3.4.6)
- Improved iOS compat data - added missed mapping iOS 12.2 -> Safari 12.1, added bug fixes from patch releases
- Added Safari 13.1 compat data
- Added missed in `core-js-compat` helpers `ie_mob` normalization
- Normalize the result of `getModulesListForTargetVersion` `core-js-compat` helper
- Improved CI detection in the `postinstall` script, [#707](https://github.com/zloirock/core-js/issues/707)

### [3.4.5 - 2019.11.28](https://github.com/zloirock/core-js/releases/tag/v3.4.5)
- Detect incorrect order of operations in `Object.assign`, MS Edge bug
- Detect usage of `ToLength` in `Array#{ filter, map }`, FF48-49 and MS Edge 14- issues
- Detect incorrect MS Edge 17-18 `Reflect.set` which allows setting the property to object with non-writable property on the prototype
- Fixed `inspectSource` helper with multiple `core-js` copies and some related features like some edge cases of `Promise` feature detection

### [3.4.4 - 2019.11.27](https://github.com/zloirock/core-js/releases/tag/v3.4.4)
- Added feature detection for Safari [non-generic `Promise#finally` bug](https://bugs.webkit.org/show_bug.cgi?id=200829) **(critical for `core-js-pure`)**
- Fixed missed `esnext.string.code-points` in `core-js/features/string` entry point
- Updated `Iterator` proposal feature detection for the case of non-standard `Iterator` in FF44-

### [3.4.3 - 2019.11.26](https://github.com/zloirock/core-js/releases/tag/v3.4.3)
- Fixed missed `es.json.stringify` and some modules from iteration helpers proposal in some entry points **(includes the root entry point)**
- Added a workaround of `String#{ endsWith, startsWith }` MDN polyfills bugs, [#702](https://github.com/zloirock/core-js/issues/702)
- Fixed `.size` property descriptor of `Map` / `Set` in the pure version
- Refactoring, some internal improvements

### [3.4.2 - 2019.11.22](https://github.com/zloirock/core-js/releases/tag/v3.4.2)
- Don't use polyfilled symbols as internal uids, a workaround for some incorrect use cases
- `String#replaceAll` is available only in nightly FF builds
- Improved `Promise` feature detection for the case of V8 6.6 with multiple `core-js` copies
- Some internals optimizations
- Added Node 13.2 -> V8 7.9 compat data mapping
- Returned usage of `node -e` in `postinstall` scripts

### [3.4.1 - 2019.11.12](https://github.com/zloirock/core-js/releases/tag/v3.4.1)
- Throw when `(Async)Iterator#flatMap` mapper returns a non-iterable, per [tc39/proposal-iterator-helpers/55](https://github.com/tc39/proposal-iterator-helpers/issues/55) and [tc39/proposal-iterator-helpers/59](https://github.com/tc39/proposal-iterator-helpers/pull/59)
- Removed own `AggregateError#toString`, per [tc39/proposal-promise-any/49](https://github.com/tc39/proposal-promise-any/pull/49)
- Global `core-js` `Promise` polyfill passes feature detection in the pure versions
- Fixed indexes in `String#replaceAll` callbacks
- `String#replaceAll` marked as supported by FF72

### [3.4.0 - 2019.11.07](https://github.com/zloirock/core-js/releases/tag/v3.4.0)
- Added [well-formed `JSON.stringify`](https://github.com/tc39/proposal-well-formed-stringify), ES2019 feature, thanks [@ExE-Boss](https://github.com/ExE-Boss) and [@WebReflection](https://github.com/WebReflection) for the idea
- Fixed `Math.signbit`, [#687](https://github.com/zloirock/core-js/issues/687), thanks [@chicoxyzzy](https://github.com/chicoxyzzy)

### [3.3.6 - 2019.11.01](https://github.com/zloirock/core-js/releases/tag/v3.3.6)
- Don't detect Chakra-based Edge as Chrome in the `userAgent` parsing
- Fixed inheritance in typed array constructors wrappers, [#683](https://github.com/zloirock/core-js/issues/683)
- Added one more workaround for correct work of early `fetch` implementations with polyfilled `URLSearchParams`, [#680](https://github.com/zloirock/core-js/issues/680)

### [3.3.5 - 2019.10.29](https://github.com/zloirock/core-js/releases/tag/v3.3.5)
- Added a workaround of V8 deoptimization which causes serious performance degradation (~4x in my tests) of `Array#concat`, [#679](https://github.com/zloirock/core-js/issues/679)
- Added a workaround of V8 deoptimization which causes slightly performance degradation of `Promise`, [#679](https://github.com/zloirock/core-js/issues/679)
- Added `(Async)Iterator.prototype.constructor -> (Async)Iterator` per [this issue](https://github.com/tc39/proposal-iterator-helpers/issues/60)
- Added compat data for Chromium-based Edge

### [3.3.4 - 2019.10.25](https://github.com/zloirock/core-js/releases/tag/v3.3.4)
- Added a workaround of V8 deoptimization which causes serious performance degradation (~20x in my tests) of some `RegExp`-related methods like `String#split`, [#306](https://github.com/zloirock/core-js/issues/306)
- Added a workaround of V8 deoptimization which causes serious performance degradation (up to 100x in my tests) of `Array#splice` and slightly `Array#{ filter, map }`, [#677](https://github.com/zloirock/core-js/issues/677)
- Fixed work of `fetch` with polyfilled `URLSearchParams`, [#674](https://github.com/zloirock/core-js/issues/674)
- Fixed an edge case of `String#replaceAll` with an empty search value
- Added compat data for Chrome 80
- `package-lock.json` no longer generated in libraries

### [3.3.3 - 2019.10.22](https://github.com/zloirock/core-js/releases/tag/v3.3.3)
- `gopher` removed from `URL` special cases per [this issue](https://github.com/whatwg/url/issues/342) and [this PR](https://github.com/whatwg/url/pull/453)
- Added compat data for iOS 13 and Node 13.0

### [3.3.2 - 2019.10.14](https://github.com/zloirock/core-js/releases/tag/v3.3.2)
- Fixed compatibility of `core-js-compat` with Node 6 and Yarn, [#669](https://github.com/zloirock/core-js/issues/669)

### [3.3.1 - 2019.10.13](https://github.com/zloirock/core-js/releases/tag/v3.3.1)
- Fixed an NPM publishing issue

### [3.3.0 - 2019.10.13](https://github.com/zloirock/core-js/releases/tag/v3.3.0)
- **`String#{ matchAll, replaceAll }` throws an error on non-global regex argument per [the decision from TC39 meetings](https://github.com/tc39/ecma262/pull/1716) (+ [this PR](https://github.com/tc39/proposal-string-replaceall/pull/24)). It's a breaking change, but since it's a breaking change in the ES spec, it's added at the minor release**
- `globalThis` moved to stable ES, [per October TC39 meeting](https://github.com/babel/proposals/issues/60#issuecomment-537217903)
- `Promise.any` moved to stage 3, some minor internal changes, [per October TC39 meeting](https://github.com/babel/proposals/issues/60#issuecomment-538084885)
- `String#replaceAll` moved to stage 3, [per October TC39 meeting](https://github.com/babel/proposals/issues/60#issuecomment-537530013)
- Added [iterator helpers stage 2 proposal](https://github.com/tc39/proposal-iterator-helpers):
  - `Iterator`
    - `Iterator.from`
    - `Iterator#asIndexedPairs`
    - `Iterator#drop`
    - `Iterator#every`
    - `Iterator#filter`
    - `Iterator#find`
    - `Iterator#flatMap`
    - `Iterator#forEach`
    - `Iterator#map`
    - `Iterator#reduce`
    - `Iterator#some`
    - `Iterator#take`
    - `Iterator#toArray`
    - `Iterator#@@toStringTag`
  - `AsyncIterator`
    - `AsyncIterator.from`
    - `AsyncIterator#asIndexedPairs`
    - `AsyncIterator#drop`
    - `AsyncIterator#every`
    - `AsyncIterator#filter`
    - `AsyncIterator#find`
    - `AsyncIterator#flatMap`
    - `AsyncIterator#forEach`
    - `AsyncIterator#map`
    - `AsyncIterator#reduce`
    - `AsyncIterator#some`
    - `AsyncIterator#take`
    - `AsyncIterator#toArray`
    - `AsyncIterator#@@toStringTag`
- Updated `Map#upsert` (`Map#updateOrInsert` before) [proposal](https://github.com/tc39/proposal-upsert)
  - Moved to stage 2, [per October TC39 meeting](https://github.com/babel/proposals/issues/60#issuecomment-537606117)
  - `Map#updateOrInsert` renamed to `Map#upsert`
  - Added `WeakMap#upsert`
  - You can don't pass one of the callbacks
- Added a workaround for iOS Safari MessageChannel + bfcache bug, [#624](https://github.com/zloirock/core-js/issues/624)
- Added a workaround for Chrome 33 / Android 4.4.4 `Promise` bug, [#640](https://github.com/zloirock/core-js/issues/640)
- Replaced broken `URL` constructor in Safari and `URLSearchParams` in Chrome 66-, [#656](https://github.com/zloirock/core-js/issues/656)
- Added compat data for Node up to 12.11, FF 69, Samsung up to 10.2 and Phantom 1.9
- `Math.hypot` marked as not supported in Chrome 77 since [a bug in this method](https://bugs.chromium.org/p/v8/issues/detail?id=9546) was not fixed before the stable Chrome 77 release
- Fixed unnecessary exposing on `Symbol.matchAll` in `esnext.string.match-all`, [#626](https://github.com/zloirock/core-js/issues/626)
- Fixed missed cases [access the `.next` method once, at the beginning, of the iteration protocol](https://github.com/tc39/ecma262/issues/976)
- Show similar `postinstall` messages only once per `npm i`, [#597](https://github.com/zloirock/core-js/issues/597), thanks [@remy](https://github.com/remy)

### [2.6.10 [LEGACY] - 2019.10.13](https://github.com/zloirock/core-js/releases/tag/v2.6.10)
- Show similar `postinstall` messages only once per `npm i`, [#597](https://github.com/zloirock/core-js/issues/597)

### [3.2.1 - 2019.08.12](https://github.com/zloirock/core-js/releases/tag/v3.2.1)
- Added a workaround for possible recursion in microtasks caused by conflicts with other `Promise` polyfills, [#615](https://github.com/zloirock/core-js/issues/615)

### [3.2.0 - 2019.08.09](https://github.com/zloirock/core-js/releases/tag/v3.2.0)
- `Promise.allSettled` moved to stable ES, per July TC39 meeting
- `Promise.any` moved to stage 2, `.errors` property of `AggregateError` instances made non-enumerable, per July TC39 meeting
- `using` statement proposal moved to stage 2, added `Symbol.asyncDispose`, per July TC39 meeting
- Added `Array.isTemplateObject` [stage 2 proposal](https://github.com/tc39/proposal-array-is-template-object), per June TC39 meeting
- Added `Map#updateOrInsert` [stage 1 proposal](https://docs.google.com/presentation/d/1_xtrGSoN1-l2Q74eCXPHBbbrBHsVyqArWN0ebnW-pVQ/), per July TC39 meeting
- Added a fix for [`Math.hypot` V8 7.7 bug](https://bugs.chromium.org/p/v8/issues/detail?id=9546), since it's still not stable without adding results to `core-js-compat`
- Added a workaround for APIs where not possible to replace broken native `Promise`, [#579](https://github.com/zloirock/core-js/issues/579) - added `.finally` and patched `.then` to / on native `Promise` prototype
- Fixed crashing of Opera Presto, [#595](https://github.com/zloirock/core-js/issues/595)
- Fixed incorrect early breaking of `{ Map, Set, WeakMap, WeakSet }.deleteAll`
- Fixed some missed dependencies in entry points
- Added compat data for Node 12.5, FF 67, Safari 13
- Added support of `DISABLE_OPENCOLLECTIVE` env variable to `postinstall` script
- Removed `core-js-pure` dependency from `core-js-compat`, [#590](https://github.com/zloirock/core-js/issues/590)
- Fixed generation of `core-js-compat` on Windows, [#606](https://github.com/zloirock/core-js/issues/606)

### [3.1.4 - 2019.06.15](https://github.com/zloirock/core-js/releases/tag/v3.1.4)
- Refactoring. Many minor internal improvements and fixes like:
  - Improved `Symbol.keyFor` complexity to `O(1)`
  - Fixed the order of arguments validation in `String.prototype.{ endsWith, includes, startsWith }`
  - Internal implementation of `RegExp#flags` helper now respect `dotAll` flag (mainly related to the `pure` version)
  - Performance optimizations related old V8
  - Etc.

### [3.1.3 - 2019.05.27](https://github.com/zloirock/core-js/releases/tag/v3.1.3)
- Fixed `core-js/features/reflect/delete-metadata` entry point
- Some fixes and improvements of the `postinstall` script like support `npm` color config ([#556](https://github.com/zloirock/core-js/issues/556)) or adding support of `ADBLOCK` env variable
- Refactoring and some minor fixes

### [2.6.9 [LEGACY] - 2019.05.27](https://github.com/zloirock/core-js/releases/tag/v2.6.9)
- Some fixes and improvements of the `postinstall` script like support `npm` color config ([#556](https://github.com/zloirock/core-js/issues/556)) or adding support of `ADBLOCK` env variable

### [3.1.2 - 2019.05.22](https://github.com/zloirock/core-js/releases/tag/v3.1.2)
- Added a workaround of a strange `npx` bug on `postinstall`, [#551](https://github.com/zloirock/core-js/issues/551)

### [2.6.8 [LEGACY] - 2019.05.22](https://github.com/zloirock/core-js/releases/tag/v2.6.8)
- Added a workaround of a strange `npx` bug on `postinstall`, [#551](https://github.com/zloirock/core-js/issues/551)

### [3.1.1 - 2019.05.21](https://github.com/zloirock/core-js/releases/tag/v3.1.1)
- Added one more workaround of alternative not completely correct `Symbol` polyfills, [#550](https://github.com/zloirock/core-js/issues/550), [#554](https://github.com/zloirock/core-js/issues/554)
- Reverted `esnext.string.match-all` in some entry points for fix autogeneration of `core-js-compat/entries` and backward `@babel/preset-env` compatibility

### [2.6.7 [LEGACY] - 2019.05.21](https://github.com/zloirock/core-js/releases/tag/v2.6.7)
- Added one more workaround of alternative not completely correct `Symbol` polyfills, [#550](https://github.com/zloirock/core-js/issues/550), [#554](https://github.com/zloirock/core-js/issues/554)

### [3.1.0 - 2019.05.20](https://github.com/zloirock/core-js/releases/tag/v3.1.0)
- `String#matchAll` moved to stable ES, exposed `Symbol.matchAll`, [#516](https://github.com/zloirock/core-js/issues/516)
- `Promise.allSettled` moved to stage 3, [#515](https://github.com/zloirock/core-js/issues/515)
- `String#replaceAll` moved to stage 2, behavior updated by the spec draft, [#524](https://github.com/zloirock/core-js/issues/524)
- `Promise.any` moved to stage 1, [#517](https://github.com/zloirock/core-js/issues/517)
- Removed `es.regexp.flags` dependency from `es.regexp.to-string`, [#536](https://github.com/zloirock/core-js/issues/536), [#537](https://github.com/zloirock/core-js/issues/537)
- Fixed IE8- non-enumerable properties support in `Object.{ assign, entries, values }`, [#541](https://github.com/zloirock/core-js/issues/541)
- Fixed support of primitives in `Object.getOwnPropertySymbols` in Chrome 38 / 39, [#539](https://github.com/zloirock/core-js/issues/539)
- `window.postMessage`-based task implementation uses location origin over `'*'`, [#542](https://github.com/zloirock/core-js/issues/542)
- Lookup `PromiseConstructor.resolve` only once in `Promise` combinators, [tc39/ecma262#1506](https://github.com/tc39/ecma262/pull/1506)
- Temporarily removed `core-js` dependency from `core-js-compat` since it's required for missed at this moment feature
- Show a message on `postinstall`
- Added compat data for Chrome 76, FF 67, Node 12

### [2.6.6 [LEGACY] - 2019.05.20](https://github.com/zloirock/core-js/releases/tag/v2.6.6)
- Fixed IE8- non-enumerable properties support in `Object.{ assign, entries, values }`, [#541](https://github.com/zloirock/core-js/issues/541)
- Fixed support of primitives in `Object.getOwnPropertySymbols` in Chrome 38 / 39, [#539](https://github.com/zloirock/core-js/issues/539)
- Show a message on `postinstall`

### [3.0.1 - 2019.04.06](https://github.com/zloirock/core-js/releases/tag/v3.0.1)
- Fixed some cases of work with malformed URI sequences in `URLSearchParams`, [#525](https://github.com/zloirock/core-js/issues/525)
- Added a workaround for a rollup issue, [#513](https://github.com/zloirock/core-js/issues/513)

### [3.0.0 - 2019.03.19](https://github.com/zloirock/core-js/releases/tag/v3.0.0)
- Features
  - Add new features:
    - `Object.fromEntries` ([ECMAScript 2019](https://github.com/tc39/proposal-object-from-entries))
    - `Symbol#description` ([ECMAScript 2019](https://tc39.es/ecma262/#sec-symbol.prototype.description))
    - New `Set` methods ([stage 2 proposal](https://github.com/tc39/proposal-set-methods))
      - `Set#difference`
      - `Set#intersection`
      - `Set#isDisjointFrom`
      - `Set#isSubsetOf`
      - `Set#isSupersetOf`
      - `Set#symmetricDifference`
      - `Set#union`
    - `Promise.allSettled` ([stage 2 proposal](https://github.com/tc39/proposal-promise-allSettled))
    - Getting last item from `Array` ([stage 1 proposal](https://github.com/tc39/proposal-array-last))
      - `Array#lastItem`
      - `Array#lastIndex`
    - `String#replaceAll` ([stage 1 proposal](https://github.com/tc39/proposal-string-replaceall))
    - `String#codePoints` ([stage 1 proposal](https://github.com/tc39/proposal-string-prototype-codepoints))
    - New collections methods ([stage 1 proposal](https://github.com/tc39/proposal-collection-methods))
      - `Map.groupBy`
      - `Map.keyBy`
      - `Map#deleteAll`
      - `Map#every`
      - `Map#filter`
      - `Map#find`
      - `Map#findKey`
      - `Map#includes`
      - `Map#keyOf`
      - `Map#mapKeys`
      - `Map#mapValues`
      - `Map#merge`
      - `Map#reduce`
      - `Map#some`
      - `Map#update`
      - `Set#addAll`
      - `Set#deleteAll`
      - `Set#every`
      - `Set#filter`
      - `Set#find`
      - `Set#join`
      - `Set#map`
      - `Set#reduce`
      - `Set#some`
      - `WeakMap#deleteAll`
      - `WeakSet#addAll`
      - `WeakSet#deleteAll`
    - `compositeKey` and `compositeSymbol` methods ([stage 1 proposal](https://github.com/tc39/proposal-richer-keys/tree/master/compositeKey))
    - `Number.fromString` ([stage 1 proposal](https://github.com/tc39/proposal-number-fromstring))
    - `Math.seededPRNG` ([stage 1 proposal](https://github.com/tc39/proposal-seeded-random))
    - `Symbol.patternMatch` ([for stage 1 pattern matching proposal](https://github.com/tc39/proposal-pattern-matching))
    - `Symbol.dispose` ([for stage 1 `using` statement proposal](https://github.com/tc39/proposal-explicit-resource-management))
    - `Promise.any` (with `AggregateError`) ([stage 0 proposal](https://github.com/tc39/proposal-promise-any))
    - `URL` and `URLSearchParams` [from `URL` standard](https://url.spec.whatwg.org/), also [stage 0 proposal to ECMAScript](https://github.com/jasnell/proposal-url)
      - `URL`
        - `URL#href`
        - `URL#origin`
        - `URL#protocol`
        - `URL#username`
        - `URL#password`
        - `URL#host`
        - `URL#hostname`
        - `URL#port`
        - `URL#pathname`
        - `URL#search`
        - `URL#searchParams`
        - `URL#hash`
        - `URL#toString`
        - `URL#toJSON`
      - `URLSearchParams`
        - `URLSearchParams#append`
        - `URLSearchParams#delete`
        - `URLSearchParams#get`
        - `URLSearchParams#getAll`
        - `URLSearchParams#has`
        - `URLSearchParams#set`
        - `URLSearchParams#sort`
        - `URLSearchParams#toString`
        - `URLSearchParams#keys`
        - `URLSearchParams#values`
        - `URLSearchParams#entries`
        - `URLSearchParams#@@iterator`
    - `.forEach` method on iterable DOM collections ([#329](https://github.com/zloirock/core-js/issues/329))
  - Improve existing features:
    - Add triggering unhandled `Promise` rejection events (instead of only global handlers), [#205](https://github.com/zloirock/core-js/issues/205).
    - Wrap `fetch` for correct with polyfilled `Promise` and preventing problems like [#178](https://github.com/zloirock/core-js/issues/178), [#332](https://github.com/zloirock/core-js/issues/332), [#371](https://github.com/zloirock/core-js/issues/371).
    - Add support of `@@isConcatSpreadable` to `Array#concat`.
    - Add support of `@@species` to `Array#{concat, filter, map, slice, splice}`.
    - Add direct `.exec` calling to `RegExp#{@@replace, @@split, @@match, @@search}`. Also, added fixes for `RegExp#exec` method. [#411](https://github.com/zloirock/core-js/issues/411), [#434](https://github.com/zloirock/core-js/issues/434), [#453](https://github.com/zloirock/core-js/issues/453), thanks [**@nicolo-ribaudo**](https://github.com/nicolo-ribaudo).
    - Correct iterators prototypes chain, related [#261](https://github.com/zloirock/core-js/issues/261).
    - Correct Typed Arrays prototypes chain, related [#378](https://github.com/zloirock/core-js/issues/378).
    - Make the internal state of polyfilled features completely unobservable, [#146](https://github.com/zloirock/core-js/issues/146).
    - Add validation of receiver's internal class to missed non-generic methods.
    - Fix descriptors of global properties.
    - In the version without global pollution, if `Object#toString` does not support `@@toStringTag`, add to wrapped prototypes own `toString` method with `@@toStringTag` logic, see [#199](https://github.com/zloirock/core-js/issues/199).
  - Update standard features and proposals:
    - `asap` (old stage 0 proposal) replaced by `queueMicrotask` ([a part of HTML spec](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#dom-queuemicrotask))
    - Update [`Observable`](https://github.com/tc39/proposal-observable) (#257, #276, etc.)
    - Update `Array#flatten` -> `Array#flat` and `Array#flatMap`
    - Update `global` [stage 3 proposal](https://github.com/tc39/proposal-global) - rename `global` to `globalThis`
    - Update `String#matchAll` ([proposal-string-matchall#17](https://github.com/tc39/proposal-string-matchall/pull/17), [proposal-string-matchall#38](https://github.com/tc39/proposal-string-matchall/pull/38), [proposal-string-matchall#41](https://github.com/tc39/proposal-string-matchall/pull/41), etc.) and move to the stage 3
    - Update `.name` properties of `String#{trimStart, trimEnd , trimLeft, trimRight}`, move to the stage 3
    - Remove Mongolian vowel separator (U+180E) from the list of whitespaces for methods like `String#trim` (ES6 -> ES7)
  - Mark ES2016, ES2017, ES2018, ES2019 features as stable:
    - `Array#{ flat, flatMap }`
    - `{ Array, %TypedArray% }#includes`
    - `Object.{ values, entries}`
    - `Object.getOwnPropertyDescriptors`
    - `String#{ padStart, padEnd }`
    - `String#{ trimStart, trimEnd, trimLeft, trimRight }`
    - `Promise#finally`
    - `Symbol.asyncIterator`
    - `Object#__(define|lookup)[GS]etter__`
  - Remove obsolete features:
    - `Error.isError` (withdrawn)
    - `System.global` and `global` (replaced by `globalThis`)
    - `Map#toJSON` and `Set#toJSON` (rejected)
    - `RegExp.escape` (rejected)
    - `Reflect.enumerate` (removed from the spec)
    - Unnecessary iteration methods from `CSSRuleList`, `MediaList`, `StyleSheetList`
  - **No more non-standard features**, finally removed:
    - `Dict`
    - `Object.{classof, isObject, define, make}`
    - `Function#part`
    - `Number#@@iterator`
    - `String#{escapeHTML, unescapeHTML}`
    - `delay`
  - Add `.sham` flag to features which can't be properly polyfilled and / or not recommended for usage:
    - `Symbol` constructor - we can't add new primitives. `Object.prototype` accessors too expensive.
    - `Object.{create, defineProperty, defineProperties, getOwnPropertyDescriptor, getOwnPropertyDescriptors}`, `Reflect.{defineProperty, getOwnPropertyDescriptor}` can't be properly polyfilled without descriptors support.
    - `Object.{freeze, seal, preventExtensions}`, `Reflect.preventExtensions` can't be properly polyfilled in ES3 environment.
    - `Object.getPrototypeOf` can be deceived in ES3 environment.
    - `Reflect.construct` can't be polyfilled for a correct work with `newTarget` argument on built-ins.
    - Typed Array constructors polyfill is quite correct but too expensive.
    - `URL` constructor in engines without descriptors support.
- Bug and compatibility fixes:
  - Fix deoptimisation of iterators in V8, [#377](https://github.com/zloirock/core-js/issues/377).
  - Fix import of property before constructor which should contain this property, [#262](https://github.com/zloirock/core-js/issues/262).
  - Fix some cases of IE11 `WeakMap` frozen keys fallback, [#384](https://github.com/zloirock/core-js/issues/384).
  - Fix non-enumerable integer keys issue because of Nashorn ~ JDK8 bug, [#389](https://github.com/zloirock/core-js/issues/389).
  - Fix [Safari 12.0 `Array#reverse` bug](https://bugs.webkit.org/show_bug.cgi?id=188794).
  - One more fix for microtasks in iOS related [#339](https://github.com/zloirock/core-js/issues/339).
  - Added a fallback for [Rhino bug](https://github.com/mozilla/rhino/issues/346), [#440](https://github.com/zloirock/core-js/issues/440).
  - Many other internal fixes and improvements.
- Repository:
  - Change `core-js` repository structure to monorepo with packages in `/packages/` directory.
  - Clean-up it, remove all possible duplicates, generated files, etc.
- Packages:
  - **Extract a version without global namespace pollution to a separate `core-js-pure` package (replacement for `core-js/library`).**
  - **Leave only one pair of bundles (global, with all polyfills) and move it to `core-js-bundle` package.**
  - Remove bundling logic from `core-js` package, leave it only in `core-js-builder` package.
  - Clean-up packages.
  - Because of all approaches, **reduce size of packages from ~2mb for `core-js@2` to**:
    - **~500kb for `core-js` package**
    - **~440kb for `core-js-pure` package**
  - Finally remove `bower.json`
- CommonJS API, namespaces:
  - Add availability [configuration of aggressiveness](https://github.com/zloirock/core-js/blob/v3.0.0/README.md#configurable-level-of-aggressiveness).
  - Move `core-js/library` to separate `core-js-pure` package.
  - Because of removing all non-standard features, we no longer need `core-js/shim` entry point, replace it just with `core-js`.
  - Move all features from ES5, ES2015, ES2016, ES2017, ES2018 and ES2019 to one namespace for stable ES - it's available as `core-js/es`, all those features in `modules` folder has `es.` prefix.
  - Change prefix for ES proposals from `es7.` to `esnext.`, they no longer available in `core-js/es7`, use `core-js/stage/*` instead of that.
  - Rename `core-js(/library)/fn` to `core-js(-pure)/features` for improve readability.
  - Allow more granular inclusion of features from `/es/` path (for example, `core-js/es/array/from`).
  - Add `/stable/` entry points as an equal of `/features/` for stable features, without proposals.
  - Add `/proposals/` entry points for allow include all features from one proposal (for example, `core-js/proposals/reflect-metadata`).
  - Add `/es|stable|features/instance/` entry points for getting polyfill of the related method for passed instance (could be used in cases like `babel-runtime`).
  - Split typed arrays polyfills. Now you can, for example, load only required method (for example, `core-js/es/typed-array/from`).
  - Extract well-known symbols definition from `es.symbol` module for loading only required features, for example, in MS Edge.
  - Rename `web.dom` namespace to `web.dom-collections`.
  - Rename `es6.regexp.{match, replace, search, split}` -> `es.string.{match, replace, search, split}` - mainly it's fixes / adding support of well-known symbols to string methods, only in second place adding related methods to regexp prototype.
  - Relax `/modules/` directory by moving internal modules to `/internals/` directory.
  - Remove deprecated array entry points: `core-js(/library)/fn/array/{pop, push, reverse, shift, unshift}`.
  - `core` object no longer available in the global version, entry points which previously returned it now returns `globalThis` object. Also, don't set global `core` property.
  - Add some missing entry points.
- Tools, tests, code quality:
  - Added `core-js-compat` package with:
    - Data about the necessity of `core-js` modules and API for getting a list of required `core-js` modules by `browserslist` query, [#466](https://github.com/zloirock/core-js/issues/466).
    - Data which modules load by each entry point (mainly useful for tools like `@babel/preset-env`).
    - Data which modules added in minor versions (mainly useful for tools like `@babel/preset-env`).
  - `core-js-builder` package:
    - Added `targets` option with `browserslist` query.
    - Removed an option for generation bundle of a version without global namespace pollution - now it's an odd use case.
    - Removed UMD wrapper from a generated code of bundles - we don't need it for a global polyfill.
  - **Getting rid of LiveScript**, usage another language in JS standard library looks strange and impedes usage of tools like ESLint:
    - Tests are rewritten to JS.
    - Scripts are rewritten to JS.
  - Babel with minimalistic config (which should work anywhere) used on tests.
  - ESLint used on tests and tools.
  - Source code refactored for improving readability.

### [2.6.5 - 2019.02.15](https://github.com/zloirock/core-js/releases/tag/v2.6.5)
- Fixed buggy `String#padStart` and `String#padEnd` mobile Safari implementations, [#414](https://github.com/zloirock/core-js/issues/414).

### [2.6.4 - 2019.02.07](https://github.com/zloirock/core-js/releases/tag/v2.6.4)
- Added a workaround against crushing an old IE11.0.9600.16384 build, [#485](https://github.com/zloirock/core-js/issues/485).

### [2.6.3 - 2019.01.22](https://github.com/zloirock/core-js/releases/tag/v2.6.3)
- Added a workaround for `babel-minify` bug, [#479](https://github.com/zloirock/core-js/issues/479)

### [2.6.2 - 2019.01.10](https://github.com/zloirock/core-js/releases/tag/v2.6.2)
- Fixed handling of `$` in `String#replace`, [#471](https://github.com/zloirock/core-js/issues/471)

### [2.6.1 - 2018.12.18](https://github.com/zloirock/core-js/releases/tag/v2.6.1)
- Fixed an issue with minified version, [#463](https://github.com/zloirock/core-js/issues/463), [#465](https://github.com/zloirock/core-js/issues/465)

### [2.6.0 - 2018.12.05](https://github.com/zloirock/core-js/releases/tag/v2.6.0)
- Add direct `.exec` calling to `RegExp#{@@replace, @@split, @@match, @@search}`. Also, added fixes for `RegExp#exec` method. [#428](https://github.com/zloirock/core-js/issues/428), [#435](https://github.com/zloirock/core-js/issues/435), [#458](https://github.com/zloirock/core-js/issues/458), thanks [**@nicolo-ribaudo**](https://github.com/nicolo-ribaudo).

### [2.5.7 - 2018.05.26](https://github.com/zloirock/core-js/releases/tag/v2.5.7)
- Get rid of reserved variable name `final`, related [#400](https://github.com/zloirock/core-js/issues/400)

### [2.5.6 - 2018.05.07](https://github.com/zloirock/core-js/releases/tag/v2.5.6)
- Forced replace native `Promise` in V8 6.6 (Node 10 and Chrome 66) because of [a bug with resolving custom thenables](https://bugs.chromium.org/p/chromium/issues/detail?id=830565)
- Added a workaround for usage buggy native LG WebOS 2 `Promise` in microtask implementation, [#396](https://github.com/zloirock/core-js/issues/396)
- Added modern version internal debugging information about used versions

### [2.5.5 - 2018.04.08](https://github.com/zloirock/core-js/releases/tag/v2.5.5)
- Fix some edge cases of `Reflect.set`, [#392](https://github.com/zloirock/core-js/issues/392) and [#393](https://github.com/zloirock/core-js/issues/393)

### [2.5.4 - 2018.03.27](https://github.com/zloirock/core-js/releases/tag/v2.5.4)
- Fixed one case of deoptimization built-in iterators in V8, related [#377](https://github.com/zloirock/core-js/issues/377)
- Fixed some cases of iterators feature detection, [#368](https://github.com/zloirock/core-js/issues/368)
- Fixed manually entered NodeJS domains issue in `Promise`, [#367](https://github.com/zloirock/core-js/issues/367)
- Fixed `Number.{parseInt, parseFloat}` entry points
- Fixed `__(define|lookup)[GS]etter__` export in the `library` version

### [2.5.3 - 2017.12.12](https://github.com/zloirock/core-js/releases/tag/v2.5.3)
- Fixed calling `onunhandledrejectionhandler` multiple times for one `Promise` chain, [#318](https://github.com/zloirock/core-js/issues/318)
- Forced replacement of `String#{padStart, padEnd}` in Safari 10 because of [a bug](https://bugs.webkit.org/show_bug.cgi?id=161944), [#280](https://github.com/zloirock/core-js/issues/280)
- Fixed `Array#@@iterator` in a very rare version of `WebKit`, [#236](https://github.com/zloirock/core-js/issues/236) and [#237](https://github.com/zloirock/core-js/issues/237)
- One more [#345](https://github.com/zloirock/core-js/issues/345)-related fix

### [2.5.2 - 2017.12.09](https://github.com/zloirock/core-js/releases/tag/v2.5.2)
- `MutationObserver` no longer used for microtask implementation in iOS Safari because of bug with scrolling, [#339](https://github.com/zloirock/core-js/issues/339)
- Fixed `JSON.stringify(undefined, replacer)` case in the wrapper from the `Symbol` polyfill, [#345](https://github.com/zloirock/core-js/issues/345)
- `Array()` calls changed to `new Array()` for V8 optimization

### [2.5.1 - 2017.09.01](https://github.com/zloirock/core-js/releases/tag/v2.5.1)
- Updated `Promise#finally` per [tc39/proposal-promise-finally#37](https://github.com/tc39/proposal-promise-finally/issues/37)
- Optimized usage of some internal helpers for reducing size of `shim` version
- Fixed some entry points for virtual methods

### [2.5.0 - 2017.08.05](https://github.com/zloirock/core-js/releases/tag/v2.5.0)
- Added `Promise#finally` [stage 3 proposal](https://github.com/tc39/proposal-promise-finally), [#225](https://github.com/zloirock/core-js/issues/225)
- Added `Promise.try` [stage 1 proposal](https://github.com/tc39/proposal-promise-try)
- Added `Array#flatten` and `Array#flatMap` [stage 1 proposal](https://tc39.es/proposal-flatMap/)
- Added `.of` and `.from` methods on collection constructors [stage 1 proposal](https://github.com/tc39/proposal-setmap-offrom):
  - `Map.of`
  - `Set.of`
  - `WeakSet.of`
  - `WeakMap.of`
  - `Map.from`
  - `Set.from`
  - `WeakSet.from`
  - `WeakMap.from`
- Added `Math` extensions [stage 1 proposal](https://github.com/rwaldron/proposal-math-extensions), [#226](https://github.com/zloirock/core-js/issues/226):
  - `Math.clamp`
  - `Math.DEG_PER_RAD`
  - `Math.degrees`
  - `Math.fscale`
  - `Math.RAD_PER_DEG`
  - `Math.radians`
  - `Math.scale`
- Added `Math.signbit` [stage 1 proposal](https://github.com/tc39/proposal-Math.signbit)
- Updated `global` [stage 3 proposal](https://github.com/tc39/proposal-global) - added `global` global object, `System.global` deprecated
- Updated `Object.getOwnPropertyDescriptors` to the [final version](https://tc39.es/ecma262/2017/#sec-object.getownpropertydescriptors) - it should not create properties if descriptors are `undefined`
- Updated the list of iterable DOM collections, [#249](https://github.com/zloirock/core-js/issues/249), added:
  - `CSSStyleDeclaration#@@iterator`
  - `CSSValueList#@@iterator`
  - `ClientRectList#@@iterator`
  - `DOMRectList#@@iterator`
  - `DOMStringList#@@iterator`
  - `DataTransferItemList#@@iterator`
  - `FileList#@@iterator`
  - `HTMLAllCollection#@@iterator`
  - `HTMLCollection#@@iterator`
  - `HTMLFormElement#@@iterator`
  - `HTMLSelectElement#@@iterator`
  - `MimeTypeArray#@@iterator`
  - `NamedNodeMap#@@iterator`
  - `PaintRequestList#@@iterator`
  - `Plugin#@@iterator`
  - `PluginArray#@@iterator`
  - `SVGLengthList#@@iterator`
  - `SVGNumberList#@@iterator`
  - `SVGPathSegList#@@iterator`
  - `SVGPointList#@@iterator`
  - `SVGStringList#@@iterator`
  - `SVGTransformList#@@iterator`
  - `SourceBufferList#@@iterator`
  - `TextTrackCueList#@@iterator`
  - `TextTrackList#@@iterator`
  - `TouchList#@@iterator`
- Updated stages of proposals:
  - [`Object.getOwnPropertyDescriptors`](https://github.com/tc39/proposal-object-getownpropertydescriptors) to [stage 4 (ES2017)](https://tc39.es/ecma262/2017/#sec-object.getownpropertydescriptors)
  - [String padding](https://github.com/tc39/proposal-string-pad-start-end) to [stage 4 (ES2017)](https://tc39.es/ecma262/2017/#sec-string.prototype.padend)
  - [`global`](https://github.com/tc39/proposal-global) to [stage 3](https://github.com/tc39/notes/blob/main/meetings/2016-09/sept-28.md#revisit-systemglobal--global)
  - [String trimming](https://github.com/tc39/proposal-string-left-right-trim) to [stage 2](https://github.com/tc39/notes/blob/main/meetings/2016-07/jul-27.md#10iic-trimstarttrimend)
- Updated typed arrays to the modern (ES2016+) arguments validation,
[#293](https://github.com/zloirock/core-js/pull/293)
- Fixed `%TypedArray%.from` Safari bug, [#285](https://github.com/zloirock/core-js/issues/285)
- Fixed compatibility with old version of Prototype.js, [#278](https://github.com/zloirock/core-js/issues/278), [#289](https://github.com/zloirock/core-js/issues/289)
- `Function#name` no longer cache the result for correct behavior with inherited constructors, [#296](https://github.com/zloirock/core-js/issues/296)
- Added errors on incorrect context of collection methods, [#272](https://github.com/zloirock/core-js/issues/272)
- Fixed conversion typed array constructors to string, fix [#300](https://github.com/zloirock/core-js/issues/300)
- Fixed `Set#size` with debugger ReactNative for Android, [#297](https://github.com/zloirock/core-js/issues/297)
- Fixed an issue with Electron-based debugger, [#230](https://github.com/zloirock/core-js/issues/230)
- Fixed compatibility with incomplete third-party `WeakMap` polyfills, [#252](https://github.com/zloirock/core-js/pull/252)
- Added a fallback for `Date#toJSON` in engines without native `Date#toISOString`, [#220](https://github.com/zloirock/core-js/issues/220)
- Added support for Sphere Dispatch API, [#286](https://github.com/zloirock/core-js/pull/286)
- Seriously changed the coding style and the [ESLint config](https://github.com/zloirock/core-js/blob/v2.5.0/.eslintrc.js)
- Updated many dev dependencies (`webpack`, `uglify`, etc)
- Some other minor fixes and optimizations

### [2.4.1 - 2016.07.18](https://github.com/zloirock/core-js/releases/tag/v2.4.1)
- Fixed `script` tag for some parsers, [#204](https://github.com/zloirock/core-js/issues/204), [#216](https://github.com/zloirock/core-js/issues/216)
- Removed some unused variables, [#217](https://github.com/zloirock/core-js/issues/217), [#218](https://github.com/zloirock/core-js/issues/218)
- Fixed MS Edge `Reflect.construct` and `Reflect.apply` - they should not allow primitive as `argumentsList` argument

### [1.2.7 [LEGACY] - 2016.07.18](https://github.com/zloirock/core-js/releases/tag/v1.2.7)
- Some fixes for issues like [#159](https://github.com/zloirock/core-js/issues/159), [#186](https://github.com/zloirock/core-js/issues/186), [#194](https://github.com/zloirock/core-js/issues/194), [#207](https://github.com/zloirock/core-js/issues/207)

### [2.4.0 - 2016.05.08](https://github.com/zloirock/core-js/releases/tag/v2.4.0)
- Added `Observable`, [stage 1 proposal](https://github.com/tc39/proposal-observable)
- Fixed behavior `Object.{getOwnPropertySymbols, getOwnPropertyDescriptor}` and `Object#propertyIsEnumerable` on `Object.prototype`
- `Reflect.construct` and `Reflect.apply` should throw an error if `argumentsList` argument is not an object, [#194](https://github.com/zloirock/core-js/issues/194)

### [2.3.0 - 2016.04.24](https://github.com/zloirock/core-js/releases/tag/v2.3.0)
- Added `asap` for enqueuing microtasks, [stage 0 proposal](https://github.com/tc39/notes/blob/main/meetings/2014-09/sept-25.md#510-globalasap-for-enqueuing-a-microtask)
- Added well-known symbol `Symbol.asyncIterator` for [stage 2 async iteration proposal](https://github.com/tc39/proposal-async-iteration)
- Added well-known symbol `Symbol.observable` for [stage 1 observables proposal](https://github.com/tc39/proposal-observable)
- `String#{padStart, padEnd}` returns original string if filler is empty string, [TC39 meeting notes](https://github.com/tc39/notes/blob/main/meetings/2016-03/march-29.md#stringprototypepadstartpadend)
- `Object.values` and `Object.entries` moved to stage 4 from 3, [TC39 meeting notes](https://github.com/tc39/notes/blob/main/meetings/2016-03/march-29.md#objectvalues--objectentries)
- `System.global` moved to stage 2 from 1, [TC39 meeting notes](https://github.com/tc39/notes/blob/main/meetings/2016-03/march-29.md#systemglobal)
- `Map#toJSON` and `Set#toJSON` rejected and will be removed from the next major release, [TC39 meeting notes](https://github.com/tc39/notes/blob/main/meetings/2016-03/march-31.md#mapprototypetojsonsetprototypetojson)
- `Error.isError` withdrawn and will be removed from the next major release, [TC39 meeting notes](https://github.com/tc39/notes/blob/main/meetings/2016-03/march-29.md#erroriserror)
- Added fallback for `Function#name` on non-extensible functions and functions with broken `toString` conversion, [#193](https://github.com/zloirock/core-js/issues/193)

### [2.2.2 - 2016.04.06](https://github.com/zloirock/core-js/releases/tag/v2.2.2)
- Added conversion `-0` to `+0` to `Array#{indexOf, lastIndexOf}`, [ES2016 fix](https://github.com/tc39/ecma262/pull/316)
- Added fixes for some `Math` methods in Tor Browser
- `Array.{from, of}` no longer calls prototype setters
- Added workaround over Chrome DevTools strange behavior, [#186](https://github.com/zloirock/core-js/issues/186)

### [2.2.1 - 2016.03.19](https://github.com/zloirock/core-js/releases/tag/v2.2.1)
- Fixed `Object.getOwnPropertyNames(window)` `2.1+` versions bug, [#181](https://github.com/zloirock/core-js/issues/181)

### [2.2.0 - 2016.03.15](https://github.com/zloirock/core-js/releases/tag/v2.2.0)
- Added `String#matchAll`, [proposal](https://github.com/tc39/proposal-string-matchall)
- Added `Object#__(define|lookup)[GS]etter__`, [annex B ES2017](https://github.com/tc39/ecma262/pull/381)
- Added `@@toPrimitive` methods to `Date` and `Symbol`
- Fixed `%TypedArray%#slice` in Edge ~ 13 (throws with `@@species` and wrapped / inherited constructor)
- Some other minor fixes

### [2.1.5 - 2016.03.12](https://github.com/zloirock/core-js/releases/tag/v2.1.5)
- Improved support NodeJS domains in `Promise#then`, [#180](https://github.com/zloirock/core-js/issues/180)
- Added fallback for `Date#toJSON` bug in Qt Script, [#173](https://github.com/zloirock/core-js/issues/173#issuecomment-193972502)

### [2.1.4 - 2016.03.08](https://github.com/zloirock/core-js/releases/tag/v2.1.4)
- Added fallback for `Symbol` polyfill in Qt Script, [#173](https://github.com/zloirock/core-js/issues/173)
- Added one more fallback for IE11 `Script Access Denied` error with iframes, [#165](https://github.com/zloirock/core-js/issues/165)

### [2.1.3 - 2016.02.29](https://github.com/zloirock/core-js/releases/tag/v2.1.3)
- Added fallback for [`es6-promise` package bug](https://github.com/stefanpenner/es6-promise/issues/169), [#176](https://github.com/zloirock/core-js/issues/176)

### [2.1.2 - 2016.02.29](https://github.com/zloirock/core-js/releases/tag/v2.1.2)
- Some minor `Promise` fixes:
  - Browsers `rejectionhandled` event better HTML spec complaint
  - Errors in unhandled rejection handlers should not cause any problems
  - Fixed typo in feature detection

### [2.1.1 - 2016.02.22](https://github.com/zloirock/core-js/releases/tag/v2.1.1)
- Some `Promise` improvements:
  - Feature detection:
    - **Added detection unhandled rejection tracking support - now it's available everywhere**, [#140](https://github.com/zloirock/core-js/issues/140)
    - Added detection `@@species` pattern support for completely correct subclassing
    - Removed usage `Object.setPrototypeOf` from feature detection and noisy console message about it in FF
  - `Promise.all` fixed for some very specific cases

### [2.1.0 - 2016.02.09](https://github.com/zloirock/core-js/releases/tag/v2.1.0)
- **API**:
  - ES5 polyfills are split and logic, used in other polyfills, moved to internal modules
    - **All entry point works in ES3 environment like IE8- without `core-js/(library/)es5`**
    - **Added all missed single entry points for ES5 polyfills**
    - Separated ES5 polyfills moved to the ES6 namespace. Why?
      - Mainly, for prevent duplication features in different namespaces - logic of most required ES5 polyfills changed in ES6+:
        - Already added changes for: `Object` statics - should accept primitives, new whitespaces lists in `String#trim`, `parse(Int|float)`, `RegExp#toString` logic, `String#split`, etc
        - Should be changed in the future: `@@species` and `ToLength` logic in `Array` methods, `Date` parsing, `Function#bind`, etc
        - Should not be changed only several features like `Array.isArray` and `Date.now`
      - Some ES5 polyfills required for modern engines
    - All old entry points should work fine, but in the next major release API can be changed
  - `Object.getOwnPropertyDescriptors` moved to the stage 3, [January TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2016-01/jan-28.md#objectgetownpropertydescriptors-to-stage-3-jordan-harband-low-priority-but-super-quick)
  - Added `umd` option for [custom build process](https://github.com/zloirock/core-js/blob/v2.1.0/README.md#custom-build-from-external-scripts), [#169](https://github.com/zloirock/core-js/issues/169)
  - Returned entry points for `Array` statics, removed in `2.0`, for compatibility with `babel` `6` and for future fixes
- **Deprecated**:
  - `Reflect.enumerate` deprecated and will be removed from the next major release, [January TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2016-01/jan-28.md#5xix-revisit-proxy-enumerate---revisit-decision-to-exhaust-iterator)
- **New Features**:
  - Added [`Reflect` metadata API](https://microsoft.github.io/reflect-metadata/) as a pre-strawman feature, [#152](https://github.com/zloirock/core-js/issues/152):
    - `Reflect.defineMetadata`
    - `Reflect.deleteMetadata`
    - `Reflect.getMetadata`
    - `Reflect.getMetadataKeys`
    - `Reflect.getOwnMetadata`
    - `Reflect.getOwnMetadataKeys`
    - `Reflect.hasMetadata`
    - `Reflect.hasOwnMetadata`
    - `Reflect.metadata`
  - Implementation / fixes `Date#toJSON`
  - Fixes for `parseInt` and `Number.parseInt`
  - Fixes for `parseFloat` and `Number.parseFloat`
  - Fixes for `RegExp#toString`
  - Fixes for `Array#sort`
  - Fixes for `Number#toFixed`
  - Fixes for `Number#toPrecision`
  - Additional fixes for `String#split` (`RegExp#@@split`)
- **Improvements**:
  - Correct subclassing wrapped collections, `Number` and `RegExp` constructors with native class syntax
  - Correct support `SharedArrayBuffer` and buffers from other realms in typed arrays wrappers
  - Additional validations for `Object.{defineProperty, getOwnPropertyDescriptor}` and `Reflect.defineProperty`
- **Bug Fixes**:
  - Fixed some cases `Array#lastIndexOf` with negative second argument

### [2.0.3 - 2016.01.11](https://github.com/zloirock/core-js/releases/tag/v2.0.3)
- Added fallback for V8 ~ Chrome 49 `Promise` subclassing bug causes unhandled rejection on feature detection, [#159](https://github.com/zloirock/core-js/issues/159)
- Added fix for very specific environments with global `window === null`

### [2.0.2 - 2016.01.04](https://github.com/zloirock/core-js/releases/tag/v2.0.2)
- Temporarily removed `length` validation from `Uint8Array` constructor wrapper. Reason - [bug in `ws` module](https://github.com/websockets/ws/pull/645) (-> `socket.io`) which passes to `Buffer` constructor -> `Uint8Array` float and uses [the `V8` bug](https://bugs.chromium.org/p/v8/issues/detail?id=4552) for conversion to int (by the spec should be thrown an error). [It creates problems for many people.](https://github.com/karma-runner/karma/issues/1768) I hope, it will be returned after fixing this bug in `V8`.

### [2.0.1 - 2015.12.31](https://github.com/zloirock/core-js/releases/tag/v2.0.1)
- Forced usage `Promise.resolve` polyfill in the `library` version for correct work with wrapper
- `Object.assign` should be defined in the strict mode -> throw an error on extension non-extensible objects, [#154](https://github.com/zloirock/core-js/issues/154)

### [2.0.0 - 2015.12.24](https://github.com/zloirock/core-js/releases/tag/v2.0.0)
- Added implementations and fixes [Typed Arrays](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-6-typed-arrays)-related features
  - `ArrayBuffer`, `ArrayBuffer.isView`, `ArrayBuffer#slice`
  - `DataView` with all getter / setter methods
  - `Int8Array`, `Uint8Array`, `Uint8ClampedArray`, `Int16Array`, `Uint16Array`, `Int32Array`, `Uint32Array`, `Float32Array` and `Float64Array` constructors
  - `%TypedArray%.{from, of}`, `%TypedArray%#{copyWithin, every, fill, filter, find, findIndex, forEach, indexOf, includes, join, lastIndexOf, map, reduce, reduceRight, reverse, set, slice, some, sort, subarray, values, keys, entries, @@iterator, ...}`
- Added [`System.global`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals), [proposal](https://github.com/tc39/proposal-global), [November TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2015-11/nov-19.md#systemglobal-jhd)
- Added [`Error.isError`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals), [proposal](https://github.com/tc39/proposal-is-error), [November TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2015-11/nov-19.md#jhd-erroriserror)
- Added [`Math.{iaddh, isubh, imulh, umulh}`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals), [proposal](https://gist.github.com/BrendanEich/4294d5c212a6d2254703)
- `RegExp.escape` moved from the `es7` to the non-standard `core` namespace, [July TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2015-07/july-28.md#62-regexpescape) - too slow, but it's condition of stability, [#116](https://github.com/zloirock/core-js/issues/116)
- [`Promise`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-6-promise)
  - Some performance optimizations
  - Added basic support [`rejectionHandled` event / `onrejectionhandled` handler](https://core-js.io/docs/features/ecmascript/promise#h-unhandled-rejection-tracking) to the polyfill
  - Removed usage `@@species` from `Promise.{all, race}`, [November TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2015-11/nov-18.md#conclusionresolution-2)
- Some improvements [collections polyfills](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-6-collections)
  - `O(1)` and preventing possible leaks with frozen keys, [#134](https://github.com/zloirock/core-js/issues/134)
  - Correct observable state object keys
- Renamed `String#{padLeft, padRight}` -> [`String#{padStart, padEnd}`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals), [proposal](https://github.com/tc39/proposal-string-pad-start-end), [November TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2015-11/nov-17.md#conclusionresolution-2) (they want to rename it on each meeting?O_o), [#132](https://github.com/zloirock/core-js/issues/132)
- Added [`String#{trimStart, trimEnd}` as aliases for `String#{trimLeft, trimRight}`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals), [proposal](https://github.com/tc39/proposal-string-left-right-trim), [November TC39 meeting](https://github.com/tc39/notes/blob/main/meetings/2015-11/nov-17.md#conclusionresolution-2)
- Added [annex B HTML methods](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-6-string) - ugly, but also [the part of the spec](https://262.ecma-international.org/6.0/#sec-string.prototype.anchor)
- Added little fix for [`Date#toString`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-6-date) - `new Date(NaN).toString()` [should be `'Invalid Date'`](https://262.ecma-international.org/6.0/#sec-todatestring)
- Added [`{keys, values, entries, @@iterator}` methods to DOM collections](https://core-js.io/docs/features/web-standards/iterable-dom-collections) which should have [iterable interface](https://webidl.spec.whatwg.org/#idl-iterable) or should be [inherited from `Array`](https://heycam.github.io/webidl/#LegacyArrayClass) - `NodeList`, `DOMTokenList`, `MediaList`, `StyleSheetList`, `CSSRuleList`.
- Removed Mozilla `Array` generics - [deprecated and will be removed from FF](https://web.archive.org/web/20151211162424/https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array#Array_generic_methods), [looks like strawman is dead](https://web.archive.org/web/20160805230354/http://wiki.ecmascript.org/doku.php?id=strawman:array_statics), available [alternative shim](https://github.com/plusdude/array-generics)
- Removed `core.log` module
- CommonJS API
  - Added entry points for [virtual methods](https://core-js.io/docs/usage#h-commonjs-and-prototype-methods-without-global-namespace-pollution)
  - Added entry points for [stages proposals](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
  - Some other minor changes
- [Custom build from external scripts](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#custom-build-from-external-scripts) moved to the separate package for preventing problems with dependencies
- Changed `$` prefix for internal modules file names because Team Foundation Server does not support it, [#129](https://github.com/zloirock/core-js/issues/129)
- Additional fix for `SameValueZero` in V8 ~ Chromium 39-42 collections
- Additional fix for FF27 `Array` iterator
- Removed usage shortcuts for `arguments` object - old WebKit bug, [#150](https://github.com/zloirock/core-js/issues/150)
- `{Map, Set}#forEach` non-generic, [#144](https://github.com/zloirock/core-js/issues/144)
- Many other improvements

### [1.2.6 - 2015.11.09](https://github.com/zloirock/core-js/releases/tag/v1.2.6)
- Reject with `TypeError` on attempt resolve promise itself
- Correct behavior with broken `Promise` subclass constructors / methods
- Added `Promise`-based fallback for microtask
- Fixed V8 and FF `Array#{values, @@iterator}.name`
- Fixed IE7- `[1, 2].join(undefined) -> '1,2'`
- Some other fixes / improvements / optimizations

### [1.2.5 - 2015.11.02](https://github.com/zloirock/core-js/releases/tag/v1.2.5)
- Some more `Number` constructor fixes:
  - Fixed V8 ~ Node 0.8 bug: `Number('+0x1')` should be `NaN`
  - Fixed `Number(' 0b1\n')` case, should be `1`
  - Fixed `Number()` case, should be `0`

### [1.2.4 - 2015.11.01](https://github.com/zloirock/core-js/releases/tag/v1.2.4)
- Fixed `Number('0b12') -> NaN` case in the shim
- Fixed V8 ~ Chromium 40- bug - `Weak(Map|Set)#{delete, get, has}` should not throw errors [#124](https://github.com/zloirock/core-js/issues/124)
- Some other fixes and optimizations

### [1.2.3 - 2015.10.23](https://github.com/zloirock/core-js/releases/tag/v1.2.3)
- Fixed some problems related old V8 bug `Object('a').propertyIsEnumerable(0) // => false`, for example, `Object.assign({}, 'qwe')` from the last release
- Fixed `.name` property and `Function#toString` conversion some polyfilled methods
- Fixed `Math.imul` arity in Safari 8-

### [1.2.2 - 2015.10.18](https://github.com/zloirock/core-js/releases/tag/v1.2.2)
- Improved optimizations for V8
- Fixed build process from external packages, [#120](https://github.com/zloirock/core-js/pull/120)
- One more `Object.{assign, values, entries}` fix for [**very** specific case](https://github.com/tc39/proposal-object-values-entries/issues/5)

### [1.2.1 - 2015.10.02](https://github.com/zloirock/core-js/releases/tag/v1.2.1)
- Replaced fix `JSON.stringify` + `Symbol` behavior from `.toJSON` method to wrapping `JSON.stringify` - little more correct, [compat-table/642](https://github.com/compat-table/compat-table/pull/642)
- Fixed typo which broke tasks scheduler in WebWorkers in old FF, [#114](https://github.com/zloirock/core-js/pull/114)

### [1.2.0 - 2015.09.27](https://github.com/zloirock/core-js/releases/tag/v1.2.0)
- Added browser [`Promise` rejection hook](https://github.com/zloirock/core-js/blob/v1.2.0/README.md#unhandled-rejection-tracking), [#106](https://github.com/zloirock/core-js/issues/106)
- Added correct [`IsRegExp`](https://262.ecma-international.org/6.0/#sec-isregexp) logic to [`String#{includes, startsWith, endsWith}`](https://github.com/zloirock/core-js/blob/v1.2.0/README.md#ecmascript-6-string) and [`RegExp` constructor](https://github.com/zloirock/core-js/blob/v1.2.0/README.md#ecmascript-6-regexp), `@@match` case, [example](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Symbol/match#marking_a_regexp_as_not_a_regex)
- Updated [`String#leftPad`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals) [with proposal](https://github.com/tc39/proposal-string-pad-start-end/issues/6): string filler truncated from the right side
- Replaced V8 [`Object.assign`](https://github.com/zloirock/core-js/blob/v1.2.0/README.md#ecmascript-6-object) - its properties order not only incorrect, it is non-deterministic and it causes some problems
- Fixed behavior with deleted in getters properties for `Object.{`[`assign`](https://github.com/zloirock/core-js/blob/v1.2.0/README.md#ecmascript-6-object)`, `[`entries, values`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)`}`, [example](http://goo.gl/iQE01c)
- Fixed [`Math.sinh`](https://github.com/zloirock/core-js/blob/v1.2.0/README.md#ecmascript-6-math) with very small numbers in V8 near Chromium 38
- Some other fixes and optimizations

### [1.1.4 - 2015.09.05](https://github.com/zloirock/core-js/releases/tag/v1.1.4)
- Fixed support symbols in FF34-35 [`Object.assign`](https://github.com/zloirock/core-js/blob/v1.1.4/README.md#ecmascript-6-object)
- Fixed [collections iterators](https://github.com/zloirock/core-js/blob/v1.1.4/README.md#ecmascript-6-iterators) in FF25-26
- Fixed non-generic WebKit [`Array.of`](https://github.com/zloirock/core-js/blob/v1.1.4/README.md#ecmascript-6-array)
- Some other fixes and optimizations

### [1.1.3 - 2015.08.29](https://github.com/zloirock/core-js/releases/tag/v1.1.3)
- Fixed support Node.js domains in [`Promise`](https://github.com/zloirock/core-js/blob/v1.1.3/README.md#ecmascript-6-promise), [#103](https://github.com/zloirock/core-js/issues/103)

### [1.1.2 - 2015.08.28](https://github.com/zloirock/core-js/releases/tag/v1.1.2)
- Added `toJSON` method to [`Symbol`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol) polyfill and to MS Edge implementation for expected `JSON.stringify` result w/o patching this method
- Replaced [`Reflect.construct`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-reflect) implementations w/o correct support third argument
- Fixed `global` detection with changed `document.domain` in \~IE8, [#100](https://github.com/zloirock/core-js/issues/100)

### [1.1.1 - 2015.08.20](https://github.com/zloirock/core-js/releases/tag/v1.1.1)
- Added more correct microtask implementation for [`Promise`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-promise)

### [1.1.0 - 2015.08.17](https://github.com/zloirock/core-js/releases/tag/v1.1.0)
- Updated [string padding](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals) to [actual proposal](https://github.com/tc39/proposal-string-pad-start-end) - renamed, minor internal changes:
  - `String#lpad` -> `String#padLeft`
  - `String#rpad` -> `String#padRight`
- Added [string trim functions](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals) - [proposal](https://github.com/tc39/proposal-string-left-right-trim), de facto standard - required only for IE11- and fixed for some old engines:
  - `String#trimLeft`
  - `String#trimRight`
- [`String#trim`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-string) fixed for some engines by es6 spec and moved from `es5` to single `es6` module
- Split [`es6.object.statics-accept-primitives`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-object)
- Caps for `freeze`-family `Object` methods moved from `es5` to `es6` namespace and joined with [es6 wrappers](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-object)
- `es5` [namespace](https://github.com/zloirock/core-js/blob/v1.1.0/README.md#commonjs) also includes modules, moved to `es6` namespace - you can use it as before
- Increased `MessageChannel` priority in `$.task`, [#95](https://github.com/zloirock/core-js/issues/95)
- Does not get `global.Symbol` on each getting iterator, if you want to use alternative `Symbol` shim - add it before `core-js`
- [`Reflect.construct`](https://github.com/zloirock/core-js/blob/v1.1.0/README.md#ecmascript-6-reflect) optimized and fixed for some cases
- Simplified [`Reflect.enumerate`](https://github.com/zloirock/core-js/blob/v1.1.0/README.md#ecmascript-6-reflect), see [this question](https://esdiscuss.org/topic/question-about-enumerate-and-property-decision-timing)
- Some corrections in [`Math.acosh`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math)
- Fixed [`Math.imul`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math) for old WebKit
- Some fixes in string / RegExp [well-known symbols](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-regexp) logic
- Some other fixes and optimizations

### [1.0.1 - 2015.07.31](https://github.com/zloirock/core-js/releases/tag/v1.0.1)
- Some fixes for final MS Edge, replaced broken native `Reflect.defineProperty`
- Some minor fixes and optimizations
- Changed compression `client/*.min.js` options for safe `Function#name` and `Function#length`, should be fixed [#92](https://github.com/zloirock/core-js/issues/92)

### [1.0.0 - 2015.07.22](https://github.com/zloirock/core-js/releases/tag/v1.0.0)
- Added logic for [well-known symbols](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-regexp):
  - `Symbol.match`
  - `Symbol.replace`
  - `Symbol.split`
  - `Symbol.search`
- Actualized and optimized work with iterables:
  - Optimized  [`Map`, `Set`, `WeakMap`, `WeakSet` constructors](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-collections), [`Promise.all`, `Promise.race`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-promise) for default `Array Iterator`
  - Optimized  [`Array.from`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-array) for default `Array Iterator`
  - Added [`core.getIteratorMethod`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-iterators) helper
- Uses enumerable properties in shimmed instances - collections, iterators, etc for optimize performance
- Added support native constructors to [`Reflect.construct`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-reflect) with 2 arguments
- Added support native constructors to [`Function#bind`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-5) shim with `new`
- Removed obsolete `.clear` methods native [`Weak`-collections](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-collections)
- Maximum modularity, reduced minimal custom build size, separated into submodules:
  - [`es6.reflect`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-reflect)
  - [`es6.regexp`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-regexp)
  - [`es6.math`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math)
  - [`es6.number`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-number)
  - [`es7.object.to-array`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
  - [`core.object`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#object)
  - [`core.string`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#escaping-strings)
  - [`core.iter-helpers`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#ecmascript-6-iterators)
  - Internal modules (`$`, `$.iter`, etc)
- Many other optimizations
- Final cleaning non-standard features
  - Moved `$for` to [separate library](https://github.com/zloirock/forof). This work for syntax - `for-of` loop and comprehensions
  - Moved `Date#{format, formatUTC}` to [separate library](https://github.com/zloirock/dtf). Standard way for this - `ECMA-402`
  - Removed `Math` methods from `Number.prototype`. Slight sugar for simple `Math` methods calling
  - Removed `{Array#, Array, Dict}.turn`
  - Removed `core.global`
- Uses `ToNumber` instead of `ToLength` in [`Number Iterator`](https://github.com/zloirock/core-js/blob/v1.0.0/README.md#number-iterator), `Array.from(2.5)` will be `[0, 1, 2]` instead of `[0, 1]`
- Fixed [#85](https://github.com/zloirock/core-js/issues/85) - invalid `Promise` unhandled rejection message in nested `setTimeout`
- Fixed [#86](https://github.com/zloirock/core-js/issues/86) - support FF extensions
- Fixed [#89](https://github.com/zloirock/core-js/issues/89) - behavior `Number` constructor in strange case

### [0.9.18 - 2015.06.17](https://github.com/zloirock/core-js/releases/tag/v0.9.18)
- Removed `/` from [`RegExp.escape`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals) escaped characters

### [0.9.17 - 2015.06.14](https://github.com/zloirock/core-js/releases/tag/v0.9.17)
- Updated [`RegExp.escape`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals) to the [latest proposal](https://github.com/tc39/proposal-regex-escaping)
- Fixed conflict with webpack dev server + IE buggy behavior

### [0.9.16 - 2015.06.11](https://github.com/zloirock/core-js/releases/tag/v0.9.16)
- More correct order resolving thenable in [`Promise`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-promise) polyfill
- Uses polyfill instead of [buggy V8 `Promise`](https://github.com/zloirock/core-js/issues/78)

### [0.9.15 - 2015.06.09](https://github.com/zloirock/core-js/releases/tag/v0.9.15)
- [Collections](https://github.com/zloirock/core-js/blob/v0.9.15/README.md#ecmascript-6-collections) from `library` version return wrapped native instances
- Fixed collections prototype methods in `library` version
- Optimized [`Math.hypot`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math)

### [0.9.14 - 2015.06.04](https://github.com/zloirock/core-js/releases/tag/v0.9.14)
- Updated [`Promise.resolve` behavior](https://esdiscuss.org/topic/fixing-promise-resolve)
- Added fallback for IE11 buggy `Object.getOwnPropertyNames` + iframe
- Some other fixes

### [0.9.13 - 2015.05.25](https://github.com/zloirock/core-js/releases/tag/v0.9.13)
- Added fallback for [`Symbol` polyfill](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol) for old Android
- Some other fixes

### [0.9.12 - 2015.05.24](https://github.com/zloirock/core-js/releases/tag/v0.9.12)
- Different instances `core-js` should use / recognize the same symbols
- Some fixes

### [0.9.11 - 2015.05.18](https://github.com/zloirock/core-js/releases/tag/v0.9.11)
- Simplified [custom build](https://core-js.io/docs/usage#h-custom-build)
  - Added custom build js api
  - Added `grunt-cli` to `devDependencies` for `npm run grunt`
- Some fixes

### [0.9.10 - 2015.05.16](https://github.com/zloirock/core-js/releases/tag/v0.9.10)
- Wrapped `Function#toString` for correct work wrapped methods / constructors with methods similar to the [`lodash` `isNative`](https://github.com/lodash/lodash/issues/1197)
- Added proto versions of methods to export object in `default` version for consistency with `library` version

### [0.9.9 - 2015.05.14](https://github.com/zloirock/core-js/releases/tag/v0.9.9)
- Wrapped `Object#propertyIsEnumerable` for [`Symbol` polyfill](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol)
- [Added proto versions of methods to `library` for ES7 bind syntax](https://github.com/zloirock/core-js/issues/65)
- Some other fixes

### [0.9.8 - 2015.05.12](https://github.com/zloirock/core-js/releases/tag/v0.9.8)
- Fixed [`Math.hypot`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math) with negative arguments
- Added `Object#toString.toString` as fallback for [`lodash` `isNative`](https://github.com/lodash/lodash/issues/1197)

### [0.9.7 - 2015.05.07](https://github.com/zloirock/core-js/releases/tag/v0.9.7)
- Added [support DOM collections](https://web.archive.org/web/20150405170414/https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/slice#Streamlining_cross-browser_behavior) to IE8- `Array#slice`

### [0.9.6 - 2015.05.01](https://github.com/zloirock/core-js/releases/tag/v0.9.6)
- Added [`String#lpad`, `String#rpad`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)

### [0.9.5 - 2015.04.30](https://github.com/zloirock/core-js/releases/tag/v0.9.5)
- Added cap for `Function#@@hasInstance`
- Some fixes and optimizations

### [0.9.4 - 2015.04.27](https://github.com/zloirock/core-js/releases/tag/v0.9.4)
- Fixed `RegExp` constructor

### [0.9.3 - 2015.04.26](https://github.com/zloirock/core-js/releases/tag/v0.9.3)
- Some fixes and optimizations

### [0.9.2 - 2015.04.25](https://github.com/zloirock/core-js/releases/tag/v0.9.2)
- More correct [`Promise`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-promise) unhandled rejection tracking and resolving / rejection priority

### [0.9.1 - 2015.04.25](https://github.com/zloirock/core-js/releases/tag/v0.9.1)
- Fixed `__proto__`-based [`Promise`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-promise) subclassing in some environments

### [0.9.0 - 2015.04.24](https://github.com/zloirock/core-js/releases/tag/v0.9.0)
- Added correct [symbols](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol) descriptors
  - Fixed behavior `Object.{assign, create, defineProperty, defineProperties, getOwnPropertyDescriptor, getOwnPropertyDescriptors}` with symbols
  - Added [single entry points](https://github.com/zloirock/core-js/blob/v0.9.0/README.md#commonjs) for `Object.{create, defineProperty, defineProperties}`
- Added [`Map#toJSON`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
- Removed non-standard methods `Object#[_]` and `Function#only` - they solves syntax problems, but now in compilers available arrows and ~~in near future will be available~~ [available](https://babeljs.io/blog/2015/05/14/function-bind/) [bind syntax](https://github.com/tc39/proposal-bind-operator)
- Removed non-standard undocumented methods `Symbol.{pure, set}`
- Some fixes and internal changes

### [0.8.4 - 2015.04.18](https://github.com/zloirock/core-js/releases/tag/0.8.4)
- Uses `webpack` instead of `browserify` for browser builds - more compression-friendly result

### [0.8.3 - 2015.04.14](https://github.com/zloirock/core-js/releases/tag/0.8.3)
- Fixed `Array` statics with single entry points

### [0.8.2 - 2015.04.13](https://github.com/zloirock/core-js/releases/tag/0.8.2)
- [`Math.fround`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math) now also works in IE9-
- Added [`Set#toJSON`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
- Some optimizations and fixes

### [0.8.1 - 2015.04.03](https://github.com/zloirock/core-js/releases/tag/0.8.1)
- Fixed `Symbol.keyFor`

### [0.8.0 - 2015.04.02](https://github.com/zloirock/core-js/releases/tag/0.8.0)
- Changed [CommonJS API](https://github.com/zloirock/core-js/blob/0.8.0/README.md#commonjs)
- Split and renamed some modules
- Added support ES3 environment (ES5 polyfill) to **all** default versions - size increases slightly (+ ~4kb w/o gzip), many issues disappear, if you don't need it - [simply include only required namespaces / features / modules](https://github.com/zloirock/core-js/blob/0.8.0/README.md#commonjs)
- Removed [abstract references](https://github.com/zenparsing/es-abstract-refs) support - proposal has been superseded =\
- [`$for.isIterable` -> `core.isIterable`, `$for.getIterator` -> `core.getIterator`](https://github.com/zloirock/core-js/blob/0.8.0/README.md#ecmascript-6-iterators), temporary available in old namespace
- Fixed iterators support in v8 `Promise.all` and `Promise.race`
- Many other fixes

### [0.7.2 - 2015.03.09](https://github.com/zloirock/core-js/releases/tag/0.7.2)
- Some fixes

### [0.7.1 - 2015.03.07](https://github.com/zloirock/core-js/releases/tag/0.7.1)
- Some fixes

### [0.7.0 - 2015.03.06](https://github.com/zloirock/core-js/releases/tag/0.7.0)
- Rewritten and split into [CommonJS modules](https://github.com/zloirock/core-js/blob/0.7.0/README.md#commonjs)

### [0.6.1 - 2015.02.24](https://github.com/zloirock/core-js/releases/tag/0.6.1)
- Fixed support [`Object.defineProperty`](https://github.com/zloirock/core-js/blob/0.6.1/README.md#ecmascript-5) with accessors on DOM elements on IE8

### [0.6.0 - 2015.02.23](https://github.com/zloirock/core-js/releases/tag/0.6.0)
- Added support safe closing iteration - calling `iterator.return` on abort iteration, if it exists
- Added basic support [`Promise`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-promise) unhandled rejection tracking in shim
- Added [`Object.getOwnPropertyDescriptors`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
- Removed `console` cap - creates too many problems
- Restructuring [namespaces](https://core-js.io/docs/usage#h-custom-build)
- Some fixes

### [0.5.4 - 2015.02.15](https://github.com/zloirock/core-js/releases/tag/0.5.4)
- Some fixes

### [0.5.3 - 2015.02.14](https://github.com/zloirock/core-js/releases/tag/0.5.3)
- Added [support binary and octal literals](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-number) to `Number` constructor
- Added [`Date#toISOString`](https://github.com/zloirock/core-js/blob/0.5.3/README.md#ecmascript-5)

### [0.5.2 - 2015.02.10](https://github.com/zloirock/core-js/releases/tag/0.5.2)
- Some fixes

### [0.5.1 - 2015.02.09](https://github.com/zloirock/core-js/releases/tag/0.5.1)
- Some fixes

### [0.5.0 - 2015.02.08](https://github.com/zloirock/core-js/releases/tag/0.5.0)
- Systematization of modules
- Split [`es6` module](https://github.com/zloirock/core-js/blob/0.5.0/README.md#ecmascript-6)
- Split `console` module: `web.console` - only cap for missing methods, `core.log` - bound methods & additional features
- Added [`delay` method](https://github.com/zloirock/core-js/blob/0.5.0/README.md#delay)
- Some fixes

### [0.4.10 - 2015.01.28](https://github.com/zloirock/core-js/releases/tag/v0.4.10)
- [`Object.getOwnPropertySymbols`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol) polyfill returns array of wrapped keys

### [0.4.9 - 2015.01.27](https://github.com/zloirock/core-js/releases/tag/v0.4.9)
- FF20-24 fix

### [0.4.8 - 2015.01.25](https://github.com/zloirock/core-js/releases/tag/v0.4.8)
- Some [collections](https://github.com/zloirock/core-js/blob/v0.4.8/README.md#ecmascript-6-collections) fixes

### [0.4.7 - 2015.01.25](https://github.com/zloirock/core-js/releases/tag/v0.4.7)
- Added support frozen objects as [collections](https://github.com/zloirock/core-js/blob/v0.4.7/README.md#ecmascript-6-collections) keys

### [0.4.6 - 2015.01.21](https://github.com/zloirock/core-js/releases/tag/v0.4.6)
- Added [`Object.getOwnPropertySymbols`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol)
- Added [`NodeList.prototype[@@iterator]`](https://github.com/zloirock/core-js/blob/v0.4.6/README.md#ecmascript-6-iterators)
- Added basic `@@species` logic - getter in native constructors
- Removed `Function#by`
- Some fixes

### [0.4.5 - 2015.01.16](https://github.com/zloirock/core-js/releases/tag/v0.4.5)
- Some fixes

### [0.4.4 - 2015.01.11](https://github.com/zloirock/core-js/releases/tag/v0.4.4)
- Enabled CSP support

### [0.4.3 - 2015.01.10](https://github.com/zloirock/core-js/releases/tag/v0.4.3)
- Added `Function` instances `name` property for IE9+

### [0.4.2 - 2015.01.10](https://github.com/zloirock/core-js/releases/tag/v0.4.2)
- `Object` static methods accept primitives
- `RegExp` constructor can alter flags (IE9+)
- Added `Array.prototype[Symbol.unscopables]`

### [0.4.1 - 2015.01.05](https://github.com/zloirock/core-js/releases/tag/v0.4.1)
- Some fixes

### [0.4.0 - 2015.01.03](https://github.com/zloirock/core-js/releases/tag/v0.4.0)
- Added [`es6.reflect`](https://github.com/zloirock/core-js/blob/v0.4.0/README.md#ecmascript-6-reflect) module:
  - Added `Reflect.apply`
  - Added `Reflect.construct`
  - Added `Reflect.defineProperty`
  - Added `Reflect.deleteProperty`
  - Added `Reflect.enumerate`
  - Added `Reflect.get`
  - Added `Reflect.getOwnPropertyDescriptor`
  - Added `Reflect.getPrototypeOf`
  - Added `Reflect.has`
  - Added `Reflect.isExtensible`
  - Added `Reflect.preventExtensions`
  - Added `Reflect.set`
  - Added `Reflect.setPrototypeOf`
- `core-js` methods now can use external `Symbol.iterator` polyfill
- Some fixes

### [0.3.3 - 2014.12.28](https://github.com/zloirock/core-js/releases/tag/v0.3.3)
- [Console cap](https://github.com/zloirock/core-js/blob/v0.3.3/README.md#console) excluded from node.js default builds

### [0.3.2 - 2014.12.25](https://github.com/zloirock/core-js/releases/tag/v0.3.2)
- Added cap for [ES5](https://github.com/zloirock/core-js/blob/v0.3.2/README.md#ecmascript-5) freeze-family methods
- Fixed `console` bug

### [0.3.1 - 2014.12.23](https://github.com/zloirock/core-js/releases/tag/v0.3.1)
- Some fixes

### [0.3.0 - 2014.12.23](https://github.com/zloirock/core-js/releases/tag/v0.3.0)
- Optimize [`Map` & `Set`](https://github.com/zloirock/core-js/blob/v0.3.0/README.md#ecmascript-6-collections):
  - Use entries chain on hash table
  - Fast & correct iteration
  - Iterators moved to [`es6`](https://github.com/zloirock/core-js/blob/v0.3.0/README.md#ecmascript-6) and [`es6.collections`](https://github.com/zloirock/core-js/blob/v0.3.0/README.md#ecmascript-6-collections) modules

### [0.2.5 - 2014.12.20](https://github.com/zloirock/core-js/releases/tag/v0.2.5)
- `console` no longer shortcut for `console.log` (compatibility problems)
- Some fixes

### [0.2.4 - 2014.12.17](https://github.com/zloirock/core-js/releases/tag/v0.2.4)
- Better compliance of ES6
- Added [`Math.fround`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-math) (IE10+)
- Some fixes

### [0.2.3 - 2014.12.15](https://github.com/zloirock/core-js/releases/tag/v0.2.3)
- [Symbols](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-symbol):
  - Added option to disable addition setter to `Object.prototype` for Symbol polyfill:
    - Added `Symbol.useSimple`
    - Added `Symbol.useSetter`
  - Added cap for well-known Symbols:
    - Added `Symbol.hasInstance`
    - Added `Symbol.isConcatSpreadable`
    - Added `Symbol.match`
    - Added `Symbol.replace`
    - Added `Symbol.search`
    - Added `Symbol.species`
    - Added `Symbol.split`
    - Added `Symbol.toPrimitive`
    - Added `Symbol.unscopables`

### [0.2.2 - 2014.12.13](https://github.com/zloirock/core-js/releases/tag/v0.2.2)
- Added [`RegExp#flags`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-regexp) ([December 2014 Draft Rev 29](https://web.archive.org/web/20170119181824/http://wiki.ecmascript.org/doku.php?id=harmony:specification_drafts))
- Added [`String.raw`](https://github.com/zloirock/core-js/blob/v1.1.2/README.md#ecmascript-6-string)

### [0.2.1 - 2014.12.12](https://github.com/zloirock/core-js/releases/tag/v0.2.1)
- Repair converting -0 to +0 in [native collections](https://github.com/zloirock/core-js/blob/v0.2.1/README.md#ecmascript-6-collections)

### [0.2.0 - 2014.12.06](https://github.com/zloirock/core-js/releases/tag/v0.2.0)
- Added [`es7.proposals`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals) and [`es7.abstract-refs`](https://github.com/zenparsing/es-abstract-refs) modules
- Added [`String#at`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
- Added real [`String Iterator`](https://github.com/zloirock/core-js/blob/v0.2.0/README.md#ecmascript-6-iterators), older versions used Array Iterator
- Added abstract references support:
  - Added `Symbol.referenceGet`
  - Added `Symbol.referenceSet`
  - Added `Symbol.referenceDelete`
  - Added `Function#@@referenceGet`
  - Added `Map#@@referenceGet`
  - Added `Map#@@referenceSet`
  - Added `Map#@@referenceDelete`
  - Added `WeakMap#@@referenceGet`
  - Added `WeakMap#@@referenceSet`
  - Added `WeakMap#@@referenceDelete`
  - Added `Dict.{...methods}[@@referenceGet]`
- Removed deprecated `.contains` methods
- Some fixes

### [0.1.5 - 2014.12.01](https://github.com/zloirock/core-js/releases/tag/v0.1.5)
- Added [`Array#copyWithin`](https://github.com/zloirock/core-js/blob/v0.1.5/README.md#ecmascript-6-array)
- Added [`String#codePointAt`](https://github.com/zloirock/core-js/blob/v0.1.5/README.md#ecmascript-6-string)
- Added [`String.fromCodePoint`](https://github.com/zloirock/core-js/blob/v0.1.5/README.md#ecmascript-6-string)

### [0.1.4 - 2014.11.27](https://github.com/zloirock/core-js/releases/tag/v0.1.4)
- Added [`Dict.mapPairs`](https://github.com/zloirock/core-js/blob/v0.1.5/README.md#dict)

### [0.1.3 - 2014.11.20](https://github.com/zloirock/core-js/releases/tag/v0.1.3)
- [TC39 November meeting](https://github.com/tc39/notes/blob/main/meetings/2014-11):
  - [`.contains` -> `.includes`](https://github.com/tc39/notes/blob/main/meetings/2014-11/nov-18.md#51--44-arrayprototypecontains-and-stringprototypecontains)
    - `String#contains` -> [`String#includes`](https://github.com/zloirock/core-js/blob/v0.1.5/README.md#ecmascript-6-string)
    - `Array#contains` -> [`Array#includes`](https://github.com/zloirock/core-js/blob/v2.0.0/README.md#ecmascript-7-proposals)
    - `Dict.contains` -> [`Dict.includes`](https://github.com/zloirock/core-js/blob/v0.1.5/README.md#dict)
  - [Removed `WeakMap#clear`](https://github.com/tc39/notes/blob/main/meetings/2014-11/nov-19.md#412-should-weakmapweakset-have-a-clear-method-markm)
  - [Removed `WeakSet#clear`](https://github.com/tc39/notes/blob/main/meetings/2014-11/nov-19.md#412-should-weakmapweakset-have-a-clear-method-markm)

### [0.1.2 - 2014.11.19](https://github.com/zloirock/core-js/releases/tag/v0.1.2)
- `Map` & `Set` bug fix

### [0.1.1 - 2014.11.18](https://github.com/zloirock/core-js/releases/tag/v0.1.1)
- Public release
