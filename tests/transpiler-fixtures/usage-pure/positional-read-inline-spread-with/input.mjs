// Inline spread `[[2]]` overrides the string default so `.with` and `.at` narrow to Array.
const [viaPresent = 'ab'] = [...[[2]]];
viaPresent.with(0, 1);
viaPresent.at(0);
export { viaPresent };
