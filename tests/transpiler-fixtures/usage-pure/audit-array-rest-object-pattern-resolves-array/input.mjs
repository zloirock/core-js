// An object pattern inside an array rest element receives a sliced Array (`_atMaybeArray`).
const arr = [1, 2, 3];
const [...{ at }] = arr;
export { at };
