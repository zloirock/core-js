#!/usr/bin/env node
// A script source emits `require` bindings after its shebang and `'use strict'` directive,
// preserving optional-nav guards, paren layers, and call-argument rewrites.
'use strict';
globalThis.scriptBox = { list: ['ab', 'cd'], n: 7 };
var cr = function () { return globalThis; };
var held;
var plainValue = globalThis.window?.self.scriptBox.n;
var dispatch = globalThis.window?.self.scriptBox.list?.at(0);
var parenLayer = (globalThis.window?.self.scriptBox).list?.at(0);
var callRoot = cr().window?.self.scriptBox.list?.at(0);
// A call root carrying a polyfillable argument keeps the rewrite inside the guarded call text.
var callRootArg = cr(Promise).window?.self.scriptBox.list?.at(0);
// The literal-IIFE twin rewrites the call while keeping its argument's polyfill intact.
var iifeArg = (function () { return globalThis; })(Promise).window?.self.scriptBox.list?.at(0);
var assignRoot = (held = globalThis).window?.self.scriptBox.list?.at(0);
var a = [1];
module.exports = { plainValue, dispatch, parenLayer, callRoot, callRootArg, iifeArg, assignRoot, held, a };
