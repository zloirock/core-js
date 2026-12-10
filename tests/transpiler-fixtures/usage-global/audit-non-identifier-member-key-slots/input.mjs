// Non-identifier member keys (string `"Set"`, numeric `1`, private `#Map`) never reference
// globals; only the array `.flat()` and private-field `WeakMap` lowering inject modules.
class Str { "Set"(): void; "Set"(x?: number) {} }
abstract class Num { abstract 1: number; }
class Priv { #Map = 1; read() { return this.#Map; } }
export const r = [[1], [2]].flat();
export { Str, Num, Priv };
