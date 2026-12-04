// The BigInt literal binds directly as the receiver of the type argument list and subsequent call.
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaBigInt = ((1n)<string>)(1);
