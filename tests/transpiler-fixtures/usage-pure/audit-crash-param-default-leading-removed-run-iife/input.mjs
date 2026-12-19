// Two consecutive polyfilled props (`from`, `of`) at the head beside a retained string-key sibling
// (`"z": z`) in an IIFE parameter default synthesize a caller-correct literal default instead of
// reaching per-prop removal ranges.
(function f({ from, of, "z": z } = Array) { return [from, of, z]; })();
