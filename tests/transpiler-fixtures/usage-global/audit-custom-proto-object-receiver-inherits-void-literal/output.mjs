// Setting __proto__ to undefined in an object literal is a no-op (ordinary Object.prototype).
let voidProto = {
  __proto__: void 0
};
export const v1 = voidProto.at(-1);