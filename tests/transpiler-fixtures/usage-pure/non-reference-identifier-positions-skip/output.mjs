// Distinct unshadowed built-in names in non-reference positions must not inject polyfills.
// Function/class declaration names
function Promise() {}
class Map {}

// Catch clause parameter
try {} catch (Set) {}

// for-in / for-of left (assignment targets, unbound names)
for (WeakMap in {
  a: 1
}) {}
for (WeakSet of [1]) {}

// Export specifier exported name
var y = 1;
export { y as Reflect };

// Object literal property keys (non-computed, non-shorthand)
var obj = {
  Iterator: 1
};
var obj2 = {
  URL() {}
};

// Class method name
class C {
  RegExp() {}
}

// Labeled statement label names
Symbol: for (;;) break Symbol;
AggregateError: while (true) continue AggregateError;