import "core-js/modules/es.array.at";
// Both defaults stay live. The fallback for the method runs only after
// dispatch on the supplied or default receiver, even on a field named values.
const record = {
  values: [1, 2]
};
let at;
({
  values: {
    at = 1
  } = []
} = record);
use(at);