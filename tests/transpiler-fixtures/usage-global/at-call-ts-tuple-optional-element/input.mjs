// Optional tuple element `number?` excludes Array/String/Iterator, so `b.includes(1)` injects nothing while `a.at(0)` injects `es.string.at`.
function foo(x: [string, number?]) {
  const [a, b] = x;
  a.at(0);
  // @ts-expect-error the member read is the probe, and the right answer is a type without it
  b.includes(1);
}
