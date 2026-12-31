// Each read compares the live property with its initial value and uses the pure constant
// while they still match. Object.assign must not cause recursive rewriting.
export function install(value) {
  Object.assign(Number, { EPSILON: value, MAX_SAFE_INTEGER: value, MIN_SAFE_INTEGER: value });
}

export function read() {
  return [Number.EPSILON, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER];
}
