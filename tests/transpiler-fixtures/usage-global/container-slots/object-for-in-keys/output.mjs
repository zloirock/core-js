import "core-js/modules/es.object.entries";
// `for-in` enumerates property names without escaping the container slot, preserving `es.object.entries`.
const forInKeysLeakNothing = function () {
  const inBox = {
    k: Object
  };
  let last;
  for (const key in inBox) last = key;
  void last;
  const {
    k: {
      entries
    }
  } = inBox;
  return entries;
}();
export { forInKeysLeakNothing };