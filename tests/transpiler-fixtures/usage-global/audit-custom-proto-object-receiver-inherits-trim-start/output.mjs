// Computed "__proto__" keys and non-mutating/foreign/shadowed setPrototypeOf calls do not link Array.prototype (0 imports).
let ownProp = {
  ["__proto__"]: Array.prototype
};
export const g = ownProp.at(0);
let protoSource = {};
Object.setPrototypeOf(other, protoSource);
export const h = protoSource.padEnd(3);
let foreignSetter = {};
myLib.setPrototypeOf(foreignSetter, Array.prototype);
export const j = foreignSetter.toReversed();
let shadowedGlobal = {};
{
  const Object = myLib;
  Object.setPrototypeOf(shadowedGlobal, Array.prototype);
}
export const k = shadowedGlobal.with(0, 1);