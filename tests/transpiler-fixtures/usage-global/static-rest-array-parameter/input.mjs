// Closed parameter binding copies enumerable rest keys, not the constructor's standard statics.
// Global injects `of` (avoiding ArrayPattern's `from` mask); pure retains the supplied receiver and native parameter reads.
function read([{ of, ...rest }]) { return [of(1), rest]; }
read([Array]);
