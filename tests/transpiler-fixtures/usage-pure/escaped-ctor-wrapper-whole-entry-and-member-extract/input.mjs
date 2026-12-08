// An escaped constructor (`hand(Promise)`) uses the whole `promise` entry in `list` and `box`.
// Destructuring `race` and `any` through literal wrappers stays native over that substituted
// constructor, while direct member read `box.P.allSettled` extracts its dedicated static helper.
hand(Promise);
const list = [{ P: Promise }];
const [{ P: { race } }] = list;
const box = { P: Promise };
const { P: { any } } = box;
export const viaMember = box.P.allSettled;
export { race, any };
