// Closed parameter binding copies enumerable rest keys, not the constructor's standard statics.
// Global injects `of` (avoiding ArrayPattern's `from` mask); pure retains the supplied receiver and native parameter reads.
const source = [Array];
function read([{ of, ...rest }]) { return of(1); }
export const result = read(source);
export const intact = source[0] === Array;
