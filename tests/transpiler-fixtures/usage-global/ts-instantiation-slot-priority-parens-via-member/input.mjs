// The member access binds directly as the receiver of the type argument list and subsequent call.
const f: any = (x: number) => x;
const o: any = { m: f };
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaMember = ((o.m)<string>)(1);
