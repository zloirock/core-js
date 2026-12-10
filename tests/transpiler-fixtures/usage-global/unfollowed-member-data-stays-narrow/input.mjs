// Usage-global parity for constructor values stored in class/object members: bare constructor
// values load their bundles and `new B().from([1])` loads `es.iterator.from` through the constructor
// return, while unfollowed `this`/`super`/instance routes skip their statics (`groupBy`, `withResolvers`, `for`, `isError`, `canParse`).
class A { map = Map; get promise() { return Promise; } }
class B { constructor() { return Iterator; } }
class C { static symbol = Symbol; static run() { return this.symbol.for('c'); } }
class E { static error = AggregateError; }
class F extends E { static run() { return super.error.isError(null); } }
const box = { url: URL, run() { return this.url.canParse('a:b'); } };
export const grouped = new A().map.groupBy([1], x => x);
export const resolvers = new A().promise.withResolvers();
export const iterated = new B().from([1]);
export const key = C.run();
export const isError = F.run();
export const parses = box.run();
