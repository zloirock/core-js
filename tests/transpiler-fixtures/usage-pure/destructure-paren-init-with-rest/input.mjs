// Parenthesized constructor init with a rest element keeps the destructuring against `_Promise`.
export const { resolve, ...rest } = (Promise);
