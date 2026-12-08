// An escaped constructor (`hand(Promise)`) loads the full Promise module set in usage-global;
// wrapped destructuring (`race`, `any`) and member read (`allSettled`) keep the same global setup.
hand(Promise);
const list = [{ P: Promise }];
const [{ P: { race } }] = list;
const box = { P: Promise };
const { P: { any } } = box;
export const viaMember = box.P.allSettled;
export { race, any };
