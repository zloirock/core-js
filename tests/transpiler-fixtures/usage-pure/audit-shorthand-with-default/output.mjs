import _Map from "@core-js/pure/actual/map/constructor";
// The shorthand binding reads the defined Map ponyfill off globalThis, so its default never evaluates.
const Map = _Map;
new Map();