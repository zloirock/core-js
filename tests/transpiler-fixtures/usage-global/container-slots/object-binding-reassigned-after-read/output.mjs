import "core-js/modules/es.object.freeze";
// A container binding reassigned after a member read (`freeze(x)`) retains `es.object.freeze`
// for the earlier read (using unknown `x` avoids the `arg-is-object` skip).
const letReassignedAfterRead = function () {
  let reassignedHolder = {
    k: Object
  };
  const out = reassignedHolder.k.freeze(x);
  reassignedHolder = null;
  return out;
}();
export { letReassignedAfterRead };