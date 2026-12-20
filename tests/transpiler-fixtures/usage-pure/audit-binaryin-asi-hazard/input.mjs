// Unterminated numeric, array, member, and parenthesized declarations precede
// rewritten `in` expressions whose output starts with `(`. Both AST printers
// terminate each declaration with `;` so the following statement stays separate.
const src = [3, [1, 2]]
let arr = src
let numberInit = 1
'flat' in (arr?.slice()) && 1
let arrayInit = [1]
'at' in (arr?.slice()) && 1
let memberInit = src.length
'includes' in (arr?.slice()) && 1
let parenInit = (src)
'entries' in (arr?.slice()) && 1
let terminated = 1;
'keys' in (arr?.slice()) && 1
export { numberInit, arrayInit, memberInit, parenInit, terminated };
