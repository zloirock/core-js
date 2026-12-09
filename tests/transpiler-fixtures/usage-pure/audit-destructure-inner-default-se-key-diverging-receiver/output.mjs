import _Array$from from "@core-js/pure/actual/array/from";
import _globalThis from "@core-js/pure/actual/global-this";
import _Set from "@core-js/pure/actual/set/constructor";
// Effectful keys under selecting realm receivers retain their own capture and default boundaries.
// Supported branch claims use Array.from while native wrapper forms keep their original reads.
const pick = choose();
let calls = 0;
const key = () => {
  calls += 1;
  return 'from';
};
const k = tag => (calls += 1, tag);
const [{
  Array: {
    [key()]: extracted
  }
} = {}] = [pick ? _globalThis : _Set];
const [{
  Array: {
    [key()]: noDefault
  }
}] = [pick ? _globalThis : _Set];
const {
  Array: {
    [key()]: noWrapper
  }
} = pick ? {
  Array: {
    from: _Array$from
  }
} : _Set;
const {
  Array: {
    [key()]: valueDefault
  } = {}
} = pick ? {
  Array: {
    from: _Array$from
  }
} : _Set;
const {
  Array: {
    [k('from')]: viaIdentity
  }
} = pick ? {
  Array: {
    from: _Array$from
  }
} : _Set;
// the control: the literal spelling of the same effectful key
const [{
  Array: {
    [(calls += 1, 'from')]: literalKey
  }
} = {}] = [pick ? _globalThis : _Set];
export { extracted, noDefault, noWrapper, valueDefault, viaIdentity, literalKey, calls };