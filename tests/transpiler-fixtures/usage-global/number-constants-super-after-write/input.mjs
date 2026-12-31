// Reading Number constants through super on an exported subclass after direct writes loads the
// Number family modules required by the exported subclass and its static reads.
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
