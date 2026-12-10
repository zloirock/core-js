// A literal wrapper remains native; in usage-global the constructor read loads its constructor bundle
// and the named static (`es.promise.resolve`) rather than the full Promise static namespace.
const w = globalThis.window;
const [{ resolve }] = [w.Promise];
resolve(1);
