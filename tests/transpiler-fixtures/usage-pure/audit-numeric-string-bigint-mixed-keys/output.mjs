import _toFixedMaybeNumber from "@core-js/pure/actual/number/instance/to-fixed";
import _atMaybeString from "@core-js/pure/actual/string/instance/at";
// NumericLiteral, StringLiteral, and BigIntLiteral dispatch symmetrically across Babel and
// ESTree/oxc (`Literal` with typed `.value`): `1` narrows to Number (`_toFixedMaybeNumber`),
// `'two'` narrows to String (`_atMaybeString`), and `3n` resolves to BigInt (leaving `b.at(0)` raw).
const n = 1;
const s = 'two';
const b = 3n;
export const r1 = _toFixedMaybeNumber(n).call(n, 2);
export const r2 = _atMaybeString(s).call(s, 0);
export const r3 = b.at(0);