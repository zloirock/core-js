// Call-site inline spread overrides the string default with an Array so `.findLast` and `.at` narrow to Array.
function dfl(a = 'ab') { return a; }
const viaDefaultOverridden = dfl(...[[2]]);
viaDefaultOverridden.findLast(Boolean);
viaDefaultOverridden.at(0);
export { viaDefaultOverridden };
