import _at from "@core-js/pure/actual/instance/at";
// The computed property replaces the first profile. Read the selected
// value from the finished object so user.items runs once.
const key = 'profile';
export function read(user) {
  const at = _at({
    profile: [1],
    [key]: user.items
  }.profile);
  return at;
}