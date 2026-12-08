// Unwrapping `as any` inside a literal array element mirrors `Array.from` in the conditional
// `Array` arm (`pick ? Array : userObj`) while leaving `userObj` raw.
let pick = 1;
const userObj = {};
{
const [{ from: f }] = [(pick ? Array : userObj) as any];
}
