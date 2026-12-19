// Extracting the parameter cannot serve both nested receiver choices.
// Leave the pattern in place so the caller can still supply its receiver.
export function read({ outer: { data: { find } = load(1) } = load(2) }) {
  return find;
}
