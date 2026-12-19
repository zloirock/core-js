// Numeric enum members (`Zero = 0`, `One = 1`) index distinct tuple slots: `tup[NumKey.Zero]` resolves
// to `string[]` (`_atMaybeArray`) and `tup[NumKey.One]` resolves to `string` (`_includesMaybeString`).
enum NumKey { Zero = 0, One = 1 }
const tup: [string[], string] = [['x'], 'y'];
tup[NumKey.Zero].at(0);
tup[NumKey.One].includes('y');
