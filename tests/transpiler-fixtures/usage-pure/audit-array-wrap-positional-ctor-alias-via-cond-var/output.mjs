import _globalThis from "@core-js/pure/actual/global-this";
import _Iterator from "@core-js/pure/actual/iterator/constructor";
import _Iterator$from from "@core-js/pure/actual/iterator/from";
// A conditionally initialized var cannot promise a constructor on the untaken branch.
// Its native pattern stays intact and the later Iterator.from call gets a runtime constructor guard.
function condVar(c) {
  if (c) {
    var [{
      Iterator: CB
    }] = [_globalThis];
  }
  return CB && (CB === _Iterator ? _Iterator$from : CB.from.bind(CB))([c]);
}
export const viaCondVar = condVar(cond);