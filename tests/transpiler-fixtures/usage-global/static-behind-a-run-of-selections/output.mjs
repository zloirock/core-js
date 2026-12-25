import "core-js/modules/es.math.fround";
// Each step of a search takes one of two branches of the node found by the step before, so seven steps
// spell 128 paths to one root. No variable reads itself on the way, so every path is followed to its end:
// the static method called there belongs to the built-in object that only the last path reaches.
// `usage-pure`, with no proof of the one value, leaves the call as it is.
function read({
  root
}) {
  return root;
}
class Config {
  static root = {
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
}
export function search(path) {
  const a = read(Config);
  const b = path[0] ? a?.left : a?.right;
  const c = path[1] ? b?.left : b?.right;
  const d = path[2] ? c?.left : c?.right;
  const e = path[3] ? d?.left : d?.right;
  const f = path[4] ? e?.left : e?.right;
  const g = path[5] ? f?.left : f?.right;
  const h = path[6] ? g?.left : g?.right;
  return h?.math.fround(x);
}