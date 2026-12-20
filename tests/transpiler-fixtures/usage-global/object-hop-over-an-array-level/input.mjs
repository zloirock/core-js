// Native destructuring crosses object and array levels returned by a call, a tag or a literal.
// Usage-global retains those patterns and loads the dependencies of the static reads.
const log = [];
const mk = () => { log.push('mk'); return Array; };
function tag() { log.push('tag'); return Array; }
const { c: [{ of: viaCall, from: alsoViaCall }] } = { c: [mk()] };
const { c: [{ of: viaTag }] } = { c: [tag`x`] };
const { c: [{ from: viaBare }] } = { c: [Array] };
const { a: { c: [{ of: twoHops }] } } = { a: { c: [mk()] } };
export { viaCall, alsoViaCall, viaTag, viaBare, twoHops, log };
