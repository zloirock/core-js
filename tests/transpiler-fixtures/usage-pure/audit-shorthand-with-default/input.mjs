// The shorthand binding reads the defined Map ponyfill off globalThis, so its default never evaluates.
const { Map = MyFallback } = globalThis;
new Map();
