// Branching init, short-circuit default, switch, and IIFE `extends` unions each resolve their
// static `super.<method>` independently (`es.array.from`, `es.string.from-code-point`,
// `web.url.can-parse`, `es.error.is-error`).
let viaTernary = c ? Boolean : Array;
class OverTernary extends viaTernary {
  static go() { return super.from('ab'); }
}

let viaDefault = (c && Boolean) || String;
class OverDefault extends viaDefault {
  static go() { return super.fromCodePoint(65); }
}

let viaSwitch;
switch (c) { case 1: viaSwitch = Boolean; break; default: viaSwitch = URL; }
class OverSwitch extends viaSwitch {
  static go() { return super.canParse('https://example.com'); }
}

let viaIife = Boolean;
if (c) viaIife = Error;
class OverIife extends (() => viaIife)() {
  static go() { return super.isError({}); }
}

export { OverTernary, OverDefault, OverIife };
export const rSwitch = c === 1 ? undefined : OverSwitch.go();
