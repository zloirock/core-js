// A constructor handed to a standard-library method off what a builtin call returns stays narrow
// (`actual/symbol/constructor`), and built-ins core-js does not polyfill load nothing. The same
// method off an untyped receiver (`messages`) escapes its constructor (`actual/map`).
export const symbols = Array.from(names).map(Symbol);
export const numbers = String(text).split(',').filter(Number);
export const patterns = Object.values(table).flatMap(RegExp);
export const labelled = Array.of(1, 2).every(String);
export const maps = messages.find(Map);
