import "core-js/modules/es.object.assign";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.own-keys";
import "core-js/modules/es.error.cause";
import "core-js/modules/es.error.is-error";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.array.sort";
import "core-js/modules/es.string.from-code-point";
import "core-js/modules/es.string.iterator";
import "core-js/modules/es.string.to-well-formed";
import "core-js/modules/web.url.constructor";
import "core-js/modules/web.url.can-parse";
import "core-js/modules/web.url-search-params.constructor";
// Branching init, short-circuit default, switch, and IIFE `extends` unions each resolve their
// static `super.<method>` independently (`es.array.from`, `es.string.from-code-point`,
// `web.url.can-parse`, `es.error.is-error`).
let viaTernary = c ? Boolean : Array;
class OverTernary extends viaTernary {
  static go() {
    return super.from('ab');
  }
}
let viaDefault = c && Boolean || String;
class OverDefault extends viaDefault {
  static go() {
    return super.fromCodePoint(65);
  }
}
let viaSwitch;
switch (c) {
  case 1:
    viaSwitch = Boolean;
    break;
  default:
    viaSwitch = URL;
}
class OverSwitch extends viaSwitch {
  static go() {
    return super.canParse('https://example.com');
  }
}
let viaIife = Boolean;
if (c) viaIife = Error;
class OverIife extends (() => viaIife)() {
  static go() {
    return super.isError({});
  }
}
export { OverTernary, OverDefault, OverIife };
export const rSwitch = c === 1 ? undefined : OverSwitch.go();