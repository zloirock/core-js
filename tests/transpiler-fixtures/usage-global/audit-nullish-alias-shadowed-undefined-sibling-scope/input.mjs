// A shadow of `undefined` in a sibling scope does not reach `unshadowedHere`,
// so the nullish alias stays suppressed and injects nothing.
function siblingScope() {
  let undefined = [2];
  return undefined;
}
export function unshadowedHere() {
  let alias = null;
  alias ||= undefined;
  return alias.findLast(f);
}
export const keepSibling = siblingScope;
