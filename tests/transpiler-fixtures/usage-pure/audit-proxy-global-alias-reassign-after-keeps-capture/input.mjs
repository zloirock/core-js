// `g` const-aliases the proxy-global `A` BEFORE `A` is reassigned, so `g` permanently holds the
// captured globalThis - the later `A = customRealm` write is dead for `g`. the alias-root walk anchors its
// reassignment-dominance at the alias-read declarator, so the still-live capture resolves and
// `g.Array.from` collapses to the pure static while `A.Array.of` stays native
let A = globalThis;
const g = A;
A = customRealm;
g.Array.from([1, 2, 3]);
A.Array.of(4, 5);
