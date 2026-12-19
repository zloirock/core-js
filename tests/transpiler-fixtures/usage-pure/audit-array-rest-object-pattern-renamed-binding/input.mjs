// A renamed property inside an array rest object pattern receives an Array method (`_atMaybeArray`).
const arr = [1, 2, 3, 4];
const [first, ...{ at: restAt }] = arr;
export { first, restAt };
