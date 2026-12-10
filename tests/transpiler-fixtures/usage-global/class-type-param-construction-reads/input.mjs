// Explicit `<string | string[]>` on `new Box<string | string[]>('xy')` takes precedence over
// inferring `string` from `'xy'` (`es.array.at` + `es.string.at`), while `new Box('xy')` infers
// `string` (`es.string.includes` only).
class Box<T extends string | string[] = string[]> {
  v: T;
  constructor(v: T) {
    this.v = v;
  }
}
new Box<string | string[]>('xy').v.at(-1);
new Box('xy').v.includes('a');
