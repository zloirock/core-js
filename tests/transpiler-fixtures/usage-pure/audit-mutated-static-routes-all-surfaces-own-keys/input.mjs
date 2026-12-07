// A parameter named Reflect shadows the global, so mutating it must not deopt Reflect.ownKeys.
function shadowed(Reflect) { Reflect.ownKeys = c5; }
export const r7 = Reflect.ownKeys(obj);
