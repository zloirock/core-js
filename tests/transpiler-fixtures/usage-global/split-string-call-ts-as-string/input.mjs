// TS cast `x as string` proves a string separator so `String#split` needs no RegExp polyfill.
declare const x: unknown;
'a'.split(x as string);
