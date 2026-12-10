#!/usr/bin/env node
// A script keeps its shebang and directive prologue ahead of injected requires (Babel) or
// imports (unplugin), and preserves the `;` ASI guard before the parenthesized `(_forEach(...))` rewrite.
'use strict';
globalThis.scriptBox = { list: ['ab', 'cd'], n: 7 };
var a = [1];
a
;(globalThis.window?.self.scriptBox.list ?? []).forEach(fn);
