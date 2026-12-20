import "core-js/modules/es.function.name";
// A computed property with the same name replaces the earlier literal value.
// The nested read observes the last definition.
const key = 'profile';
const {
  profile: {
    name
  }
} = {
  profile: {
    name: 'guest'
  },
  [key]: getProfile()
};
use(name);