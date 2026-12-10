// Surfaces of a deopted global name (the file writes its slot): every usage stays verbatim -
// class heritage + inherited static (`Iterator.from`), template tag (`String.raw`), destructured
// static (`Reflect.ownKeys`), bare static (`Array.from`), and constructor + static (`Map.groupBy`).
// A value derived from a deopted constructor falls back to generic `_at`, while an earlier
// identity self-copy (`({ Promise } = globalThis)`) still installs `_Promise`.
Iterator = shim;
class K extends Iterator {}
use(K.from([0, 2]));
String = fake;
use(String.raw`a${b}c`);
Reflect = shim;
const { ownKeys } = Reflect;
use(ownKeys(o));
Array = fake;
const xs = Array.from(src);
use(xs.at(-1));
({ Promise } = globalThis);
Promise = shim;
use(Promise.resolve(1));
Map = shim;
use(new Map([[1, 2]]), Map.groupBy(a, f));
