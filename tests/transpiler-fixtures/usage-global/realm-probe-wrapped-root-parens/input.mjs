// A parenthesized realm root `(globalThis).window?.self.Object` retains its short-circuit guard
// and mirrors `entries` while keeping `other` lazy on the captured receiver.
export function read() {
  return (({
    entries,
    other
  }) => [typeof entries, typeof other])((globalThis).window?.self.Object);
}
