// The second formal pattern receives the second argument, an array. Its entries lookup must use that receiver.
export const viaMultiArgPairing = ((first, { entries }) => entries)(other, [1, 2]);
