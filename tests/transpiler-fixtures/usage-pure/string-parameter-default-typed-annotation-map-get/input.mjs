// A closed call passing `Map#get()` (`string[] | undefined`) keeps the string default live,
// so `Pick<string[], "at"> = "abc"` stays generic (`instance/at`) in pure mode.
function read({ at }: Pick<string[], 'at'> = 'abc') { return at; }
export function run(x: Map<string, string[]>) { return read(x.get('x')); }
