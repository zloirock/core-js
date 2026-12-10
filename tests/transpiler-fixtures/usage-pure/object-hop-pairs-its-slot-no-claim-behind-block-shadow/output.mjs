import _globalThis from "@core-js/pure/actual/global-this";
// A block-scoped `const outerSrc = other` rewrites `var shadowed` before the destructure, so the
// paired `w` slot no longer holds the realm and `Map` stays native.
const other = {};
const outerSrc = _globalThis;
var shadowed = outerSrc;
{
  const outerSrc = other;
  var shadowed = outerSrc;
}
const {
  w: {
    Map: noClaimBehindBlockShadow
  }
} = {
  w: shadowed
};
export default [noClaimBehindBlockShadow];