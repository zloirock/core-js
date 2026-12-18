import "core-js/modules/es.object.group-by";
// Either implementation writes to the selected target.
const assign = Object.assign || function (target, source) {
  for (const key in source) target[key] = source[key];
  return target;
};
function install(root, lib) {
  assign(root || {}, lib);
}
install(globalThis, {
  Object: {
    groupBy: () => 'user'
  }
});
let O;
try {
  ({
    Object: O
  } = globalThis);
} finally {/* empty */}
export const r = O.groupBy([7], value => value);