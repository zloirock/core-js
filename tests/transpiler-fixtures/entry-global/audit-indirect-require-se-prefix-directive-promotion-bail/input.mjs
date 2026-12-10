// Indirect require with an SE prefix under a target with zero polyfill modules (`chrome: 200`):
// removing the entry sits before a string literal that would promote into the directive prologue,
// so `spy();` itself breaks the prologue and wins over inserting a `0;` placeholder.
"use strict";
(spy(), require)('core-js/actual/array/from');
"use foo";
function spy() { return 'logged'; }
