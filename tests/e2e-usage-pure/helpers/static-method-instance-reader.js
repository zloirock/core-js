// Callers of a static method that the module declaring the class does not spell.
export const handed = [];

function register(instance) {
  handed.push(instance.constructor.read(false));
}

export function replaceRead(instance) {
  instance.constructor.read = receiver => [receiver === Array];
}

export class Base {
  constructor() {
    register(this);
  }
}

export class PatternBase {
  constructor() {
    handed.push(this.constructor.read({ from: list => list.length }));
  }
}

export class CheckBase {
  constructor() {
    handed.push(this.constructor.read({ isError: value => value }, 7));
  }
}

export class ReplacingBase {
  constructor() {
    replaceRead(this);
  }
}
