// A container binding reassigned after a member read still resolves that read (`_Object$freeze(x)`).
const letReassignedAfterRead = (function (x) {
  let reassignedHolder = { k: Object };
  const out = reassignedHolder.k.freeze(x);
  reassignedHolder = null;
  return out;
})(target);
export { letReassignedAfterRead };
