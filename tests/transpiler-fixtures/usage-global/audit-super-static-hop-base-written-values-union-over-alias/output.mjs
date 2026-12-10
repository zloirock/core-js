import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url.can-parse";
import "core-js/modules/web.url-search-params.constructor";
// An aliased namespace container with a branching write keeps both constructors in the
// extends union so `super.canParse` resolves through the aliased slot (`web.url.can-parse`).
let switchNs;
switch (c) {
  case 1:
    switchNs = {
      Base: Boolean
    };
    break;
  default:
    switchNs = {
      Base: URL
    };
}
const viaAlias = switchNs;
class OverAlias extends viaAlias.Base {
  static go() {
    return super.canParse('https://example.com');
  }
}
export const r = c === 1 ? undefined : OverAlias.go();