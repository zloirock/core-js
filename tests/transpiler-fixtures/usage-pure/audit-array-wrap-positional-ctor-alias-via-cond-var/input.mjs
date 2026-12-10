// A conditionally initialized var cannot promise a constructor on the untaken branch.
// Its native pattern stays intact and the later Iterator.from call gets a runtime constructor guard.
function condVar(c) {
  if (c) { var [{ Iterator: CB }] = [globalThis]; }
  return CB && CB.from([c]);
}
export const viaCondVar = condVar(cond);
