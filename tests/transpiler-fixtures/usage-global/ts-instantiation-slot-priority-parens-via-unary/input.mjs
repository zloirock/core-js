// Parentheses keep the unary expression together as the receiver of the type argument list and subsequent
// call.
const f: any = (x: number) => x;
// @ts-expect-error an instantiation over a value with no generic signature is the shape under test
const viaUnary = ((void f)<string>)(1);
