// Both spellings read from. Only the computed occurrence opts out.
const key = 'from';
export function read({
  from: first,
  // core-js-disable-next-line
  [key]: second,
  of,
} = Array) {
  return [first, second, of];
}
