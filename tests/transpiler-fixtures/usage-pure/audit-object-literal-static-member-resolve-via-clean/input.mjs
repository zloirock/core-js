// Clean and computed-overridden literal containers keep full entries for native static reads.
const clean = { S: Iterator };
const { S: { from } } = clean;
export const viaClean = from([3, 4]);
const withComputed = { N: Array, ["N"]: Promise };
const { N: { allSettled } } = withComputed;
export const viaComputed = allSettled([]);
