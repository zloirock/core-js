import "core-js/modules/es.array.at";
// The user property holds an array, even though its name also denotes a method.
// Dispatch on the selected array when the default does not run.
const record = {
  values: [1, 2]
};
let at;
({
  values: {
    at
  } = []
} = record);
use(at);