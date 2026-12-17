// Evaluate the computed key once even when there is no native
// Symbol constructor to destructure.
let at, register;
([{ data: { at } = [], [(effect(), 'Symbol')]: { for: register } }] = [globalThis]);
use(at, register);
