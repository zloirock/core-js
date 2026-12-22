export default function createWarn(sink) {
  const report = sink ?? defaultSink;
  if (typeof report != 'function') throw new TypeError('[core-js] `warn` has to be a function or `null`');
  const reported = new Set();

  return function warn(condition, message) {
    if (reported.has(condition)) return false;
    reported.add(condition);
    const text = `[core-js] ${ message }`;
    const result = report(text);
    if (result !== undefined) handleRejection(result, text);
    return true;
  };
}

// A synchronous configuration warning may reject setup. Later warnings must not interrupt delivery.
export function runtimeWarn(warn) {
  return (condition, message) => {
    try {
      return warn(condition, message);
    } catch {
      defaultSink(`[core-js] ${ message }`);
      return true;
    }
  };
}

async function handleRejection(result, text) {
  try {
    await result;
  } catch {
    defaultSink(text);
  }
}

function defaultSink(message) {
  try {
    // eslint-disable-next-line no-console -- the default destination of developer-facing warnings
    console.warn(message);
  } catch { /* Logging is best effort. */ }
}
