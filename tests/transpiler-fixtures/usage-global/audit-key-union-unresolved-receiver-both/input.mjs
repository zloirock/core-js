// A conditionally reassigned computed-key alias on an unresolved receiver unions every reachable
// key (`at`, `flat`) through generic dispatch (`es.array.at`, `es.string.at`, `es.array.flat`).
let k = 'at';
if (c) k = 'flat';
const arr = unknownReceiver();
export const both = arr[k];
