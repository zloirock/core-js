#!/usr/bin/env node
// A script keeps its shebang and directive prologue ahead of injected requires (Babel) or
// imports (unplugin), and preserves the `;` ASI guard before the parenthesized `(_forEach(...))` rewrite.
'use strict';

import _globalThis from "@core-js/pure/actual/global-this";
import _forEach from "@core-js/pure/actual/instance/for-each";
import _self from "@core-js/pure/actual/self";

var _ref;

_globalThis.scriptBox = { list: ['ab', 'cd'], n: 7 };

var a = [1];

a;
(_forEach(_ref = (null == _globalThis.window ? void 0 : _self.scriptBox.list) ?? []) || 0).call(_ref, fn);