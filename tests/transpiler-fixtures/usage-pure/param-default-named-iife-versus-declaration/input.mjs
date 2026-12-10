// A function declaration or non-recursive IIFE with omitted args proves the default is the value
// (`_atMaybeArray`); a self-calling named IIFE passing a string argument keeps generic `_at(w)`.
function declared(x = [1, 2]) { return x.at(0); }
const fromDeclaration = declared();
const fromNamedIife = (function named(y = [1, 2]) { return y.at(0); })();
const fromAnonymousIife = (function (z = [1, 2]) { return z.at(0); })();
const fromSelfCallingIife = (function recurses(w = [1, 2]) { return (w.at(0), typeof w === 'string' ? 0 : recurses('ab')); })();
export default [fromDeclaration, fromNamedIife, fromAnonymousIife, fromSelfCallingIife];
