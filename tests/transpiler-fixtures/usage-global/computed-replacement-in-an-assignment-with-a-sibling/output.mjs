import "core-js/modules/es.array.at";
// A constant replacement can still supply the live method. Preserve
// the sibling assignment and read the last value of profile.
const key = 'profile';
let other, at;
({
  other,
  profile: {
    at
  }
} = {
  other: 1,
  profile: [1],
  [key]: [7]
});
use(other, at);