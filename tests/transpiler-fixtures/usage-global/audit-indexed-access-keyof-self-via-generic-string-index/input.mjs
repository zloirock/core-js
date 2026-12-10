// An arbitrary `k: keyof T` can reach a symbol property outside a string index signature,
// widening `t[k].at(0)` and `t[k].includes('a')`.
function f<T extends { [key: string]: string[] }>(t: T, k: keyof T) {
  return t[k].at(0);
}
function g<T extends Record<string, string>>(t: T, k: keyof T) {
  return t[k].includes('a');
}
