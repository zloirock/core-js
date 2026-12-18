import "core-js/modules/es.object.group-by";
// A computed name selects the constructor being patched.
// Its replacement method must survive destructuring in try.
const patches = {
  Object: {
    groupBy: () => 'user'
  }
};
for (const name in patches) Object.assign(globalThis[name], patches[name]);
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);