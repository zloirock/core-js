// Defaults resolve where parameters are declared (`of` avoids ArrayPattern's `from` mask),
// while an earlier parameter named Array shadows the global default (`fromAsync` stays absent).
function read([{ of } = Array]) { return of; }
function caller(Array) { return [read([]), read([Array])]; }
function parameter(Array, [{ fromAsync } = Array]) { return fromAsync; }
function ownOf(value) { return value; }
function ownFromAsync(value) { return value; }
caller({ of: ownOf });
parameter({ fromAsync: ownFromAsync }, []);
parameter({ fromAsync: ownFromAsync }, [undefined]);
