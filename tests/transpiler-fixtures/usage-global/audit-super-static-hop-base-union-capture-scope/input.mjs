// `extends` base unions resolve at the class capture point despite later method-local shadows or
// post-capture writes; each class owns its own static (`from`, `canParse`, `fromCodePoint`).
let shadowedAlias;
switch (c) { case 1: shadowedAlias = Boolean; break; default: shadowedAlias = Array; }
class OverShadowedAlias extends shadowedAlias {
  static go() { const shadowedAlias = Promise; return [shadowedAlias, super.from('ab')]; }
}

let shadowedNs;
switch (c) { case 1: shadowedNs = { Base: Boolean }; break; default: shadowedNs = { Base: URL }; }
class OverShadowedContainer extends shadowedNs.Base {
  static go() { const shadowedNs = { Base: WeakMap }; return [shadowedNs, super.canParse('https://example.com')]; }
}

let writtenAfter = { Base: Boolean };
if (c) writtenAfter = { Base: String };
class OverWriteAfterCapture extends writtenAfter.Base {
  static go() { writtenAfter = { Base: Set }; return super.fromCodePoint(65); }
}

export { OverShadowedAlias, OverWriteAfterCapture };
export const rContainer = c === 1 ? undefined : OverShadowedContainer.go();
