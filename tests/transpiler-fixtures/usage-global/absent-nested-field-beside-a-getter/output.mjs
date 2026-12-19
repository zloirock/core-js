import "core-js/modules/es.array.at";
// No key here can supply profile. Its default alone supplies at,
// even though evaluating the literal twice would recreate a getter.
const {
  profile: {
    at
  } = [1]
} = {
  get other() {
    return 1;
  }
};
use(at);