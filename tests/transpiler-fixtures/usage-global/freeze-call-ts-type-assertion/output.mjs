// Angle-bracket `<object>x` assertion proves a non-primitive object so `Object.freeze` needs no polyfill.
declare const x: unknown;
Object.freeze(<object> x);