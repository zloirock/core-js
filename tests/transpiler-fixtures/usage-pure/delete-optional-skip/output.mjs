import _globalThis from "@core-js/pure/actual/global-this";
// The optional delete targets the Promise property of the global object. Only the globalThis ponyfill is
// needed.
delete _globalThis.Promise;