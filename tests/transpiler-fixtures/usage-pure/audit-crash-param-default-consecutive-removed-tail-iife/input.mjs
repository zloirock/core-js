// Two consecutive polyfilled props (`from`, `of`) at the tail beside a retained string-key sibling
// (`"z": z`) in an IIFE parameter default synthesize a caller-correct literal default instead of
// reaching per-prop removal ranges.
(function f({ "z": z, from, of } = Array) { return [from, of, z]; })();
