// Double parentheses enclose the optional realm navigation before the arr read and optional at call.
globalThis.tsBox = { n: 4, inner: { n: 5 }, list: ['ab', 'cd'] };
export const doubleParenLayer = ((globalThis.window?.self.tsBox)).arr?.at(0);
