// Parentheses keep the optional call together as the receiver of the type argument list and subsequent call.
const f: any = (x: number) => x;
const o: any = { m: f };
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaOptionalCall = ((o?.())<string>)(1);
