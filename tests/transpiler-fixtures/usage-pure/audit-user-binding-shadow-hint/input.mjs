// An inner-scope `_Array$from` binding still forces the injected pure import to use
// `_Array$from2` so both references stay distinct.
export function read(x) {
  const _Array$from = 'already taken';
  return [Array.from(x), _Array$from];
}
