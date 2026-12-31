// Build must terminate when super reads Number constants after direct writes: each read emits one
// write-flag guard over its pure constant import instead of recursing infinitely.
export function install(value) {
  Number.EPSILON = value;
  Number.MAX_SAFE_INTEGER = value;
  Number.MIN_SAFE_INTEGER = value;
}

export class Sub extends Number {
  static read() {
    return [super.EPSILON, super.MAX_SAFE_INTEGER, super.MIN_SAFE_INTEGER];
  }
}
