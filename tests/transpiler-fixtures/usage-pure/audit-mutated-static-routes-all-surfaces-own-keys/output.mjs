import _Reflect$ownKeys from "@core-js/pure/actual/reflect/own-keys";
// A parameter named Reflect shadows the global, so mutating it must not deopt Reflect.ownKeys.
function shadowed(Reflect) {
  Reflect.ownKeys = c5;
}
export const r7 = _Reflect$ownKeys(obj);