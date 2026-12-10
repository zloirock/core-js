// Callees with destructuring or rest parameters prove their return value across direct and `.call`
// invocations; `of`, `fromAsync`, and `fromEntries` keep all three rows unmasked by array-pattern syntax.
const viaObject = ({ p }) => Array;
const viaArray = ([q]) => Array;
const viaRest = (...r) => Object;
const { of: first } = viaObject({});
const { fromAsync: second } = viaArray.call(null, []);
const { fromEntries: third } = viaRest(1);
export { first, second, third };
