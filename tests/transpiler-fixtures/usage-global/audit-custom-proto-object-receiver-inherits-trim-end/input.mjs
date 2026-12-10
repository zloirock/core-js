// Object.setPrototypeOf on a sequence expression mutates the last operand, not notTheValue, so .at(0) stays unpolyfilled.
let notTheValue = {};
Object.setPrototypeOf((notTheValue, unrelated), Array.prototype);
export const i = notTheValue.at(0);
