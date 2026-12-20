import "core-js/modules/es.object.group-by";
// The loop passes the selected constructor to a local installer.
// The later read must retain the method installed on that constructor.
const patches = {
  Object: {
    groupBy: () => 'user'
  }
};
function patch(C, methods) {
  Object.assign(C, methods);
}
for (const name in patches) patch(globalThis[name], patches[name]);
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);