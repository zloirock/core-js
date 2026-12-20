// The optional delete targets the Promise property of the global object. Only the globalThis ponyfill is
// needed.
delete globalThis
  ?.Promise;
