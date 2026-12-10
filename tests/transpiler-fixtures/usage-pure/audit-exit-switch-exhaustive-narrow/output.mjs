import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// `if (typeof x === 'object') switch (x.length) { case 0: return null; default: throw ...; }`
// Every switch case exits and there is a `default`, so the post-if scope narrows `string[] | string`
// to `string` (`_atMaybeString`); replacing `return` with `break` widens back to generic `_at`.
function probe(x: string[] | string) {
  if (typeof x === 'object') switch (x.length) {
    case 0:
      return null;
    default:
      throw new Error('unreachable');
  }
  return _atMaybeString(x).call(x, 0);
}
probe('hello');