import _Map from "@core-js/pure/actual/map";
// `delete (Map as any).prototype` peels the TS cast and rewrites `Map` to `_Map` (`actual/map`),
// whereas `delete (obj.at as any)` and `delete obj.includes!` stay verbatim because instance-method
// `delete` operands are not polyfill-rewritten.
delete _Map.prototype;
// @ts-expect-error a delete tsc refuses is the shape under test
delete (obj.at as any);
// @ts-expect-error a delete tsc refuses is the shape under test
delete obj.includes!;