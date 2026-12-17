import _nameMaybeFunction from "@core-js/pure/actual/function/instance/name";
// A computed property with the same name replaces the earlier literal value.
// The nested read observes the last definition.
const key = 'profile';
const name = _nameMaybeFunction({
  profile: {
    name: 'guest'
  },
  [key]: getProfile()
}.profile);
use(name);