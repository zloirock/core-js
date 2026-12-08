export default function createWarn(sink) {
  const report = sink ?? defaultSink;
  const reported = new Set();

  return function warn(condition, message) {
    if (reported.has(condition)) return false;
    reported.add(condition);
    report(`[core-js] ${ message }`);
    return true;
  };
}

function defaultSink(message) {
  // eslint-disable-next-line no-console -- the default destination of developer-facing warnings
  console.warn(message);
}
