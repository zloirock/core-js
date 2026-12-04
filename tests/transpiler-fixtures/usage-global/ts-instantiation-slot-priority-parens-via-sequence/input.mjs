// Parentheses keep the sequence together as the receiver of the type argument list and subsequent call.
const f: any = (x: number) => x;
let q: any;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaSequence = ((q++, f)<string>)(1);
