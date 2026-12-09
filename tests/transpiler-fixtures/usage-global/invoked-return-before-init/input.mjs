// In usage-global, both reads load their static polyfill modules regardless of pre-init call order;
// the failed pre-init write ordering is observable in the usage-pure twin.
try { pick().from = patched; } catch {}
var pick = function () { return Array; };
Array.from([1]);

// An alias captures its value before initialization; usage-global still keeps the static import set.
var alias = group;
var group = function () { return Object; };
function run() { alias().groupBy = patched; }
try { run(); } catch {}
Object.groupBy([1], String);
