// The structuredClone import makes the JSON fallback dead. IE 11 supplies setImmediate, so its check stays.
export function copy(value) {
  return typeof globalThis.structuredClone === 'function'
    ? globalThis.structuredClone(value)
    : JSON.parse(JSON.stringify(value));
}

export function defer(callback) {
  return typeof globalThis.setImmediate === 'function'
    ? globalThis.setImmediate(callback)
    : setTimeout(callback, 0);
}
