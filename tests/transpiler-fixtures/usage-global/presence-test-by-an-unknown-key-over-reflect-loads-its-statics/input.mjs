// A presence test by an unknown key loads every static of its namespace or constructor, bare (`Reflect`,
// `Math`) or off the realm (`globalThis.Object`), with distinct owners so every row is observable.
function supports(name) { return name in Reflect; }
function realmSupports(name) { return name in globalThis.Object; }
function mathSupports(name) { return name in Math; }
export const ownKeys = supports('ownKeys');
export const hasOwn = realmSupports('hasOwn');
export const max = mathSupports('max');
