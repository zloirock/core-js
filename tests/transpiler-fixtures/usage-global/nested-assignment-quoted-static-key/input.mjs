// The guarded branch reads the quoted key from the supplied receiver.
export function read(input, touch) {
  const sources = { known: Array, selected: input || Array };
  let first, second;
  ({ known: { [(touch(), 'of')]: first }, selected: { 'from': second } } = sources);
  return [first(1), second([2])];
}
