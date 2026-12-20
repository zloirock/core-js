// Receivers with null, primitive, RegExp, or undefined __proto__ stay non-array/non-string (0 imports).
let nullProto = {
  __proto__: null
};
export const e = nullProto.padStart(3);
let createdNull = Object.create(null);
export const o1 = createdNull.copyWithin(0);
let primitiveProto = {
  __proto__: 42
};
export const p1 = primitiveProto.entries();
let regexpProto = {
  __proto__: /re/
};
export const p3 = regexpProto.includes(1);
let undefinedProto = {};
undefinedProto.__proto__ = undefined;
export const p2 = undefinedProto.values();
let voidProto = {
  __proto__: void 0
};
export const v1 = voidProto.at(-1);