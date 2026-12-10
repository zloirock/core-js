// ES2019 catch-binding omission (`try {} catch {}` without a param): the binding collector handles
// the absent param while both `new Set()` inside the catch body and `new Map()` outside polyfill normally.
@(function () {
  try {
    throw 1;
  } catch {
    new Set();
  }
  return new Map();
})
class C {}
[C];
