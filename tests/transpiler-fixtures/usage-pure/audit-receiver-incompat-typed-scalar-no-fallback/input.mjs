// The boolean receiver has no at method. Its optional call yields undefined and needs no instance polyfill.
declare function getBool(): boolean;
const x = getBool();
// boolean has no `.at`; pure generic resolution shouldn't add one. polyfill emission
// here would be over-injection (and would crash at runtime trying to call
// _at(true).call(true, 0)).
(x as any).at?.(0);
