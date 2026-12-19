// This target has Promise but lacks Promise.try. The write through
// the global object must survive extraction of Promise in try.
(function (root) {
  root.Promise.try = () => 'user';
})(globalThis);
let P;
try {
  ({
    Promise: P
  } = globalThis);
} finally {/* empty */}
export const r = P.try(() => 7);