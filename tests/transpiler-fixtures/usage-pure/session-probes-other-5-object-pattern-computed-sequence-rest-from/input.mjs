// Evaluate the outer key once and exclude that key from the rest.
function eff() { return Object; }
{
const { [(eff('k'), 'Array')]: { from: f8 }, ...rest } = globalThis;
}
