import "core-js/modules/es.math.fround";
// The variable a loop declares is read again by its own initializer, and seven steps of a search follow,
// each through one of two branches of the node found before. The repeated name ends no path below it: all
// 128 of them are followed, and the static method called at the end belongs to the built-in object that only
// the last one reaches. `usage-pure`, with no proof of the one value, leaves the call as it is.
function read({
  root
}) {
  return root;
}
const tree = {
  right: {
    right: {
      right: {
        right: {
          right: {
            right: {
              right: {
                math: Math
              }
            }
          }
        }
      }
    }
  }
};
export function search(path) {
  for (let i = 0; i < 3; i++) {
    var a = i ? read(a) : {
      root: {
        root: tree
      }
    };
  }
  const b = path[0] ? a?.left : a?.right;
  const c = path[1] ? b?.left : b?.right;
  const d = path[2] ? c?.left : c?.right;
  const e = path[3] ? d?.left : d?.right;
  const f = path[4] ? e?.left : e?.right;
  const g = path[5] ? f?.left : f?.right;
  const h = path[6] ? g?.left : g?.right;
  return h?.math.fround(x);
}