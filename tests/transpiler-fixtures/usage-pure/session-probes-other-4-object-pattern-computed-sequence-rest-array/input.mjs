// Evaluate the inner key once before extracting the static and copying the rest.
function eff() { return Object; }
{
const { Array: { [(eff('k2'), 'from')]: f }, ...r } = globalThis;
}
