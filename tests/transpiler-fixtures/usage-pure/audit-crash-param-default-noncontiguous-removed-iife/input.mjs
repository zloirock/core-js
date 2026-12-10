// Two polyfilled props (`from`, `of`) separated by a retained string-key sibling (`"z": z`) in an
// IIFE parameter default synthesize a caller-correct literal default instead of reaching removal ranges.
(function f({ from, "z": z, of } = Array) { return [from, of, z]; })();
