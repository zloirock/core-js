// Negative cases of the call-site scan keep parameters verbatim with zero imports:
// `over` receives an explicit argument, and `leak` escapes via an exported alias `export { alias }`.
function over({
  from,
  ...rest
} = Array) {
  return [from, rest];
}
over({
  from: 'custom'
});
function leak({
  of,
  ...rest
} = Array) {
  return [of, rest];
}
const alias = leak;
export { alias };