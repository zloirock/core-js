import "core-js/modules/es.array.at";
// A canonical string index selects the same array element as its numeric spelling.
const stringSpelling = function () {
  const {
    '0': {
      at
    }
  } = [[3, [4]]];
  return at;
}();
export { stringSpelling };