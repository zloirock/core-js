// The outer makeArr returns an array. A same-named function inside the namespace returns a string.
function makeArr() {
  return [1, 2, 3];
}
namespace N {
  function makeArr() {
    return 'x';
  }
}
export const r = makeArr().at(0);
