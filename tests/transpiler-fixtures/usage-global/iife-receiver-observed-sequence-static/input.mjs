// The sequence supplies Array after the argument effect. The callee reads from and observes arguments.length.
// Usage-global keeps the call intact.
export const effects = [];
export const r = (function ({ from } = Object) {
  return [from([4])[0], arguments.length === 1];
})((effects.push('argument'), Array));
