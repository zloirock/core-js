// Expanding a spread keeps the following constructor after both values.
export const [first, second, { of }] = [...[1, 2], Array];
