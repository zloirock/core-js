import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The computed property replaces the first profile. Read the selected
// value from the finished object so user.items runs once.
const key = 'profile';
export function read(user) {
  const {
    profile: {
      at
    }
  } = {
    profile: [1],
    [key]: user.items
  };
  return at;
}