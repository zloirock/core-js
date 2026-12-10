import _at from "@core-js/pure/actual/instance/at";
// Calling `import('./mod')(1)` yields an unknown value (`_at(called)`), while uncalled `import('./mod')`
// resolves to a Promise so `awaited.at(0)` stays unpolyfilled (proving Promise narrowing).
const called = import('./mod')(1);
_at(called).call(called, 0);
const awaited = import('./mod');
awaited.finally(() => {});
awaited.at(0);