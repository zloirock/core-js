// Lifted sequence effects beginning with a regexp literal (`/x/`) or unary `+` keep a statement
// boundary after semicolon-less `i++` / `i--` so neither declaration nor assignment rewrites fuse.
i++
const { of } = (/x/.test(s), Array);

let m;
i--
({ from: m } = (+log(), Array));
export { of, m };
