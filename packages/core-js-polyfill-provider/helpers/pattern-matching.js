import { lookupEntryModules } from './path-normalize.js';
import { brand } from './error-tag.js';

// an include/exclude string names either an ENTRY PATH the entries map knows (`array/at`,
// `actual/promise`) or a raw regex over MODULE names, and the entries map is the one authority
// on which - the same lookup `collectEntryPaths` reads the entry through. a spelling test
// (`es.` prefix, a `*`) routed `es\\.array\\.from`, a documented raw regex, to the entry-path
// bucket and refused the build. a RegExp is always a module pattern
export function isEntryPattern(pattern) {
  return typeof pattern === 'string' && lookupEntryModules(pattern) !== null;
}

// the complement over the accepted pattern forms: a RegExp, or a string the entries map does not know
export function isModulePattern(pattern) {
  return pattern instanceof RegExp || (typeof pattern === 'string' && !isEntryPattern(pattern));
}

// the message of a thrown payload as a STRING, for interpolation into a diagnostic: `.message`
// when it is one, otherwise the payload's own string form. every read is guarded - an adversarial
// Proxy on the payload can make `.message` throw, a null-prototype object or a throwing `toString`
// makes `String(error)` throw, and a Symbol message would throw at the caller's interpolation -
// so the primary diagnostic always renders. consumed by the targets / user-callback catches
export function safeErrorMessage(error) {
  try {
    const { message } = Object(error);
    return typeof message === 'string' ? message : String(error);
  } catch {
    return '<unreadable>';
  }
}

// babel UID convention: `null` tries bare prefix first then `_hint2, _hint3, ...` (skip `_hint1`);
// finite non-negative number starts at `prefix${startSuffix}` and increments (cache continuation).
// non-negative < 2 clamps to 2 - preserves skip-1 invariant for continuations seeded with 0/1.
// undefined / non-number / non-finite / negative inputs reject loudly: a silent `_hintundefined`
// / `_hint-1` / `_hint[object Object]` would otherwise leak a caller bug downstream.
// iteration cap (2^20) bounds collision-storm pathologies; isTaken=true forever throws
export function findUniqueName(prefix, startSuffix, isTaken) {
  if (startSuffix === undefined) {
    throw new TypeError(brand('findUniqueName: startSuffix must be null (try-bare-first) '
      + 'or a finite non-negative number; got undefined'));
  }
  if (startSuffix !== null) {
    if (typeof startSuffix !== 'number' || !Number.isFinite(startSuffix)) {
      const got = typeof startSuffix === 'number' ? startSuffix : typeof startSuffix;
      throw new TypeError(brand(`findUniqueName: startSuffix must be null or a finite non-negative number; got ${ got }`));
    }
    if (startSuffix < 0) {
      throw new RangeError(brand(`findUniqueName: startSuffix must be non-negative; got ${ startSuffix }`));
    }
  }
  if (startSuffix === null) {
    if (!isTaken(prefix)) return prefix;
    startSuffix = 2;
  } else if (startSuffix < 2) startSuffix = 2;
  let counter = startSuffix;
  let name = `${ prefix }${ counter }`;
  const limit = counter + (1 << 20);
  while (isTaken(name)) {
    // report the last name actually tried (counter - 1): the pre-increment value is the taken
    // candidate that exhausted the space; the post-increment counter is the over-limit index
    // that was never constructed
    if (++counter > limit) throw new Error(brand(`findUniqueName: collision space exhausted at \`${ prefix }${ counter - 1 }\` (isTaken always returns true?)`));
    name = `${ prefix }${ counter }`;
  }
  return name;
}

// append `value` to the bucket `map[key]` of a Map<K, V[]>, creating the bucket on first insert
export function pushMultimap(map, key, value) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}
