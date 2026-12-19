// Nested spread expansion keeps holes, effects and the following constructor in order.
export const log = [];
export const [first, second, { of }, ...rest] = [...[...[,(log.push(1), 2)]], Array, Set];
