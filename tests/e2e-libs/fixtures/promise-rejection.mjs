// The stripped-realm control sets the scheduler before loading this usage-pure bundle.
function rejectLater() {
  Promise.reject(new Error('queued pure rejection'));
}

function throwLater() {
  throw new Error('queued microtask error');
}

export function run() {
  switch (globalThis.rejectionScheduler) {
    case 'queueMicrotask': queueMicrotask(rejectLater); break;
    case 'setTimeout': setTimeout(rejectLater, 0); break;
    case 'queueMicrotask->setTimeout': queueMicrotask(() => setTimeout(rejectLater, 0)); break;
    case 'two-timers-three-microtasks':
      queueMicrotask(() => setTimeout(() => queueMicrotask(() => setTimeout(() => queueMicrotask(throwLater), 0)), 0));
      break;
    default: throw new Error(`unknown rejection scheduler: ${ globalThis.rejectionScheduler }`);
  }
  return { checks: [{ label: 'completed', pass: true }] };
}
