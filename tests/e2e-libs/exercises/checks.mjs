// The comparison every exercise shares, and the shape they all report. Bundled and transpiled with
// them, and both providers skip this file, so it has to work on baseline primitives alone.
// A helper of one exercise, such as the `round` of three and planck, stays with that exercise, where
// the providers analyse it.
const { hasOwnProperty, propertyIsEnumerable } = Object.prototype;

// `toJSON` first, the way `JSON.stringify` does it: for a Date that method IS the value. The cost is
// that a value compares equal to what its `toJSON` renders, so where the point of a check is that
// something was rendered, assert its `typeof` alongside it.
function unwrap(value) {
  return value && typeof value.toJSON === 'function' ? value.toJSON() : value;
}

// Where two values first differ - the path to the place and the two sides there - or `null` when they
// do not. The values are JSON-like by contract: primitives, arrays, plain records and what `toJSON`
// projects. An exercise turns a collection into an array itself, so the comparison never has to tell
// a native collection from a pure one. A cyclic value overflows the stack, and the check throws.
function firstDifference(rawA, rawB, path) {
  const a = unwrap(rawA);
  const b = unwrap(rawB);
  // eslint-disable-next-line no-self-compare, math/prefer-number-is-nan -- only NaN differs from itself
  if (a === b || a !== a && b !== b) return null;
  const here = { path, actual: a, expected: b };
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return here;
  const array = Array.isArray(a);
  if (array !== Array.isArray(b)) return here;
  if (array && a.length !== b.length) return { path: `${ path }[length]`, actual: a.length, expected: b.length };
  // The shape before the values: a key one side lacks is the place, whatever sits under the keys
  // they share, and `missing` names the side without it, which `undefined` alone would not.
  const keys = Object.keys(a);
  const others = Object.keys(b);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!propertyIsEnumerable.call(b, key)) return { path: `${ path }[${ key }]`, actual: a[key], expected: undefined, missing: 'expected' };
  }
  for (let i = 0; i < others.length; i++) {
    const key = others[i];
    if (!propertyIsEnumerable.call(a, key)) return { path: `${ path }[${ key }]`, actual: undefined, expected: b[key], missing: 'actual' };
  }
  for (let i = 0; i < keys.length; i++) {
    const inner = firstDifference(a[keys[i]], b[keys[i]], `${ path }[${ keys[i] }]`);
    if (inner) return inner;
  }
  return null;
}

export function deepEqual(a, b) {
  return firstDifference(a, b, '') === null;
}

// Every exercise reports the same shape - `{ checks }`, one entry per assertion, carrying both sides
// and where they first differ, so a red cell names what it got rather than only that it was wrong.
export function checker() {
  const checks = [];
  const labels = {};
  return {
    checks,
    check(label, actual, expected) {
      const key = `$${ label }`;
      if (hasOwnProperty.call(labels, key)) throw new Error(`duplicate check label '${ label }' - a label names one check`);
      labels[key] = true;
      const difference = firstDifference(actual, expected, '');
      checks.push({ label, actual, expected, pass: !difference, difference });
    },
  };
}
