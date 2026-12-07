// Assigning undefined to __proto__ is ignored (receiver stays an ordinary object).
let voidWrite = {};
voidWrite.__proto__ = void f();
export const v2 = voidWrite.at(-1);
