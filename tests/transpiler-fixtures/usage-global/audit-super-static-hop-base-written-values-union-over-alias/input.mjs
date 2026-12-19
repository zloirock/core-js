// An aliased namespace container with a branching write keeps both constructors in the
// extends union so `super.canParse` resolves through the aliased slot (`web.url.can-parse`).
let switchNs;
switch (c) { case 1: switchNs = { Base: Boolean }; break; default: switchNs = { Base: URL }; }
const viaAlias = switchNs;
class OverAlias extends viaAlias.Base {
  static go() { return super.canParse('https://example.com'); }
}
export const r = c === 1 ? undefined : OverAlias.go();
