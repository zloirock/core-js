// Install structuredClone and keep the runtime tests. The dead fallbacks need neither stringify nor queueMicrotask.
export function copy(value) {
  return typeof globalThis.structuredClone === 'function'
    ? globalThis.structuredClone(value)
    : JSON.parse(JSON.stringify(value));
}

export function defer(callback) {
  return typeof globalThis.setImmediate === 'function'
    ? globalThis.setImmediate(callback)
    : queueMicrotask(callback);
}
