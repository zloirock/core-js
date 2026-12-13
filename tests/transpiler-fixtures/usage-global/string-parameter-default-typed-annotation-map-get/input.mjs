// A closed call passing `Map#get()` (`string[] | undefined`) keeps the string default live,
// so `Pick<string[], "at"> = "abc"` injects both `es.array.at` and `es.string.at`.
function read({ at }: Pick<string[], 'at'> = 'abc') { return at; }
export function run(x: Map<string, string[]>) { return read(x.get('x')); }
