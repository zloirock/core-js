// The iterator installs the function that the later call receives from box.go.
const box = { go() {} };
function install(C) { C.groupBy = () => 81; }
const proto = Array.prototype;
const previous = proto[Symbol.iterator];
try {
  proto[Symbol.iterator] = function * () {
    yield box;
    yield 'go';
    yield install;
  };
  Reflect.set(...[]);
} finally {
  proto[Symbol.iterator] = previous;
}
box.go(Object);
export const result = Object.groupBy('a', String);
