import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.string.includes";
// Constructor parameter properties type body reads (`a.at(0)` -> `es.array.at`, `b.find` ->
// `es.array.find`), and a body reassignment narrows `c.includes('s')` strictly to `es.string.includes`.
export class Defaulted {
  constructor(public a: number[] = [1]) {
    a.at(0);
  }
}
export class Bare {
  constructor(public b: number[]) {
    b.find(Boolean);
  }
}
export class Written {
  constructor(private c: string[] = []) {
    // @ts-expect-error the write crosses the declared or narrowed type on purpose, and the read sees the runtime value
    c = 's';
    c.includes('s');
  }
}