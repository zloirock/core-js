// The computed property replaces the first profile. Read the selected
// value from the finished object so user.items runs once.
const key = 'profile';
export function read(user) {
  const { profile: { at } } = { profile: [1], [key]: user.items };
  return at;
}
